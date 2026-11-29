/**
 * @fileoverview Zod schemas for server-side input validation.
 *
 * Every inbound payload is validated here before touching business logic.
 */

import { z } from 'zod';
import { CONFIG } from '../config.js';

/* ───────────────────────── Inventory item schema ───────────────────────── */

export const itemSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(CONFIG.MAX_ITEM_NAME_LENGTH, `Name must be under ${CONFIG.MAX_ITEM_NAME_LENGTH} characters`),
  category: z
    .string()
    .min(1, 'Category is required')
    .max(CONFIG.MAX_CATEGORY_LENGTH, `Category must be under ${CONFIG.MAX_CATEGORY_LENGTH} characters`),
  quantity: z
    .number({ invalid_type_error: 'Quantity must be a number' })
    .min(0, 'Quantity cannot be negative')
    .max(1_000_000, 'Quantity is unreasonably large'),
  unit: z
    .string()
    .min(1, 'Unit is required')
    .max(20, 'Unit must be under 20 characters'),
  costPrice: z
    .number({ invalid_type_error: 'Cost price must be a number' })
    .min(0, 'Cost price cannot be negative')
    .max(10_000_000, 'Cost price is unreasonably large'),
  sellingPrice: z
    .number({ invalid_type_error: 'Selling price must be a number' })
    .min(0, 'Selling price cannot be negative')
    .max(10_000_000, 'Selling price is unreasonably large'),
  expiryDate: z.string().nullable().optional().default(null),
  avgDailySales: z
    .number()
    .min(0, 'Average daily sales cannot be negative')
    .max(100_000, 'Average daily sales is unreasonably large')
    .default(0),
  reorderLevel: z
    .number()
    .min(0, 'Reorder level cannot be negative')
    .max(1_000_000, 'Reorder level is unreasonably large')
    .default(0),
  leadTimeDays: z
    .number()
    .min(0, 'Lead time cannot be negative')
    .max(365, 'Lead time is unreasonably large')
    .optional()
    .default(CONFIG.DEFAULT_LEAD_TIME_DAYS),
});

/* ─────────────────────── Promo request schema ──────────────────────────── */

export const promoItemSchema = z.object({
  id: z.string().optional(),
  name: z
    .string({ required_error: 'Name is required' })
    .min(1, 'Name is required')
    .max(CONFIG.MAX_ITEM_NAME_LENGTH, `Name must be under ${CONFIG.MAX_ITEM_NAME_LENGTH} characters`),
  category: z.string().optional().default('General'),
  quantity: z
    .number({ invalid_type_error: 'Quantity must be a number' })
    .min(0, 'Quantity cannot be negative')
    .optional()
    .default(0),
  unit: z.string().optional().default('pcs'),
  costPrice: z.number().min(0).optional(),
  sellingPrice: z
    .number({ required_error: 'Selling price is required', invalid_type_error: 'Selling price must be a number' })
    .min(0, 'Selling price cannot be negative'),
  expiryDate: z.string().nullable().optional().default(null),
  avgDailySales: z.number().min(0).optional().default(0),
  reorderLevel: z.number().min(0).optional().default(0),
  leadTimeDays: z.number().min(0).optional().default(CONFIG.DEFAULT_LEAD_TIME_DAYS),
  triageStatus: z.string().optional(),
  daysToExpiry: z.number().nullable().optional(),
});

export const promoRequestSchema = z
  .object({
    items: z
      .array(promoItemSchema)
      .max(CONFIG.MAX_ITEMS_PER_AI_BATCH, `Maximum ${CONFIG.MAX_ITEMS_PER_AI_BATCH} items per batch`)
      .optional(),
    itemIds: z
      .array(z.string().uuid('Each item ID must be a valid UUID'))
      .max(CONFIG.MAX_ITEMS_PER_AI_BATCH, `Maximum ${CONFIG.MAX_ITEMS_PER_AI_BATCH} items per batch`)
      .optional(),
    language: z.enum(['en', 'hi', 'hinglish']).default('en'),
    regenerate: z.boolean().optional().default(false),
  })
  .refine(
    (data) => (data.items && data.items.length > 0) || (data.itemIds && data.itemIds.length > 0),
    {
      message: 'At least one item is required',
      path: ['items'],
    }
  );

/* ────────────────────────── Helper functions ────────────────────────────── */

/** Validate an inventory item payload. */
export function validateItem(data) {
  return itemSchema.safeParse(data);
}

/** Validate a promo-generation request. */
export function validatePromoRequest(data) {
  return promoRequestSchema.safeParse(data);
}
