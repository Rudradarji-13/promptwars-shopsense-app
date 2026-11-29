import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  itemSchema,
  promoRequestSchema,
  validateItem,
  validatePromoRequest,
} from '../utils/validators.js';

describe('Zod Validators (node:test)', () => {
  describe('validateItem', () => {
    it('validates a correct inventory item', () => {
      const valid = {
        name: 'Organic Milk',
        category: 'Dairy',
        quantity: 10,
        unit: 'packet',
        costPrice: 40,
        sellingPrice: 50,
        expiryDate: '2026-12-31',
        avgDailySales: 2,
        reorderLevel: 5,
      };

      const result = validateItem(valid);
      assert.equal(result.success, true);
      assert.equal(result.data.name, 'Organic Milk');
    });

    it('rejects an item with negative price or quantity', () => {
      const invalid = {
        name: 'Bad Item',
        category: 'Dairy',
        quantity: -5,
        unit: 'pcs',
        costPrice: 10,
        sellingPrice: -10,
        avgDailySales: 1,
      };

      const result = validateItem(invalid);
      assert.equal(result.success, false);
      assert.ok(result.error);
    });
  });

  describe('itemSchema directly', () => {
    it('accepts a valid item', () => {
      const valid = {
        name: 'Whole Wheat Bread',
        category: 'Bakery',
        quantity: 25,
        unit: 'loaf',
        costPrice: 30,
        sellingPrice: 45,
        expiryDate: '2026-12-25',
        avgDailySales: 5,
        reorderLevel: 10,
      };

      const parsed = itemSchema.safeParse(valid);
      assert.equal(parsed.success, true);
      assert.equal(parsed.data.name, 'Whole Wheat Bread');
    });

    it('rejects a negative qty', () => {
      const item = {
        name: 'Item',
        category: 'Bakery',
        quantity: -1,
        unit: 'pcs',
        costPrice: 10,
        sellingPrice: 20,
      };

      const parsed = itemSchema.safeParse(item);
      assert.equal(parsed.success, false);
      assert.ok(parsed.error.issues.some((i) => i.path.includes('quantity')));
    });

    it('rejects a negative price', () => {
      const item = {
        name: 'Item',
        category: 'Bakery',
        quantity: 10,
        unit: 'pcs',
        costPrice: 10,
        sellingPrice: -5,
      };

      const parsed = itemSchema.safeParse(item);
      assert.equal(parsed.success, false);
      assert.ok(parsed.error.issues.some((i) => i.path.includes('sellingPrice')));
    });

    it('rejects an empty name', () => {
      const item = {
        name: '',
        category: 'Bakery',
        quantity: 10,
        unit: 'pcs',
        costPrice: 10,
        sellingPrice: 20,
      };

      const parsed = itemSchema.safeParse(item);
      assert.equal(parsed.success, false);
      assert.ok(parsed.error.issues.some((i) => i.path.includes('name')));
    });

    it('rejects a name over the length limit', () => {
      const item = {
        name: 'x'.repeat(105),
        category: 'Bakery',
        quantity: 10,
        unit: 'pcs',
        costPrice: 10,
        sellingPrice: 20,
      };

      const parsed = itemSchema.safeParse(item);
      assert.equal(parsed.success, false);
      assert.ok(parsed.error.issues.some((i) => i.path.includes('name')));
    });

    it('rejects an invalid expiry date', () => {
      const item = {
        name: 'Item',
        category: 'Bakery',
        quantity: 10,
        unit: 'pcs',
        costPrice: 10,
        sellingPrice: 20,
        expiryDate: 12345, // invalid type for string schema
      };

      const parsed = itemSchema.safeParse(item);
      assert.equal(parsed.success, false);
      assert.ok(parsed.error.issues.some((i) => i.path.includes('expiryDate')));
    });
  });

  describe('validatePromoRequest', () => {
    it('validates promo requests with inline item payloads', () => {
      const promoPayload = {
        items: [
          {
            name: 'Butter 500g',
            category: 'Dairy',
            quantity: 20,
            sellingPrice: 250,
            costPrice: 200,
            expiryDate: '2026-06-30',
            avgDailySales: 1,
            unit: 'pack',
          },
        ],
        language: 'hinglish',
      };

      const result = validatePromoRequest(promoPayload);
      assert.equal(result.success, true);
      assert.equal(result.data.items.length, 1);
      assert.equal(result.data.language, 'hinglish');
    });

    it('validates promo requests with UUID itemIds', () => {
      const promoPayload = {
        itemIds: ['11111111-1111-1111-1111-111111111111'],
        language: 'en',
      };

      const result = validatePromoRequest(promoPayload);
      assert.equal(result.success, true);
      assert.equal(result.data.itemIds.length, 1);
    });

    it('rejects promo request if neither items nor itemIds are provided', () => {
      const emptyPayload = {
        language: 'en',
      };

      const result = validatePromoRequest(emptyPayload);
      assert.equal(result.success, false);
    });
  });

  describe('promoRequestSchema directly', () => {
    it('accepts a valid inline-items payload', () => {
      const payload = {
        items: [
          {
            name: 'Amul Butter 100g',
            category: 'Dairy',
            quantity: 10,
            sellingPrice: 58,
            costPrice: 50,
            expiryDate: '2026-12-31',
            avgDailySales: 2,
            unit: 'pcs',
          },
        ],
        language: 'hi',
      };

      const parsed = promoRequestSchema.safeParse(payload);
      assert.equal(parsed.success, true);
      assert.equal(parsed.data.items.length, 1);
      assert.equal(parsed.data.language, 'hi');
    });

    it('rejects an empty items list', () => {
      const payload = {
        items: [],
        language: 'en',
      };

      const parsed = promoRequestSchema.safeParse(payload);
      assert.equal(parsed.success, false);
      assert.ok(parsed.error.issues.some((i) => i.path.includes('items')));
    });

    it('rejects a malformed item', () => {
      const payload = {
        items: [
          {
            name: '', // empty name is invalid
            sellingPrice: -10, // negative price is invalid
          },
        ],
        language: 'en',
      };

      const parsed = promoRequestSchema.safeParse(payload);
      assert.equal(parsed.success, false);
      assert.ok(parsed.error.issues.length > 0);
    });

    it('rejects an unsupported language', () => {
      const payload = {
        items: [
          {
            name: 'Milk 1L',
            sellingPrice: 60,
          },
        ],
        language: 'fr', // not en, hi, or hinglish
      };

      const parsed = promoRequestSchema.safeParse(payload);
      assert.equal(parsed.success, false);
      assert.ok(parsed.error.issues.some((i) => i.path.includes('language')));
    });
  });
});
