/**
 * @fileoverview Seed demo inventory data for ShopSense.
 *
 * Provides realistic Indian neighborhood shop items (Kirana / General Store)
 * with dynamic dates computed relative to today, guaranteeing that:
 *  - EXPIRED items have dates in the past
 *  - EXPIRING_SOON items expire in 1-5 days
 *  - DEAD_STOCK items have 0 or negligible daily sales with high inventory
 *  - STOCKOUT_RISK items have quantity <= reorderLevel or low days-of-cover
 *  - HEALTHY items have normal sales, adequate stock, and distant or no expiry
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * Returns a date string (YYYY-MM-DD) offset by days from today.
 *
 * @param {number} daysOffset
 * @returns {string}
 */
function offsetDate(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().split('T')[0];
}

/**
 * Generate 18 realistic items spanning all five triage categories.
 *
 * @returns {Array<Object>}
 */
export function getDemoData() {
  return [
    /* ─── 1. EXPIRED (2 items) ─── */
    {
      id: uuidv4(),
      name: 'Fresh Malai Paneer 200g',
      category: 'Dairy',
      quantity: 12,
      unit: 'pcs',
      costPrice: 70,
      sellingPrice: 90,
      expiryDate: offsetDate(-2), // 2 days ago
      avgDailySales: 4,
      reorderLevel: 5,
      leadTimeDays: 2,
    },
    {
      id: uuidv4(),
      name: 'Amul Taaza Toned Milk 500ml',
      category: 'Dairy',
      quantity: 15,
      unit: 'pouches',
      costPrice: 24,
      sellingPrice: 27,
      expiryDate: offsetDate(-1), // yesterday
      avgDailySales: 12,
      reorderLevel: 10,
      leadTimeDays: 1,
    },

    /* ─── 2. EXPIRING SOON (3 items) ─── */
    {
      id: uuidv4(),
      name: 'Britannia 100% Whole Wheat Bread 400g',
      category: 'Bakery',
      quantity: 14,
      unit: 'packs',
      costPrice: 40,
      sellingPrice: 50,
      expiryDate: offsetDate(2), // 2 days left
      avgDailySales: 5,
      reorderLevel: 8,
      leadTimeDays: 2,
    },
    {
      id: uuidv4(),
      name: 'Mother Dairy Classic Dahi 400g',
      category: 'Dairy',
      quantity: 18,
      unit: 'cups',
      costPrice: 32,
      sellingPrice: 40,
      expiryDate: offsetDate(1), // 1 day left
      avgDailySales: 6,
      reorderLevel: 6,
      leadTimeDays: 1,
    },
    {
      id: uuidv4(),
      name: 'Amul Pasteurised Butter 100g',
      category: 'Dairy',
      quantity: 20,
      unit: 'packs',
      costPrice: 50,
      sellingPrice: 58,
      expiryDate: offsetDate(4), // 4 days left
      avgDailySales: 3,
      reorderLevel: 8,
      leadTimeDays: 3,
    },

    /* ─── 3. DEAD STOCK (3 items) ─── */
    {
      id: uuidv4(),
      name: 'Baby Saffron Premium Kashmiri 1g',
      category: 'Condiments & Spices',
      quantity: 15,
      unit: 'boxes',
      costPrice: 320,
      sellingPrice: 420,
      expiryDate: offsetDate(360),
      avgDailySales: 0, // No sales velocity -> Infinite days cover > 60
      reorderLevel: 2,
      leadTimeDays: 14,
    },
    {
      id: uuidv4(),
      name: 'Borges Extra Light Olive Oil 500ml',
      category: 'Grains & Cereals',
      quantity: 12,
      unit: 'bottles',
      costPrice: 480,
      sellingPrice: 620,
      expiryDate: offsetDate(240),
      avgDailySales: 0.1, // 12 / 0.1 = 120 days cover (> 60 days)
      reorderLevel: 2,
      leadTimeDays: 7,
    },
    {
      id: uuidv4(),
      name: 'Diwali Special Mithai & Dry Fruits Gift Pack',
      category: 'Snacks',
      quantity: 10,
      unit: 'boxes',
      costPrice: 650,
      sellingPrice: 850,
      expiryDate: null,
      avgDailySales: 0, // 0 sales velocity
      reorderLevel: 2,
      leadTimeDays: 10,
    },

    /* ─── 4. STOCKOUT RISK (3 items) ─── */
    {
      id: uuidv4(),
      name: 'Tata Salt Vacuum Evaporated 1kg',
      category: 'Condiments & Spices',
      quantity: 4,
      unit: 'packs',
      costPrice: 22,
      sellingPrice: 28,
      expiryDate: offsetDate(300),
      avgDailySales: 8, // qty 4 <= reorderLevel 15; days cover 4/8 = 0.5 < leadTime 3
      reorderLevel: 15,
      leadTimeDays: 3,
    },
    {
      id: uuidv4(),
      name: 'India Gate Feast Rozzana Basmati Rice 5kg',
      category: 'Grains & Cereals',
      quantity: 2,
      unit: 'bags',
      costPrice: 360,
      sellingPrice: 440,
      expiryDate: offsetDate(280),
      avgDailySales: 2, // qty 2 <= reorderLevel 6
      reorderLevel: 6,
      leadTimeDays: 4,
    },
    {
      id: uuidv4(),
      name: 'Madhur Pure & Hygienic Sugar 1kg',
      category: 'Grains & Cereals',
      quantity: 5,
      unit: 'packs',
      costPrice: 44,
      sellingPrice: 52,
      expiryDate: offsetDate(320),
      avgDailySales: 10, // days cover 5/10 = 0.5 < leadTime 3
      reorderLevel: 20,
      leadTimeDays: 3,
    },

    /* ─── 5. HEALTHY (7 items) ─── */
    {
      id: uuidv4(),
      name: 'Fortune Sunlite Refined Sunflower Oil 1L',
      category: 'Grains & Cereals',
      quantity: 35,
      unit: 'pouches',
      costPrice: 130,
      sellingPrice: 155,
      expiryDate: offsetDate(180),
      avgDailySales: 3, // cover = 11 days (healthy)
      reorderLevel: 10,
      leadTimeDays: 3,
    },
    {
      id: uuidv4(),
      name: 'Maggi 2-Minute Masala Noodles 280g',
      category: 'Snacks',
      quantity: 50,
      unit: 'packs',
      costPrice: 45,
      sellingPrice: 55,
      expiryDate: offsetDate(150),
      avgDailySales: 5, // cover = 10 days
      reorderLevel: 15,
      leadTimeDays: 3,
    },
    {
      id: uuidv4(),
      name: 'Surf Excel Easy Wash Detergent Powder 1kg',
      category: 'Household',
      quantity: 25,
      unit: 'packs',
      costPrice: 125,
      sellingPrice: 145,
      expiryDate: null,
      avgDailySales: 2, // cover = 12 days
      reorderLevel: 8,
      leadTimeDays: 4,
    },
    {
      id: uuidv4(),
      name: 'Parle-G Gold Glucose Biscuits 1kg',
      category: 'Snacks',
      quantity: 40,
      unit: 'packs',
      costPrice: 100,
      sellingPrice: 120,
      expiryDate: offsetDate(120),
      avgDailySales: 4,
      reorderLevel: 12,
      leadTimeDays: 3,
    },
    {
      id: uuidv4(),
      name: 'Colgate MaxFresh Blue Gel Toothpaste 150g',
      category: 'Personal Care',
      quantity: 30,
      unit: 'tubes',
      costPrice: 95,
      sellingPrice: 120,
      expiryDate: offsetDate(240),
      avgDailySales: 2,
      reorderLevel: 8,
      leadTimeDays: 5,
    },
    {
      id: uuidv4(),
      name: 'Lifebuoy Total Germ Protection Soap 125g',
      category: 'Personal Care',
      quantity: 45,
      unit: 'bars',
      costPrice: 30,
      sellingPrice: 38,
      expiryDate: offsetDate(365),
      avgDailySales: 3,
      reorderLevel: 10,
      leadTimeDays: 4,
    },
    {
      id: uuidv4(),
      name: 'Tata Sampann Unpolished Toor Dal 1kg',
      category: 'Grains & Cereals',
      quantity: 28,
      unit: 'packs',
      costPrice: 145,
      sellingPrice: 175,
      expiryDate: offsetDate(210),
      avgDailySales: 2,
      reorderLevel: 8,
      leadTimeDays: 4,
    },
  ];
}
