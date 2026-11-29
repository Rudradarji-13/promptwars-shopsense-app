/**
 * @fileoverview Deterministic discount calculator for ShopSense.
 *
 * Core Business Invariant:
 *   discountedPrice = sellingPrice × (1 − discount / 100) ≥ costPrice
 * The shop NEVER sells below cost.
 *
 * Rules:
 *   1. Selling price <= cost price -> 0%
 *   2. Stockout Risk AND not expiresBeforeSell -> 0% (sells out at full price before expiry)
 *   3. Stockout Risk AND expiresBeforeSell -> gets graduated discount based on days to expiry
 *   4. EXPIRED -> full margin discount
 *   5. EXPIRING SOON -> graduated discount (<=1d: 100%, 2-3d: 75%, 4-7d: 50%, >7d: 25% of margin)
 *   6. DEAD STOCK -> 50% of margin
 *   7. HEALTHY -> 0%
 *
 * All discounts are rounded to nearest 5% and strictly capped so discounted price >= cost price.
 */

import { CONFIG } from '../config.js';

/**
 * Checks whether an item's stock will expire before it naturally sells out.
 *
 * @param {{ quantity?: number, avgDailySales?: number }} item
 * @param {number|null} daysToExpiry - Days until expiry (null if non-perishable).
 * @returns {boolean}
 */
export function doesExpireBeforeSell(item, daysToExpiry) {
  if (daysToExpiry === null || daysToExpiry === undefined) {
    return false;
  }

  // Already expired or expiring today
  if (daysToExpiry <= 0) {
    return true;
  }

  const quantity = Number(item.quantity) || 0;
  const avgDailySales = Number(item.avgDailySales) || 0;

  // Zero sales velocity with remaining stock will definitely expire before selling
  if (avgDailySales <= 0) {
    return quantity > 0;
  }

  const daysCover = Math.floor(quantity / avgDailySales);

  // Boundary condition: if daysCover === daysToExpiry, it sells out before/on expiry.
  // It only expires before selling if daysToExpiry is strictly less than daysCover.
  return daysToExpiry < daysCover;
}

/**
 * Calculate a suggested discount percentage for an inventory item.
 *
 * @param {{ costPrice: number, sellingPrice: number, quantity?: number, avgDailySales?: number, expiryDate?: string }} item
 * @param {number|null} [daysToExpiry=null] - Days until expiry.
 * @param {string|null} [triageStatus=null] - One of TRIAGE_STATUS values.
 * @returns {number} Discount percentage (integer multiple of 5, 0-100).
 */
export function suggestDiscount(item, daysToExpiry = null, triageStatus = null) {
  const sellingPrice = Number(item.sellingPrice) || 0;

  // Resolve cost price: use provided costPrice if valid and positive,
  // or fall back to documented default cost assumption in CONFIG.DEFAULT_COST_RATIO
  let costPrice;
  if (
    item.costPrice !== undefined &&
    item.costPrice !== null &&
    !isNaN(Number(item.costPrice)) &&
    Number(item.costPrice) > 0
  ) {
    costPrice = Number(item.costPrice);
  } else {
    // Documented assumption: wholesale cost is 75% of selling price when omitted
    costPrice = Math.round(sellingPrice * (CONFIG.DEFAULT_COST_RATIO ?? 0.75) * 100) / 100;
  }

  // No room for discount if selling price is at or below cost
  if (sellingPrice <= costPrice || sellingPrice <= 0) {
    return 0;
  }

  const margin = sellingPrice - costPrice;
  const maxDiscountPercent = (margin / sellingPrice) * 100;

  // Resolve daysToExpiry if not passed directly
  let resolvedDaysToExpiry = daysToExpiry;
  if (resolvedDaysToExpiry === null && item.triage?.daysToExpiry !== undefined) {
    resolvedDaysToExpiry = item.triage.daysToExpiry;
  }
  if (resolvedDaysToExpiry === null && item.daysToExpiry !== undefined) {
    resolvedDaysToExpiry = item.daysToExpiry;
  }

  // Resolve status if not passed directly
  const status = triageStatus || item.triageStatus || item.triage?.status || 'HEALTHY';

  // Expired and Expiring Soon items (<= 1 day) ALWAYS take priority over the Stockout Risk 0% rule
  const isExpired =
    resolvedDaysToExpiry !== null ? resolvedDaysToExpiry < 0 : status === 'EXPIRED';
  const isExpiringUrgent =
    resolvedDaysToExpiry !== null && resolvedDaysToExpiry <= 1;

  let effectiveStatus = status;
  if (isExpired) {
    effectiveStatus = 'EXPIRED';
  } else if (isExpiringUrgent) {
    effectiveStatus = 'EXPIRING_SOON';
  }

  const expiresBeforeSell = doesExpireBeforeSell(item, resolvedDaysToExpiry);

  let rawPercent = 0;

  switch (effectiveStatus) {
    /* ── EXPIRED: full margin clearance ── */
    case 'EXPIRED':
      rawPercent = maxDiscountPercent;
      break;

    /* ── EXPIRING SOON: graduated urgency (always prioritized) ── */
    case 'EXPIRING_SOON': {
      const days = resolvedDaysToExpiry !== null ? resolvedDaysToExpiry : 1;
      const scale =
        days <= 1 ? 1.0 :
        days <= 3 ? 0.75 :
        days <= 7 ? 0.5 :
                    0.25;
      rawPercent = maxDiscountPercent * scale;
      break;
    }

    /* ── STOCKOUT RISK (only for items not expired or urgently expiring) ── */
    case 'STOCKOUT_RISK': {
      // If it will sell out at full price before expiring, do NOT discount
      if (!expiresBeforeSell) {
        return 0;
      }
      // If it expires before selling out, apply graduated expiry discount
      if (resolvedDaysToExpiry !== null) {
        const scale =
          resolvedDaysToExpiry <= 1 ? 1.0 :
          resolvedDaysToExpiry <= 3 ? 0.75 :
          resolvedDaysToExpiry <= 7 ? 0.5 :
                                      0.25;
        rawPercent = maxDiscountPercent * scale;
      } else {
        return 0;
      }
      break;
    }

    /* ── DEAD STOCK: moderate clearance ── */
    case 'DEAD_STOCK':
      rawPercent = maxDiscountPercent * 0.5;
      break;

    /* ── HEALTHY or other ── */
    default:
      return 0;
  }

  // Round to nearest 5%
  let discount = Math.round(rawPercent / 5) * 5;

  // Strictly cap so discounted price NEVER goes below cost price
  if (discount > maxDiscountPercent) {
    discount = Math.floor(maxDiscountPercent / 5) * 5;
  }

  // Minimum 5% if a positive discount is warranted AND stays within margin
  if (discount === 0 && rawPercent > 0 && maxDiscountPercent >= 5) {
    discount = 5;
  }

  // Final sanity check: ensure discounted price >= cost price
  const discountedPrice = sellingPrice * (1 - discount / 100);
  if (discountedPrice < costPrice) {
    discount = Math.floor(maxDiscountPercent / 5) * 5;
  }

  return discount;
}

// Alias for backwards compatibility
export const calculateDiscount = suggestDiscount;
