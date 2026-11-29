/**
 * @fileoverview Input sanitization utilities.
 *
 * Every user-supplied string passes through sanitizeString() before being
 * stored or used in prompts.  This guards against:
 *   - HTML/script injection (tags stripped)
 *   - CSV formula injection (dangerous leading chars removed)
 *   - Null-byte attacks
 */

export { sanitizeItemName } from './promoFormatter.js';

/**
 * Sanitize a string value.
 *
 * @param {unknown} value  – The raw input (coerced to string if needed).
 * @param {number}  maxLength – Maximum allowed length after trimming.
 * @returns {string} A cleaned, length-capped string.
 */
export function sanitizeString(value, maxLength = 500) {
  if (typeof value !== 'string') return '';

  let sanitized = value;

  // 1. Strip HTML / XML tags
  sanitized = sanitized.replace(/<[^>]*>/g, '');

  // 2. Remove CSV-formula-injection prefixes (=, +, -, @, tab, CR)
  sanitized = sanitized.replace(/^[=+\-@\t\r]+/, '');

  // 3. Remove null bytes
  sanitized = sanitized.replace(/\0/g, '');

  // 4. Trim whitespace and enforce length cap
  sanitized = sanitized.trim().substring(0, maxLength);

  return sanitized;
}
