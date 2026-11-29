/**
 * @fileoverview Inventory triage engine for ShopSense.
 *
 * Classifies every item into exactly one health bucket using the following
 * priority (highest wins):
 *
 *   1. EXPIRED          – past its expiry date
 *   2. EXPIRING_SOON    – within the warning window
 *   3. STOCKOUT_RISK    – stock ≤ reorder level OR daysCover < lead time
 *   4. DEAD_STOCK       – quantity > 0 and effectively no sales velocity
 *   5. HEALTHY          – none of the above
 *
 * All functions are **pure** (no I/O, no side‑effects) so they are trivial
 * to unit‑test.
 */

import { CONFIG } from '../config.js';

/* ───────────────────────── Status constants ───────────────────────────────── */

/** @enum {string} */
const TRIAGE_STATUS = Object.freeze({
  EXPIRED: 'EXPIRED',
  EXPIRING_SOON: 'EXPIRING_SOON',
  STOCKOUT_RISK: 'STOCKOUT_RISK',
  DEAD_STOCK: 'DEAD_STOCK',
  HEALTHY: 'HEALTHY',
});

/**
 * UI badge configuration for each triage status.
 * Used by the front‑end to pick colour + icon.
 */
const TRIAGE_STATUS_CONFIG = Object.freeze({
  [TRIAGE_STATUS.EXPIRED]: { color: 'red', icon: '⛔' },
  [TRIAGE_STATUS.EXPIRING_SOON]: { color: 'orange', icon: '⚠️' },
  [TRIAGE_STATUS.DEAD_STOCK]: { color: 'purple', icon: '📦' },
  [TRIAGE_STATUS.STOCKOUT_RISK]: { color: 'yellow', icon: '🔻' },
  [TRIAGE_STATUS.HEALTHY]: { color: 'green', icon: '✅' },
});

/* ───────────────────────── Core helpers ────────────────────────────────────── */

/**
 * Compute the number of days of stock remaining given current quantity and
 * average daily sales.
 *
 * @param {number} quantity  – current stock count
 * @param {number} avgDailySales – average units sold per day
 * @returns {number} days of cover (Infinity when sales = 0 and stock > 0)
 */
function computeDaysCover(quantity, avgDailySales) {
  if (avgDailySales > 0) {
    return Math.floor(quantity / avgDailySales);
  }
  return quantity > 0 ? Infinity : 0;
}

/* ───────────────────────── Item triage ─────────────────────────────────────── */

/**
 * Classify a single inventory item.
 *
 * @param {Object} item – an inventory record matching the Item Schema.
 * @param {number} [expiryWarningDays=7] – the EXPIRING_SOON threshold.
 * @returns {{ status: string, daysToExpiry: number|null, daysCover: number, reason: string }}
 */
