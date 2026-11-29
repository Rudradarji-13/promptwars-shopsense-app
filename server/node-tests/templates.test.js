import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getTemplateBookends,
  generateTemplatePromo,
  generateTemplateBatchPromo,
} from '../services/templateService.js';
import { buildItemLine } from '../utils/promoFormatter.js';

describe('Template Promo Service (node:test)', () => {
  it('formats item line with discount as "• Name: X% OFF, ₹sale (was ₹orig)"', () => {
    const item = {
      name: 'Organic Milk',
      suggestedDiscount: 20,
      discountedPrice: 80,
      sellingPrice: 100,
    };
    const line = buildItemLine(item);
    assert.equal(line, '• Organic Milk: 20% OFF, ₹80 (was ₹100)');
  });

  it('formats 0% discount item line as "• Name: ₹price" without mentioning "0% OFF"', () => {
    const item = {
      name: 'Basmati Rice',
      suggestedDiscount: 0,
      discountedPrice: 150,
      sellingPrice: 150,
    };
    const line = buildItemLine(item);
    assert.equal(line, '• Basmati Rice: ₹150');
  });

  it('provides localized template bookends for en, hi, and hinglish', () => {
    const en = getTemplateBookends('en');
    assert.ok(en.opening.length > 0);
    assert.ok(en.closing.length > 0);

    const hi = getTemplateBookends('hi');
    assert.ok(hi.opening.length > 0);
    assert.ok(hi.closing.length > 0);

    const hinglish = getTemplateBookends('hinglish');
    assert.ok(hinglish.opening.length > 0);
    assert.ok(hinglish.closing.length > 0);
  });

  it('generates a complete fallback WhatsApp message and shelf sign', () => {
    const sampleItem = {
      name: 'Paneer 200g',
      sellingPrice: 100,
      suggestedDiscount: 15,
      discountedPrice: 85,
      triage: { status: 'EXPIRING_SOON', daysToExpiry: 2 },
    };

    const result = generateTemplatePromo(sampleItem, 'en');
    assert.ok(result.whatsapp);
    assert.ok(result.whatsapp.includes('• Paneer 200g: 15% OFF, ₹85 (was ₹100)'));
    assert.ok(result.shelf);
    assert.ok(result.shelf.includes('• Paneer 200g: 15% OFF, ₹85 (was ₹100)'));
  });

  it('generates batch promo combining multiple items line by line', () => {
    const items = [
      {
        name: 'Paneer 200g',
        sellingPrice: 100,
        suggestedDiscount: 15,
        discountedPrice: 85,
        triage: { status: 'EXPIRING_SOON' },
      },
      {
        name: 'Tata Salt 1kg',
        sellingPrice: 28,
        suggestedDiscount: 0,
        discountedPrice: 28,
        triage: { status: 'HEALTHY' },
      },
    ];

    const result = generateTemplateBatchPromo(items, 'en');
    assert.ok(result.whatsapp);
    assert.ok(result.whatsapp.includes('• Paneer 200g: 15% OFF, ₹85 (was ₹100)'));
    assert.ok(result.whatsapp.includes('• Tata Salt 1kg: ₹28'));
    assert.ok(result.shelf);
  });
});
