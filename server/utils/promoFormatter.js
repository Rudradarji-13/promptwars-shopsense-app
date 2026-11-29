/**
 * @fileoverview Promotional formatting and safety helpers for ShopSense.
 *
 * Guarantees consistent ₹ formatting, strict 60-character length capping,
 * control character stripping, and deterministic item line building.
 */

/**
 * Format a price consistently in Indian Rupees (₹).
 * Uses whole rupees if integer, or 2 decimal places only when needed.
 *
 * @param {number|string} amount
 * @returns {string} e.g. "₹50", "₹45.50", "₹0"
 */
export function formatPrice(amount) {
  if (amount == null || isNaN(Number(amount))) return '₹0';
  const num = Number(amount);
  const rounded = Math.round(num * 100) / 100;
  if (Number.isInteger(rounded)) {
    return `₹${rounded}`;
  }
  return `₹${rounded.toFixed(2)}`;
}

/**
 * Sanitize and cap item names before they go into any prompt or message.
 * Strips control characters (including \n, \r, \t, \0), HTML tags,
 * collapses whitespace, and strictly caps at 60 characters.
 *
 * @param {unknown} name
 * @returns {string}
 */
export function sanitizeItemName(name) {
  if (typeof name !== 'string') return '';
  // 1. Strip control characters (ASCII 0-31 and 127) including \n, \r, \t, \0
  // eslint-disable-next-line no-control-regex
  let cleaned = name.replace(/[\x00-\x1F\x7F]/g, ' ');
  // 2. Strip HTML tags
  cleaned = cleaned.replace(/<[^>]*>/g, '');
  // 3. Strip formula injection prefixes
  cleaned = cleaned.replace(/^[=+\-@]+/, '');
  // 4. Collapse multiple spaces and trim
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  // 5. Strictly cap at 60 characters
  return cleaned.slice(0, 60);
}

/**
 * Build the item line in code, one per line, exactly matching the specification:
 *   "• Name: X% OFF, ₹sale (was ₹orig)"
 * If discount is 0%, outputs:
 *   "• Name: ₹price"
 *
 * @param {{ name: string, suggestedDiscount?: number, discount?: number, sellingPrice?: number, originalPrice?: number, discountedPrice?: number }} item
 * @returns {string}
 */
export function buildItemLine(item) {
  const name = sanitizeItemName(item.name || 'Item');
  const discount = Math.round(Number(item.suggestedDiscount ?? item.discount ?? 0));
  const origPrice = Number(item.sellingPrice ?? item.originalPrice ?? 0);
  const salePrice = Number(item.discountedPrice ?? (discount > 0 ? origPrice * (1 - discount / 100) : origPrice));

  if (discount > 0) {
    return `• ${name}: ${discount}% OFF, ${formatPrice(salePrice)} (was ${formatPrice(origPrice)})`;
  }
  return `• ${name}: ${formatPrice(origPrice)}`;
}