function triageItem(item, expiryWarningDays = CONFIG.EXPIRY_WARNING_DAYS) {
  const quantity = Number(item.quantity) || 0;
  const avgDailySales = Number(item.avgDailySales) || 0;
  const reorderLevel = Number(item.reorderLevel) || 0;
  const leadTimeDays = Number(item.leadTimeDays) || CONFIG.DEFAULT_LEAD_TIME_DAYS;

  /* ── Days‑to‑expiry calculation ── */
  let daysToExpiry = null;

  if (item.expiryDate) {
    /*
     * Zero out hours on both dates so we compare calendar days only.
     * Using UTC avoids timezone‑shift surprises around midnight.
     */
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiry = new Date(item.expiryDate);
    expiry.setHours(0, 0, 0, 0);

    const diffMs = expiry.getTime() - today.getTime();
    daysToExpiry = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  }

  /* ── Days of stock cover ── */
  const daysCover = computeDaysCover(quantity, avgDailySales);

  /* ── Priority cascade ── */

  /* 1 — EXPIRED */
  if (daysToExpiry !== null && daysToExpiry < 0) {
    return {
      status: TRIAGE_STATUS.EXPIRED,
      daysToExpiry,
      daysCover,
      reason: `Expired ${Math.abs(daysToExpiry)} day(s) ago`,
    };
  }

  /* 2 — EXPIRING_SOON */
  if (daysToExpiry !== null && daysToExpiry >= 0 && daysToExpiry <= expiryWarningDays) {
    return {
      status: TRIAGE_STATUS.EXPIRING_SOON,
      daysToExpiry,
      daysCover,
      reason: daysToExpiry === 0
        ? 'Expires today'
        : `Expires in ${daysToExpiry} day(s)`,
    };
  }

  /* 3 — STOCKOUT_RISK */
  if (quantity <= reorderLevel || daysCover < leadTimeDays) {
    const reasons = [];
    if (quantity <= reorderLevel) {
      reasons.push(`Stock (${quantity}) at or below reorder level (${reorderLevel})`);
    }
    if (daysCover < leadTimeDays) {
      reasons.push(`Only ${daysCover} day(s) of cover vs ${leadTimeDays}‑day lead time`);
    }
    return {
      status: TRIAGE_STATUS.STOCKOUT_RISK,
      daysToExpiry,
      daysCover,
      reason: reasons.join('; '),
    };
  }

  /* 4 — DEAD_STOCK */
  if (quantity > 0 && (avgDailySales === 0 || daysCover > CONFIG.DEAD_STOCK_DAYS_THRESHOLD)) {
    return {
      status: TRIAGE_STATUS.DEAD_STOCK,
      daysToExpiry,
      daysCover,
      reason: avgDailySales === 0
        ? 'No recorded sales'
        : `${daysCover} days of cover exceeds ${CONFIG.DEAD_STOCK_DAYS_THRESHOLD}‑day threshold`,
    };
  }

  /* 5 — HEALTHY */
  return {
    status: TRIAGE_STATUS.HEALTHY,
    daysToExpiry,
    daysCover,
    reason: 'Stock levels and expiry are within acceptable range',
  };
}

/* ───────────────────────── Batch triage ────────────────────────────────────── */

/**
 * Triage every item in the given array.
 *
 * @param {Array<Object>} items
 * @param {number} [expiryWarningDays]
 * @returns {Array<Object>} items enriched with a `triage` property.
 */
function triageInventory(items, expiryWarningDays = CONFIG.EXPIRY_WARNING_DAYS) {
  return items.map((item) => ({
    ...item,
    triage: triageItem(item, expiryWarningDays),
  }));
}

/* ───────────────────────── Summary statistics ─────────────────────────────── */

/**
 * Compute aggregate counts and financial exposure from triaged items.
 *
 * @param {Array<Object>} triagedItems – items that already carry a `triage` property.
 * @returns {{ counts: Record<string,number>, moneyAtRisk: number, total: number }}
 */
function getTriageSummary(triagedItems) {
  const counts = {
    [TRIAGE_STATUS.EXPIRED]: 0,
    [TRIAGE_STATUS.EXPIRING_SOON]: 0,
    [TRIAGE_STATUS.STOCKOUT_RISK]: 0,
    [TRIAGE_STATUS.DEAD_STOCK]: 0,
    [TRIAGE_STATUS.HEALTHY]: 0,
  };

  let moneyAtRisk = 0;

  for (const item of triagedItems) {
    const status = item.triage.status;
    counts[status] = (counts[status] || 0) + 1;

    /*
     * "Money at risk" sums the cost‑price × quantity for items in
     * the three problematic buckets: EXPIRED, EXPIRING_SOON, DEAD_STOCK.
     */
    if (
      status === TRIAGE_STATUS.EXPIRED ||
      status === TRIAGE_STATUS.EXPIRING_SOON ||
      status === TRIAGE_STATUS.DEAD_STOCK
    ) {
      moneyAtRisk += (Number(item.costPrice) || 0) * (Number(item.quantity) || 0);
    }
  }

  return {
    counts,
    moneyAtRisk: Math.round(moneyAtRisk * 100) / 100, // round to paise
    total: triagedItems.length,
  };
}

export {
  TRIAGE_STATUS,
  TRIAGE_STATUS_CONFIG,
  computeDaysCover,
  triageItem,
  triageInventory,
  getTriageSummary,
};
