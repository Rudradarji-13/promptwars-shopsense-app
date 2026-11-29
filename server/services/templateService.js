/**
 * @fileoverview Template-based promotional copy generator (fallback).
 *
 * Provides locale-aware opening and closing bookends in English, Hindi,
 * and Hinglish. Uses the shared buildItemLine() helper so that the item
 * listings are ALWAYS built deterministically in code with consistent ₹ formatting.
 */

import { buildItemLine } from '../utils/promoFormatter.js';

/**
 * Standard friendly opening and closing bookends by language.
 */
export const TEMPLATE_BOOKENDS = {
  en: {
    opening: '🔥 Special deals available today at our store!',
    closing: '🏃 Grab them before stock runs out! Visit us today or reply to order.',
    shelfHeader: 'SPECIAL STORE OFFERS',
    shelfFooter: 'Limited stock available in store',
  },
  hi: {
    opening: '🔥 हमारी दुकान पर आज का विशेष ऑफर!',
    closing: '🏃 सीमित स्टॉक! आज ही दुकान पर आएं या ऑर्डर करने के लिए रिप्लाई करें।',
    shelfHeader: 'दुकान का विशेष ऑफर',
    shelfFooter: 'सीमित स्टॉक उपलब्ध',
  },
  hinglish: {
    opening: '🔥 Aaj ka special offer hamari dukaan par!',
    closing: '🏃 Stock khatam hone se pehle grab karo! Call karo ya store visit karo.',
    shelfHeader: 'SPECIAL STORE OFFERS',
    shelfFooter: 'Limited stock available in store',
  },
};

/**
 * Get the opening, closing, and shelf headers for a given language.
 *
 * @param {'en'|'hi'|'hinglish'} [language='en']
 * @returns {{ opening: string, closing: string, shelfHeader: string, shelfFooter: string }}
 */
export function getTemplateBookends(language = 'en') {
  return TEMPLATE_BOOKENDS[language] || TEMPLATE_BOOKENDS.en;
}

/**
 * Generate promotional copy for a single item using static templates and code-built lines.
 *
 * @param {Object} item
 * @param {'en'|'hi'|'hinglish'} [language='en']
 * @returns {{ whatsapp: string, shelf: string }}
 */
export function generateTemplatePromo(item, language = 'en') {
  const bookends = getTemplateBookends(language);
  const itemLine = buildItemLine(item);

  const whatsapp = `${bookends.opening}\n\n${itemLine}\n\n${bookends.closing}`;
  const shelf = `${bookends.shelfHeader}\n${itemLine}\n${bookends.shelfFooter}`;

  return { whatsapp, shelf };
}

/**
 * Generate a combined promotional message for multiple items.
 *
 * @param {Array<Object>} items
 * @param {'en'|'hi'|'hinglish'} [language='en']
 * @returns {{ whatsapp: string, shelf: string }}
 */
export function generateTemplateBatchPromo(items, language = 'en') {
  const bookends = getTemplateBookends(language);
  const itemLines = items.map(buildItemLine).join('\n');

  const whatsapp = `${bookends.opening}\n\n${itemLines}\n\n${bookends.closing}`;
  const shelf = `${bookends.shelfHeader}\n${itemLines}\n${bookends.shelfFooter}`;

  return { whatsapp, shelf };
}
