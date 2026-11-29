import { describe, it, expect } from 'vitest';
import { formatCurrency, formatPrice, formatDate, generateWhatsAppLink } from '../utils/formatters.js';

describe('formatters', () => {
  describe('formatCurrency & formatPrice', () => {
    it('formats numbers to Indian Rupee (₹) representation consistently', () => {
      expect(formatCurrency(1500.5)).toBe('₹1,500.50');
      expect(formatCurrency(1500)).toBe('₹1,500');
      expect(formatPrice(45)).toBe('₹45');
      expect(formatPrice(45.25)).toBe('₹45.25');
    });

    it('handles zero and null gracefully', () => {
      expect(formatCurrency(0)).toBe('₹0');
      expect(formatCurrency(null)).toBe('₹0');
      expect(formatCurrency(undefined)).toBe('₹0');
    });
  });

  describe('formatDate', () => {
    it('formats ISO dates nicely in en-IN format', () => {
      const formatted = formatDate('2026-12-25');
      expect(formatted).toContain('2026');
      expect(formatted).toContain('Dec');
    });

    it('returns a dash for null or missing dates', () => {
      expect(formatDate(null)).toBe('—');
      expect(formatDate('')).toBe('—');
    });
  });

  describe('generateWhatsAppLink', () => {
    it('produces valid wa.me URL with properly URI-encoded text', () => {
      const msg = 'Special offers today! • Fresh Bread: 20% OFF, ₹40 (was ₹50)';
      const link = generateWhatsAppLink(msg);
      expect(link.startsWith('https://wa.me/?text=')).toBe(true);
      expect(link).toContain(encodeURIComponent(msg));
      expect(link).not.toContain(' '); // spaces encoded
    });
  });
});
