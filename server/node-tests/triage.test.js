import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  triageItem,
  triageInventory,
  getTriageSummary,
  TRIAGE_STATUS,
  computeDaysCover,
} from '../services/triageService.js';

describe('Triage Service (node:test)', () => {
  const getOffsetDate = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  it('correctly categorizes EXPIRED items when expiry date is in the past', () => {
    const item = {
      id: 'item-1',
      name: 'Expired Milk',
      quantity: 10,
      sellingPrice: 50,
      costPrice: 40,
      expiryDate: getOffsetDate(-2),
      avgDailySales: 2,
      reorderLevel: 5,
    };

    const result = triageItem(item, 7);
    assert.equal(result.status, TRIAGE_STATUS.EXPIRED);
    assert.ok(result.daysToExpiry < 0);
  });

  it('correctly categorizes EXPIRING SOON when expiry date is today', () => {
    const item = {
      id: 'item-2',
      name: 'Yogurt Expiring Today',
      quantity: 10,
      sellingPrice: 50,
      costPrice: 40,
      expiryDate: getOffsetDate(0),
      avgDailySales: 2,
      reorderLevel: 5,
    };

    const result = triageItem(item, 7);
    assert.equal(result.status, TRIAGE_STATUS.EXPIRING_SOON);
    assert.equal(result.daysToExpiry, 0);
  });

  it('correctly categorizes EXPIRING SOON when within configured days (e.g. 4 days out)', () => {
    const item = {
      id: 'item-3',
      name: 'Paneer Expiring Soon',
      quantity: 10,
      sellingPrice: 120,
      costPrice: 90,
      expiryDate: getOffsetDate(4),
      avgDailySales: 2,
      reorderLevel: 5,
    };

    const result = triageItem(item, 7);
    assert.equal(result.status, TRIAGE_STATUS.EXPIRING_SOON);
  });

  it('correctly categorizes DEAD STOCK when days-of-cover exceeds threshold or zero sales with high stock', () => {
    const zeroSalesItem = {
      id: 'item-4',
      name: 'Specialty Sauce',
      quantity: 15,
      sellingPrice: 200,
      costPrice: 150,
      expiryDate: getOffsetDate(180),
      avgDailySales: 0,
      reorderLevel: 2,
    };

    assert.equal(triageItem(zeroSalesItem).status, TRIAGE_STATUS.DEAD_STOCK);

    const highCoverItem = {
      id: 'item-5',
      name: 'Canned Beans',
      quantity: 100,
      sellingPrice: 80,
      costPrice: 60,
      expiryDate: getOffsetDate(180),
      avgDailySales: 1, // 100 days cover > 60
      reorderLevel: 5,
    };

    assert.equal(triageItem(highCoverItem).status, TRIAGE_STATUS.DEAD_STOCK);
  });

  it('correctly categorizes STOCKOUT RISK when quantity <= reorderLevel or days-cover < leadTime', () => {
    const lowQtyItem = {
      id: 'item-6',
      name: 'Fast Moving Biscuits',
      quantity: 4,
      sellingPrice: 30,
      costPrice: 20,
      expiryDate: getOffsetDate(90),
      avgDailySales: 5,
      reorderLevel: 10,
    };

    assert.equal(triageItem(lowQtyItem).status, TRIAGE_STATUS.STOCKOUT_RISK);

    const lowCoverItem = {
      id: 'item-7',
      name: 'Wheat Flour',
      quantity: 6,
      sellingPrice: 350,
      costPrice: 280,
      expiryDate: getOffsetDate(90),
      avgDailySales: 3, // cover = 2 days < leadTime 7
      reorderLevel: 2,
    };

    assert.equal(triageItem(lowCoverItem).status, TRIAGE_STATUS.STOCKOUT_RISK);
  });

  it('correctly categorizes HEALTHY when stock is adequate and no risks', () => {
    const healthyItem = {
      id: 'item-8',
      name: 'Basmati Rice',
      quantity: 40,
      sellingPrice: 150,
      costPrice: 110,
      expiryDate: getOffsetDate(90),
      avgDailySales: 2, // 20 days cover
      reorderLevel: 10,
    };

    assert.equal(triageItem(healthyItem).status, TRIAGE_STATUS.HEALTHY);
  });

  it('handles edge cases: zero sales velocity, missing expiry date, missing quantities', () => {
    assert.equal(computeDaysCover(10, 0), Infinity);
    assert.equal(computeDaysCover(0, 0), 0);
    assert.equal(computeDaysCover(10, 2), 5);

    const itemNoExpiry = {
      id: 'item-9',
      name: 'Plastic Bucket',
      quantity: 20,
      sellingPrice: 150,
      costPrice: 100,
      expiryDate: null,
      avgDailySales: 1,
      reorderLevel: 5,
    };
    assert.equal(triageItem(itemNoExpiry).status, TRIAGE_STATUS.HEALTHY);
  });

  it('summarizes inventory metrics and money at risk correctly', () => {
    const items = [
      {
        id: '1',
        name: 'Item 1',
        quantity: 5,
        sellingPrice: 100,
        costPrice: 80,
        expiryDate: getOffsetDate(-5), // Expired
        avgDailySales: 1,
        reorderLevel: 2,
      },
      {
        id: '2',
        name: 'Item 2',
        quantity: 10,
        sellingPrice: 50,
        costPrice: 30, // Dead stock (zero sales)
        expiryDate: getOffsetDate(180),
        avgDailySales: 0,
        reorderLevel: 2,
      },
      {
        id: '3',
        name: 'Item 3',
        quantity: 20,
        sellingPrice: 60,
        costPrice: 40,
        expiryDate: getOffsetDate(180),
        avgDailySales: 2,
        reorderLevel: 5,
      },
    ];

    const triaged = triageInventory(items);
    assert.equal(triaged.length, 3);

    const summary = getTriageSummary(triaged);
    assert.equal(summary.total, 3);
    assert.equal(summary.counts.EXPIRED, 1);
    assert.equal(summary.counts.DEAD_STOCK, 1);
    assert.equal(summary.counts.HEALTHY, 1);
    // money at risk = expired (5 * 80 = 400) + dead stock (10 * 30 = 300) = 700
    assert.equal(summary.moneyAtRisk, 700);
  });
});
