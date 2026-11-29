import { describe, it, expect } from 'vitest';
import { validateItem, validatePromoRequest } from '../utils/validators.js';

describe('validators', () => {
  describe('validateItem', () => {
    it('accepts valid item data', () => {
      const data = {
        name: 'Amul Butter 100g',
        category: 'Dairy',
        quantity: 20,
        unit: 'pcs',
        costPrice: 50,
        sellingPrice: 58,
        expiryDate: '2026-12-31',
        avgDailySales: 2,
        reorderLevel: 5,
        leadTimeDays: 7,
      };

      const result = validateItem(data);
      expect(result.success).toBe(true);
      expect(result.data.name).toBe('Amul Butter 100g');
    });

    it('rejects negative numbers for quantity, costPrice, sellingPrice', () => {
      expect(validateItem({ name: 'A', category: 'B', quantity: -5, unit: 'pcs', costPrice: 10, sellingPrice: 20 }).success).toBe(false);
      expect(validateItem({ name: 'A', category: 'B', quantity: 5, unit: 'pcs', costPrice: -10, sellingPrice: 20 }).success).toBe(false);
      expect(validateItem({ name: 'A', category: 'B', quantity: 5, unit: 'pcs', costPrice: 10, sellingPrice: -20 }).success).toBe(false);
    });

    it('rejects missing required string fields', () => {
      expect(validateItem({ quantity: 5, unit: 'pcs', costPrice: 10, sellingPrice: 20 }).success).toBe(false); // missing name
      expect(validateItem({ name: 'A', quantity: 5, unit: 'pcs', costPrice: 10, sellingPrice: 20 }).success).toBe(false); // missing category
      expect(validateItem({ name: 'A', category: 'B', quantity: 5, costPrice: 10, sellingPrice: 20 }).success).toBe(false); // missing unit
    });

    it('rejects absurd string lengths to prevent memory attacks', () => {
      const longName = 'x'.repeat(105);
      const res = validateItem({
        name: longName,
        category: 'Dairy',
        quantity: 5,
        unit: 'pcs',
        costPrice: 10,
        sellingPrice: 20,
      });
      expect(res.success).toBe(false);
    });
  });

  describe('validatePromoRequest', () => {
    const validUuid = '123e4567-e89b-12d3-a456-426614174000';

    it('accepts valid UUID array and supported language', () => {
      const res = validatePromoRequest({
        itemIds: [validUuid],
        language: 'hi',
      });
      expect(res.success).toBe(true);
      expect(res.data.language).toBe('hi');
    });

    it('defaults language to en if not specified', () => {
      const res = validatePromoRequest({
        itemIds: [validUuid],
      });
      expect(res.success).toBe(true);
      expect(res.data.language).toBe('en');
    });

    it('rejects invalid non-UUID strings', () => {
      const res = validatePromoRequest({
        itemIds: ['not-a-valid-uuid'],
      });
      expect(res.success).toBe(false);
    });

    it('rejects empty itemIds array', () => {
      const res = validatePromoRequest({
        itemIds: [],
      });
      expect(res.success).toBe(false);
    });

    it('rejects unsupported language option', () => {
      const res = validatePromoRequest({
        itemIds: [validUuid],
        language: 'french',
      });
      expect(res.success).toBe(false);
    });

    it('accepts valid inline items payload for stateless generation', () => {
      const res = validatePromoRequest({
        items: [
          {
            name: 'Paneer 200g',
            sellingPrice: 80,
            quantity: 5,
          },
        ],
        language: 'hinglish',
      });
      expect(res.success).toBe(true);
      expect(res.data.items).toHaveLength(1);
      expect(res.data.language).toBe('hinglish');
    });

    it('rejects inline items with missing required fields or negative prices', () => {
      const res = validatePromoRequest({
        items: [
          {
            name: '',
            sellingPrice: -50,
          },
        ],
      });
      expect(res.success).toBe(false);
    });
  });
});
