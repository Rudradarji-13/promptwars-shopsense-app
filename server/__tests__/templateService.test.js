import { describe, it, expect } from 'vitest';
import { generateTemplatePromo, generateTemplateBatchPromo, getTemplateBookends } from '../services/templateService.js';

describe('templateService', () => {
  const sampleItem = {
    id: 'test-1',
    name: 'Mother Dairy Paneer 200g',
    sellingPrice: 90,
    suggestedDiscount: 20,
    discountedPrice: 72,
    triage: {
      status: 'EXPIRING_SOON',
      daysToExpiry: 2,
    },
  };

  it('generates English WhatsApp copy with code-built line format and ₹ helper', () => {
    const promo = generateTemplatePromo(sampleItem, 'en');
    expect(promo.whatsapp).toContain('• Mother Dairy Paneer 200g: 20% OFF, ₹72 (was ₹90)');
    expect(promo.whatsapp).toMatch(/[🔥🏃]/u); // Emojis in bookends
    expect(promo.shelf).toContain('• Mother Dairy Paneer 200g: 20% OFF, ₹72 (was ₹90)');
    expect(promo.shelf).toContain('SPECIAL STORE OFFERS');
  });

  it('generates Hindi copy with Hindi bookends and exact code-built item line', () => {
    const promo = generateTemplatePromo(sampleItem, 'hi');
    expect(promo.whatsapp).toContain('हमारी दुकान पर आज का विशेष ऑफर!');
    expect(promo.whatsapp).toContain('• Mother Dairy Paneer 200g: 20% OFF, ₹72 (was ₹90)');
    expect(promo.shelf).toContain('दुकान का विशेष ऑफर');
  });

  it('generates Hinglish copy combining Hinglish bookends with exact code-built item line', () => {
    const promo = generateTemplatePromo(sampleItem, 'hinglish');
    expect(promo.whatsapp).toContain('Aaj ka special offer hamari dukaan par!');
    expect(promo.whatsapp).toContain('• Mother Dairy Paneer 200g: 20% OFF, ₹72 (was ₹90)');
  });

  it('generates batch promo combining multiple items line by line', () => {
    const items = [
      sampleItem,
      {
        id: 'test-2',
        name: 'Tata Salt 1kg',
        sellingPrice: 28,
        suggestedDiscount: 0,
        discountedPrice: 28,
        triage: { status: 'HEALTHY' },
      },
    ];

    const batch = generateTemplateBatchPromo(items, 'en');
    expect(batch.whatsapp).toContain('• Mother Dairy Paneer 200g: 20% OFF, ₹72 (was ₹90)');
    expect(batch.whatsapp).toContain('• Tata Salt 1kg: ₹28');
    expect(batch.shelf).toContain('• Mother Dairy Paneer 200g: 20% OFF, ₹72 (was ₹90)');
    expect(batch.shelf).toContain('• Tata Salt 1kg: ₹28');
  });

  it('provides bookends for all supported languages', () => {
    expect(getTemplateBookends('en')).toBeDefined();
    expect(getTemplateBookends('hi')).toBeDefined();
    expect(getTemplateBookends('hinglish')).toBeDefined();
  });
});
