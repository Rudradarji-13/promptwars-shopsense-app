/**
 * Format a price or currency amount consistently in Indian Rupees (₹).
 * Uses whole rupees if integer, or 2 decimal places only when needed.
 *
 * @param {number|null} amount - The amount to format.
 * @returns {string} Formatted currency string.
 */
export function formatCurrency(amount) {
  if (amount == null || isNaN(Number(amount))) {
    return '₹0';
  }
  const num = Number(amount);
  const rounded = Math.round(num * 100) / 100;
  if (Number.isInteger(rounded)) {
    return `₹${rounded.toLocaleString('en-IN')}`;
  }
  return `₹${rounded.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const formatPrice = formatCurrency;

/**
 * Format a date string in en-IN locale.
 * @param {string|null} dateStr - ISO date string (YYYY-MM-DD).
 * @returns {string} Formatted date string or '—'.
 */
export function formatDate(dateStr) {
  if (!dateStr) {
    return '—';
  }
  try {
    const date = new Date(dateStr + 'T00:00:00');
    return new Intl.DateTimeFormat('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  } catch {
    return '—';
  }
}

/**
 * Generate a WhatsApp share link with pre-filled text.
 * @param {string} text - Message text to share.
 * @returns {string} wa.me URL.
 */
export function generateWhatsAppLink(text) {
  const encoded = encodeURIComponent(text);
  return `https://wa.me/?text=${encoded}`;
}
