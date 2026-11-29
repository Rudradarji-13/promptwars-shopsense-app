/**
 * @fileoverview Orchestration layer for promotional copy generation.
 *
 * Flow:
 *  1. For each item, compute suggested discount and discounted price in code.
 *  2. Build item lines in code, strictly as:
 *       "• Name: X% OFF, ₹sale (was ₹orig)"
 *     or if 0% discount:
 *       "• Name: ₹price"
 *  3. Attempt AI generation for opening and closing bookends.
 *  4. Fall back to locale-aware templates if AI key is missing or model fails.
 *  5. Assemble final message as: opening + code-built item line(s) + closing.
 *  6. Format shelf signs identically using code-built lines and the shared ₹ helper.
 */

import { suggestDiscount } from '../utils/discountCalculator.js';
import { generateAIPromo } from './aiService.js';
import { getTemplateBookends } from './templateService.js';
import { buildItemLine, sanitizeItemName } from '../utils/promoFormatter.js';

/**
 * Generate promotional copy for a list of triaged inventory items.
 *
 * @param {Array<Object>} items – items that carry triage data.
 * @param {'en'|'hi'|'hinglish'} [language='en']
 * @param {{ bypassCache?: boolean }} [options={}]
 * @returns {Promise<Array<Object>>} Promo objects, one per input item.
 */
async function generatePromos(items, language = 'en', options = {}) {
  /* ── Step 1: enrich each item with deterministic discount and clean name ── */
  const enrichedItems = items.map((item) => {
    const suggestedDiscount = suggestDiscount(
      item,
      item.triage?.daysToExpiry ?? item.daysToExpiry,
      item.triage?.status ?? item.triageStatus,
    );

    const sellingPrice = Number(item.sellingPrice) || 0;
    const discountedPrice =
      suggestedDiscount > 0
        ? Math.round(sellingPrice * (1 - suggestedDiscount / 100) * 100) / 100
        : sellingPrice;

    return {
      ...item,
      name: sanitizeItemName(item.name),
      suggestedDiscount,
      discountedPrice,
    };
  });

  /* ── Step 2: obtain opening and closing lines (AI first, then template fallback) ── */
  let bookends = null;
  let source = 'template';

  try {
    const aiBookends = await generateAIPromo(enrichedItems, language, options);
    if (aiBookends && aiBookends.opening && aiBookends.closing) {
      bookends = aiBookends;
      source = 'ai';
    }
  } catch {
    /* Fall through to templates */
  }

  const templateBookends = getTemplateBookends(language);
  if (!bookends) {
    bookends = {
      opening: templateBookends.opening,
      closing: templateBookends.closing,
    };
    source = 'template';
  }

  const notice = source === 'template' ? 'AI unavailable, showing template copy' : null;
  const shelfHeader = templateBookends.shelfHeader;
  const shelfFooter = templateBookends.shelfFooter;

  /* ── Step 3: assemble individual and batch promo messages ── */
  const promos = enrichedItems.map((item) => {
    const itemLine = buildItemLine(item);
    const whatsapp = `${bookends.opening}\n\n${itemLine}\n\n${bookends.closing}`;
    const shelf = `${shelfHeader}\n${itemLine}\n${shelfFooter}`;

    return {
      itemId: item.id || 'item-preview',
      name: item.name,
      discount: item.suggestedDiscount,
      originalPrice: item.sellingPrice,
      discountedPrice: item.discountedPrice,
      whatsapp,
      shelf,
      source,
      notice,
    };
  });

  // Attach combined multi-item broadcast message for batch views
  const allItemLines = enrichedItems.map(buildItemLine).join('\n');
  const batchWhatsapp = `${bookends.opening}\n\n${allItemLines}\n\n${bookends.closing}`;
  const batchShelf = `${shelfHeader}\n${allItemLines}\n${shelfFooter}`;

  promos.batchPromo = {
    whatsapp: batchWhatsapp,
    shelf: batchShelf,
    source,
    notice,
    itemCount: enrichedItems.length,
  };

  return promos;
}

export { generatePromos };
