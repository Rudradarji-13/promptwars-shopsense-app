/**
 * @fileoverview Promotional copy generation routes.
 *
 * Exposes:
 *  - POST /api/promo/generate
 *    Accepts: { itemIds: string[], language?: 'en' | 'hi' | 'hinglish' }
 *    Returns: { promos: Array<Promo>, batchPromo: { whatsapp: string, shelf: string, source: string } }
 */

import { Router } from 'express';
import { validatePromoRequest } from '../utils/validators.js';
import { loadInventory } from '../services/storageService.js';
import { triageItem } from '../services/triageService.js';
import { generatePromos } from '../services/promoService.js';
import { CONFIG } from '../config.js';

const router = Router();

/**
 * POST /api/promo/generate
 * Generate WhatsApp & shelf promotional messages for at-risk items.
 * Supports stateless invocation where client passes `items: [...]`.
 */
router.post('/generate', async (req, res, next) => {
  try {
    const validation = validatePromoRequest(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.flatten().fieldErrors,
      });
    }

    const { items: inputItems, itemIds, language = 'en', regenerate = false } = validation.data;
    let targetItems = [];

    if (inputItems && inputItems.length > 0) {
      // 1. Stateless generation: use items passed in payload directly
      targetItems = inputItems;
    } else if (itemIds && itemIds.length > 0) {
      // 2. Fallback for backwards compatibility with ID lookup
      const inventory = await loadInventory();
      targetItems = inventory.filter((item) => itemIds.includes(item.id));
    }

    if (targetItems.length === 0) {
      return res.status(400).json({
        error: 'At least one item is required for promo generation',
      });
    }

    // Attach deterministic triage data to each item before generating copy
    const triagedItems = targetItems.map((item) => {
      const triage = triageItem(item, CONFIG.EXPIRY_WARNING_DAYS);
      return {
        ...item,
        triage,
        triageStatus: triage.status,
        daysToExpiry: triage.daysToExpiry,
        daysCover: triage.daysCover,
      };
    });

    const promos = await generatePromos(triagedItems, language, { bypassCache: regenerate });

    res.json({
      promos,
      batchPromo: promos.batchPromo || null,
      source: promos[0]?.source || 'template',
      notice: promos[0]?.notice || null,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
