import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { suggestDiscount, doesExpireBeforeSell } from '../utils/discountCalculator.js';
import { TRIAGE_STATUS } from '../services/triageService.js';

describe('Discount Calculator (node:test)', () => {
  it('returns 0% for Stockout Risk when NOT expiring before sellout', () => {
    const item = {
      quantity: 5,
      avgDailySales: 5, // sells out in 1 day
      costPrice: 70,
      sellingPrice: 100,
    };

    // daysToExpiry: 60, status: STOCKOUT_RISK
    const discount = suggestDiscount(item, 60, TRIAGE_STATUS.STOCKOUT_RISK);
    assert.equal(discount, 0);
  });

  it('suggests a discount for Stockout Risk if it DOES expire before sellout', () => {
    const item = {
      quantity: 10,
      avgDailySales: 2, // sells in 5 days (> 2 days)
      reorderLevel: 15, // triggers stockout risk
      costPrice: 50,
      sellingPrice: 100,
    };

    // daysToExpiry: 2, status: STOCKOUT_RISK
    const discount = suggestDiscount(item, 2, TRIAGE_STATUS.STOCKOUT_RISK);
    assert.ok(discount > 0);
    const salePrice = item.sellingPrice * (1 - discount / 100);
    assert.ok(salePrice >= 50);
  });

  it('suggests heavy discount for EXPIRED items but never sells below cost', () => {
    const item = {
      quantity: 10,
      avgDailySales: 1,
      costPrice: 60,
      sellingPrice: 100,
    };

    const discount = suggestDiscount(item, -1, TRIAGE_STATUS.EXPIRED);
    assert.ok(discount > 0);
    assert.equal(discount, 40); // 100 -> 60 is 40%
    const salePrice = item.sellingPrice * (1 - discount / 100);
    assert.equal(salePrice, 60);
  });

  it('suggests discount for EXPIRING SOON items (expiry today or in 2 days)', () => {
    const itemToday = {
      quantity: 10,
      avgDailySales: 1,
      costPrice: 50,
      sellingPrice: 100,
    };

    const discountToday = suggestDiscount(itemToday, 0, TRIAGE_STATUS.EXPIRING_SOON);
    assert.ok(discountToday >= 30);
    const salePriceToday = itemToday.sellingPrice * (1 - discountToday / 100);
    assert.ok(salePriceToday >= 50);

    const item2Days = {
      quantity: 10,
      avgDailySales: 1,
      costPrice: 50,
      sellingPrice: 100,
    };

    const discount2Days = suggestDiscount(item2Days, 2, TRIAGE_STATUS.EXPIRING_SOON);
    assert.ok(discount2Days > 0);
    const salePrice2Days = item2Days.sellingPrice * (1 - discount2Days / 100);
    assert.ok(salePrice2Days >= 50);
  });

  it('suggests discount for DEAD STOCK items with low velocity', () => {
    const item = {
      quantity: 50,
      avgDailySales: 0,
      costPrice: 40,
      sellingPrice: 100,
    };

    const discount = suggestDiscount(item, 90, TRIAGE_STATUS.DEAD_STOCK);
    assert.ok(discount >= 20);
    const salePrice = item.sellingPrice * (1 - discount / 100);
    assert.ok(salePrice >= 40);
  });

  it('floors at cost price when maximum discount would breach cost', () => {
    const item = {
      quantity: 20,
      avgDailySales: 0.1,
      costPrice: 90,
      sellingPrice: 100, // margin is only 10%
    };

    const discount = suggestDiscount(item, -1, TRIAGE_STATUS.EXPIRED);
    assert.equal(discount, 10);
    const salePrice = item.sellingPrice * (1 - discount / 100);
    assert.equal(salePrice, 90);
  });

  it('uses default cost ratio when cost price is omitted or zero', () => {
    const item = {
      quantity: 20,
      avgDailySales: 1,
      costPrice: 0,
      sellingPrice: 100,
    };

    const discount = suggestDiscount(item, -1, TRIAGE_STATUS.EXPIRED);
    // default cost is 75% of 100 = 75, max discount is 25%
    assert.ok(discount <= 25);
  });

  it('tests boundary case where days-of-cover equals days-to-expiry', () => {
    // 10 units / 1 sales per day = 10 days cover, exactly matches 10 days to expiry
    const item = {
      quantity: 10,
      avgDailySales: 1,
    };

    const expiresBefore = doesExpireBeforeSell(item, 10);
    assert.equal(expiresBefore, false);
  });

  it('returns 0% discount for HEALTHY items', () => {
    const item = {
      quantity: 20,
      avgDailySales: 2,
      costPrice: 50,
      sellingPrice: 100,
    };

    const discount = suggestDiscount(item, 90, TRIAGE_STATUS.HEALTHY);
    assert.equal(discount, 0);
  });
});
