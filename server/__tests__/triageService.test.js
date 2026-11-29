import { describe, it, expect } from 'vitest';
import {
  triageItem,
  triageInventory,
  getTriageSummary,
  TRIAGE_STATUS,
} from '../services/triageService.js';

describe('triageService', () => {
  const getOffsetDate = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  describe('triageItem categories', () => {
    it('classifies item with past expiry date as EXPIRED', () => {
      const item = {
        name: 'Milk',
        quantity: 10,
        costPrice: 20,
        sellingPrice: 25,
        expiryDate: getOffsetDate(-2),
        avgDailySales: 5,
        reorderLevel: 5,
      };

      const result = triageItem(item, 7);
      expect(result.status).toBe(TRIAGE_STATUS.EXPIRED);
      expect(result.daysToExpiry).toBeLessThan(0);
    });

    it('classifies item expiring within warning days as EXPIRING_SOON', () => {
      const item = {
        name: 'Curd',
        quantity: 10,
        costPrice: 30,
        sellingPrice: 40,
        expiryDate: getOffsetDate(3),
        avgDailySales: 2,
        reorderLevel: 5,
      };

      const result = triageItem(item, 7);
      expect(result.status).toBe(TRIAGE_STATUS.EXPIRING_SOON);
      expect(result.daysToExpiry).toBe(3);
    });

    it('classifies item expiring today as EXPIRING_SOON (edge case)', () => {
      const item = {
        name: 'Bread',
        quantity: 5,
        costPrice: 20,
        sellingPrice: 30,
        expiryDate: getOffsetDate(0),
        avgDailySales: 2,
        reorderLevel: 2,
      };

      const result = triageItem(item, 7);
      expect(result.status).toBe(TRIAGE_STATUS.EXPIRING_SOON);
      expect(result.daysToExpiry).toBe(0);
    });

    it('classifies item with quantity <= reorderLevel as STOCKOUT_RISK', () => {
      const item = {
        name: 'Salt',
        quantity: 4,
        costPrice: 15,
        sellingPrice: 20,
        expiryDate: getOffsetDate(100),
        avgDailySales: 2,
        reorderLevel: 10,
        leadTimeDays: 2,
      };

      const result = triageItem(item, 7);
      expect(result.status).toBe(TRIAGE_STATUS.STOCKOUT_RISK);
    });

    it('classifies item with daysCover < leadTimeDays as STOCKOUT_RISK', () => {
      const item = {
        name: 'Sugar',
        quantity: 12,
        costPrice: 40,
        sellingPrice: 50,
        expiryDate: getOffsetDate(100),
        avgDailySales: 5, // daysCover = 2
        reorderLevel: 10, // qty > reorderLevel
        leadTimeDays: 5,  // but daysCover (2) < leadTime (5)
      };

      const result = triageItem(item, 7);
      expect(result.status).toBe(TRIAGE_STATUS.STOCKOUT_RISK);
    });

    it('classifies item with zero sales velocity and stock > 0 as DEAD_STOCK', () => {
      const item = {
        name: 'Expensive Saffron',
        quantity: 15,
        costPrice: 200,
        sellingPrice: 300,
        expiryDate: getOffsetDate(200),
        avgDailySales: 0,
        reorderLevel: 2,
      };

      const result = triageItem(item, 7);
      expect(result.status).toBe(TRIAGE_STATUS.DEAD_STOCK);
      expect(result.daysCover).toBe(Infinity);
    });

    it('classifies item with daysCover > 60 as DEAD_STOCK', () => {
      const item = {
        name: 'Olive Oil',
        quantity: 20,
        costPrice: 300,
        sellingPrice: 400,
        expiryDate: getOffsetDate(300),
        avgDailySales: 0.1, // 20 / 0.1 = 200 days cover
        reorderLevel: 2,
      };

      const result = triageItem(item, 7);
      expect(result.status).toBe(TRIAGE_STATUS.DEAD_STOCK);
      expect(result.daysCover).toBeGreaterThan(60);
    });

    it('classifies well-stocked, fast-moving item with distant or null expiry as HEALTHY', () => {
      const item = {
        name: 'Soap Bar',
        quantity: 40,
        costPrice: 25,
        sellingPrice: 35,
        expiryDate: null, // missing/no expiry
        avgDailySales: 2, // 40 / 2 = 20 days cover
        reorderLevel: 10,
        leadTimeDays: 5,
      };

      const result = triageItem(item, 7);
      expect(result.status).toBe(TRIAGE_STATUS.HEALTHY);
    });
  });

  describe('Priority order edge cases', () => {
    it('prioritises EXPIRED over STOCKOUT_RISK even if stock is low', () => {
      const item = {
        name: 'Expired Low Stock Milk',
        quantity: 1, // low stock
        costPrice: 20,
        sellingPrice: 25,
        expiryDate: getOffsetDate(-1), // expired
        avgDailySales: 5,
        reorderLevel: 10,
      };

      const result = triageItem(item, 7);
      expect(result.status).toBe(TRIAGE_STATUS.EXPIRED);
    });

    it('prioritises EXPIRING_SOON over DEAD_STOCK', () => {
      const item = {
        name: 'Soon Expiring Dead Stock',
        quantity: 20,
        costPrice: 50,
        sellingPrice: 70,
        expiryDate: getOffsetDate(3), // expires soon
        avgDailySales: 0, // no sales velocity
        reorderLevel: 2,
      };

      const result = triageItem(item, 7);
      expect(result.status).toBe(TRIAGE_STATUS.EXPIRING_SOON);
    });
  });

  describe('getTriageSummary and moneyAtRisk', () => {
    it('calculates moneyAtRisk only for EXPIRED, EXPIRING_SOON, and DEAD_STOCK', () => {
      const items = [
        {
          name: 'Expired 1',
          quantity: 10,
          costPrice: 50,
          sellingPrice: 60,
          expiryDate: getOffsetDate(-2),
        },
        {
          name: 'Expiring 2',
          quantity: 5,
          costPrice: 100,
          sellingPrice: 120,
          expiryDate: getOffsetDate(2),
        },
        {
          name: 'Dead 3',
          quantity: 2,
          costPrice: 200,
          sellingPrice: 300,
          expiryDate: getOffsetDate(100),
          avgDailySales: 0,
        },
        {
          name: 'Stockout 4',
          quantity: 1,
          costPrice: 80,
          sellingPrice: 100,
          expiryDate: getOffsetDate(100),
          reorderLevel: 5,
        },
        {
          name: 'Healthy 5',
          quantity: 50,
          costPrice: 10,
          sellingPrice: 15,
          expiryDate: getOffsetDate(100),
          avgDailySales: 2,
          reorderLevel: 5,
        },
      ];

      const triaged = triageInventory(items, 7);
      const summary = getTriageSummary(triaged);

      // Money at risk = (10 * 50) + (5 * 100) + (2 * 200) = 500 + 500 + 400 = 1400
      expect(summary.moneyAtRisk).toBe(1400);
      expect(summary.counts[TRIAGE_STATUS.EXPIRED]).toBe(1);
      expect(summary.counts[TRIAGE_STATUS.EXPIRING_SOON]).toBe(1);
      expect(summary.counts[TRIAGE_STATUS.DEAD_STOCK]).toBe(1);
      expect(summary.counts[TRIAGE_STATUS.STOCKOUT_RISK]).toBe(1);
      expect(summary.counts[TRIAGE_STATUS.HEALTHY]).toBe(1);
      expect(summary.total).toBe(5);
    });
  });
});
