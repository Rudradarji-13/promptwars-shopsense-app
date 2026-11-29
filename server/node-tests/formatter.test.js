import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatPrice } from '../utils/promoFormatter.js';

describe('Price Formatter (node:test)', () => {
  it('formats whole integer amounts without decimals', () => {
    assert.equal(formatPrice(100), '₹100');
    assert.equal(formatPrice(0), '₹0');
    assert.equal(formatPrice(4500), '₹4500');
  });

  it('formats fractional amounts with up to 2 decimal places', () => {
    assert.equal(formatPrice(99.5), '₹99.50');
    assert.equal(formatPrice(49.99), '₹49.99');
    assert.equal(formatPrice(12.345), '₹12.35');
  });

  it('handles negative or invalid numbers safely', () => {
    assert.equal(formatPrice(-50), '₹-50');
    assert.equal(formatPrice(null), '₹0');
    assert.equal(formatPrice(undefined), '₹0');
    assert.equal(formatPrice('abc'), '₹0');
  });
});
