import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  itemSchema,
  promoRequestSchema,
  validateItem,
  validatePromoRequest,
} from '../utils/validators.js';

describe('Zod Validators (node:test)', () => {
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
