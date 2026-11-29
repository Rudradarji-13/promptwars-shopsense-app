import { describe, it, expect } from 'vitest';
import { suggestDiscount, doesExpireBeforeSell, calculateDiscount } from '../utils/discountCalculator.js';

describe('discountCalculator & suggestDiscount', () => {
  it('returns 0 if sellingPrice <= costPrice (zero or negative margin)', () => {
    const item = { costPrice: 100, sellingPrice: 100 };
    expect(suggestDiscount(item, 2, 'EXPIRING_SOON')).toBe(0);

    const lossItem = { costPrice: 120, sellingPrice: 100 };
    expect(suggestDiscount(lossItem, 2, 'EXPIRING_SOON')).toBe(0);
  });

  it('guarantees discounted price is NEVER below cost (floor-at-cost case)', () => {
    // 50% margin (cost 50, sell 100)
    const item = { costPrice: 50, sellingPrice: 100 };
    const discount = suggestDiscount(item, -1, 'EXPIRED');
    expect(discount).toBeLessThanOrEqual(50); // max discount is 50%
    const discountedPrice = item.sellingPrice * (1 - discount / 100);
    expect(discountedPrice).toBeGreaterThanOrEqual(item.costPrice);
  });

  it('verifies the floor-at-cost case with tight margins and rounding', () => {
    // Cost 92, Sell 100 -> Margin is 8%.
    // If raw discount calculation produced 9%, rounding up to 10% would sell at 90 (below cost 92).
    // The calculator must floor to 5% or cap strictly at max margin.
    const tightItem = { costPrice: 93, sellingPrice: 100 }; // 7% margin
    const discount = suggestDiscount(tightItem, -1, 'EXPIRED');
    expect(discount).toBeLessThanOrEqual(7);
    const discountedPrice = tightItem.sellingPrice * (1 - discount / 100);
    expect(discountedPrice).toBeGreaterThanOrEqual(tightItem.costPrice);
  });

  it('rounds to multiples of 5%', () => {
    const item = { costPrice: 73, sellingPrice: 100 }; // 27% margin
    const discount = suggestDiscount(item, -1, 'EXPIRED');
    expect(discount % 5).toBe(0);
  });

  describe('Stockout Risk and expiresBeforeSell rule', () => {
    it('returns 0 for Stockout Risk when NOT expiresBeforeSell (sells out at full price before expiry)', () => {
      // Stock = 5, Sales = 2/day -> days of cover = 2 days.
      // Expiry = 10 days away.
      // Since daysCover (2) <= daysToExpiry (10), all 5 units will sell out at full price in 2 days.
      const item = {
        costPrice: 50,
        sellingPrice: 100,
        quantity: 5,
        avgDailySales: 2,
      };

      expect(doesExpireBeforeSell(item, 10)).toBe(false);
      const discount = suggestDiscount(item, 10, 'STOCKOUT_RISK');
      expect(discount).toBe(0);
    });

    it('returns 0 for Stockout Risk at the boundary where days-of-cover equals days-to-expiry', () => {
      // Stock = 6, Sales = 2/day -> daysCover = 3 days.
      // Expiry = 3 days away (daysToExpiry = 3).
      // At boundary daysCover == daysToExpiry, it sells out before/on expiry date at full price.
      const item = {
        costPrice: 50,
        sellingPrice: 100,
        quantity: 6,
        avgDailySales: 2,
      };

      expect(doesExpireBeforeSell(item, 3)).toBe(false);
      const discount = suggestDiscount(item, 3, 'STOCKOUT_RISK');
      expect(discount).toBe(0);
    });

    it('still gets a discount for Stockout Risk when expiresBeforeSell is true', () => {
      // Stock = 8, Sales = 1/day -> daysCover = 8 days.
      // Expiry = 2 days away.
      // Only 2 units can sell before expiry; remaining units will expire, so discount is needed!
      const item = {
        costPrice: 50,
        sellingPrice: 100, // 50% margin
        quantity: 8,
        avgDailySales: 1,
      };

      expect(doesExpireBeforeSell(item, 2)).toBe(true);
      const discount = suggestDiscount(item, 2, 'STOCKOUT_RISK');
      // For 2 days to expiry, scale is 0.75 * 50% = 37.5% -> rounded to nearest 5% = 40% (capped at 50%)
      expect(discount).toBeGreaterThan(0);
      expect(discount).toBe(40);
      expect(item.sellingPrice * (1 - discount / 100)).toBeGreaterThanOrEqual(item.costPrice);
    });

    it('handles zero sales velocity (daysCover is Infinity so it expires before sell)', () => {
      const item = {
        costPrice: 50,
        sellingPrice: 100,
        quantity: 5,
        avgDailySales: 0, // no sales velocity
      };

      // With 0 sales, stock never sells out, so it expires before sell
      expect(doesExpireBeforeSell(item, 5)).toBe(true);
      const discount = suggestDiscount(item, 5, 'STOCKOUT_RISK');
      expect(discount).toBeGreaterThan(0);
    });
  });

  describe('Expiry edge cases', () => {
    it('handles expiry today (daysToExpiry = 0) with maximum urgency discount', () => {
      const item = {
        costPrice: 50,
        sellingPrice: 100, // 50% margin
        quantity: 10,
        avgDailySales: 2,
      };

      expect(doesExpireBeforeSell(item, 0)).toBe(true);
      const discount = suggestDiscount(item, 0, 'EXPIRING_SOON');
      // <= 1 day left -> 100% of margin
      expect(discount).toBe(50);
      expect(item.sellingPrice * (1 - discount / 100)).toBeGreaterThanOrEqual(item.costPrice);
    });

    it('handles already expired items (daysToExpiry < 0)', () => {
      const item = {
        costPrice: 60,
        sellingPrice: 100, // 40% margin
        quantity: 5,
        avgDailySales: 1,
      };

      const discount = suggestDiscount(item, -2, 'EXPIRED');
      expect(discount).toBe(40);
    });

    it('works with backwards compatible calculateDiscount export', () => {
      const item = { costPrice: 50, sellingPrice: 100 };
      expect(calculateDiscount(item, -1, 'EXPIRED')).toBe(50);
    });

    it('ensures Mother Dairy Classic Dahi expiring in 1 day gets a discount even if marked STOCKOUT_RISK or missing cost', () => {
      // Precedence: Expiring Soon items take priority over the Stockout Risk 0% rule
      const motherDairy = {
        name: 'Mother Dairy Classic Dahi 400g',
        sellingPrice: 40,
        costPrice: 32,
        quantity: 18,
        avgDailySales: 6,
      };

      // Even if triageStatus passed is STOCKOUT_RISK, 1 day to expiry means EXPIRING_SOON takes priority
      const discountWithCost = suggestDiscount(motherDairy, 1, 'STOCKOUT_RISK');
      expect(discountWithCost).toBeGreaterThan(0);
      expect(discountWithCost).toBe(20); // 20% margin (32 cost, 40 sell) -> 20% discount

      // Boundary case: quantity 6, daily sales 6 -> daysCover = 1. Expiry = 1 day.
      // If STOCKOUT_RISK was evaluated first, daysCover == daysToExpiry would return 0% off.
      // But Expiring Soon takes precedence, so it MUST get the 20% discount!
      const motherDairyBoundary = {
        name: 'Mother Dairy Classic Dahi 400g',
        sellingPrice: 40,
        costPrice: 32,
        quantity: 6,
        avgDailySales: 6,
      };
      const discountBoundary = suggestDiscount(motherDairyBoundary, 1, 'STOCKOUT_RISK');
      expect(discountBoundary).toBe(20);

      // Missing cost price: must use documented default cost ratio from config (75% cost -> 25% margin)
      const motherDairyNoCost = {
        name: 'Mother Dairy Classic Dahi 400g',
        sellingPrice: 40,
        quantity: 18,
        avgDailySales: 6,
      };

      const discountNoCost = suggestDiscount(motherDairyNoCost, 1, 'EXPIRING_SOON');
      expect(discountNoCost).toBeGreaterThan(0);
      expect(discountNoCost).toBe(25); // 25% margin from 75% default cost
    });
  });
});
