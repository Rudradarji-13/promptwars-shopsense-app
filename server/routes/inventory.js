/**
 * @fileoverview Inventory routes for ShopSense API.
 *
 * Provides:
 *  - GET    /api/inventory           -> Triaged items and financial summary
 *  - POST   /api/inventory           -> Create a single item (with validation & sanitization)
 *  - PUT    /api/inventory/:id       -> Update an item by ID
 *  - DELETE /api/inventory/:id       -> Delete an item by ID
 *  - POST   /api/inventory/csv       -> Bulk upload via CSV with per-row validation
 *  - GET    /api/inventory/csv/sample -> Downloadable sample CSV
 *  - POST   /api/inventory/demo      -> Load 18 seed demo items
 *  - DELETE /api/inventory           -> Clear all items
 */

import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { loadInventory, saveInventory } from '../services/storageService.js';
import { triageInventory, getTriageSummary } from '../services/triageService.js';
import { validateItem } from '../utils/validators.js';
import { sanitizeString } from '../utils/sanitizer.js';
import { parseCSV, generateSampleCSV } from '../utils/csvParser.js';
import { getDemoData } from '../data/demoData.js';
import { CONFIG } from '../config.js';

const router = Router();

/**
 * GET /api/inventory
 * Return all items with triage status and aggregate summary metrics.
 */
router.get('/', async (_req, res, next) => {
  try {
    const rawItems = await loadInventory();
    const triagedItems = triageInventory(rawItems, CONFIG.EXPIRY_WARNING_DAYS);

    // Ensure compatibility with both item.triage.status and item.triageStatus
    const items = triagedItems.map((item) => ({
      ...item,
      triageStatus: item.triage.status,
      daysToExpiry: item.triage.daysToExpiry,
      daysCover: item.triage.daysCover,
    }));

    const rawSummary = getTriageSummary(triagedItems);
    const summary = {
      total: rawSummary.total,
      expired: rawSummary.counts.EXPIRED || 0,
      expiringSoon: rawSummary.counts.EXPIRING_SOON || 0,
      deadStock: rawSummary.counts.DEAD_STOCK || 0,
      stockoutRisk: rawSummary.counts.STOCKOUT_RISK || 0,
      healthy: rawSummary.counts.HEALTHY || 0,
      moneyAtRisk: rawSummary.moneyAtRisk,
      counts: rawSummary.counts,
    };

    res.json({ items, summary });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/inventory
 * Add a new item with strict input validation & sanitization.
 */
router.post('/', async (req, res, next) => {
  try {
    const validation = validateItem(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.flatten().fieldErrors,
      });
    }

    const data = validation.data;
    const newItem = {
      id: uuidv4(),
      name: sanitizeString(data.name, CONFIG.MAX_ITEM_NAME_LENGTH),
      category: sanitizeString(data.category, CONFIG.MAX_CATEGORY_LENGTH),
      quantity: Number(data.quantity),
      unit: sanitizeString(data.unit, 20),
      costPrice: Number(data.costPrice),
      sellingPrice: Number(data.sellingPrice),
      expiryDate: data.expiryDate ? sanitizeString(data.expiryDate, 10) : null,
      avgDailySales: Number(data.avgDailySales || 0),
      reorderLevel: Number(data.reorderLevel || 0),
      leadTimeDays: Number(data.leadTimeDays || CONFIG.DEFAULT_LEAD_TIME_DAYS),
      createdAt: new Date().toISOString(),
    };

    const currentItems = await loadInventory();
    currentItems.push(newItem);
    await saveInventory(currentItems);

    res.status(201).json(newItem);
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/inventory/:id
 * Update an existing item by ID.
 */
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const validation = validateItem(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.flatten().fieldErrors,
      });
    }

    const currentItems = await loadInventory();
    const index = currentItems.findIndex((item) => item.id === id);
    if (index === -1) {
      return res.status(404).json({ error: `Item with id ${id} not found` });
    }

    const data = validation.data;
    const updatedItem = {
      ...currentItems[index],
      name: sanitizeString(data.name, CONFIG.MAX_ITEM_NAME_LENGTH),
      category: sanitizeString(data.category, CONFIG.MAX_CATEGORY_LENGTH),
      quantity: Number(data.quantity),
      unit: sanitizeString(data.unit, 20),
      costPrice: Number(data.costPrice),
      sellingPrice: Number(data.sellingPrice),
      expiryDate: data.expiryDate ? sanitizeString(data.expiryDate, 10) : null,
      avgDailySales: Number(data.avgDailySales || 0),
      reorderLevel: Number(data.reorderLevel || 0),
      leadTimeDays: Number(data.leadTimeDays || CONFIG.DEFAULT_LEAD_TIME_DAYS),
      updatedAt: new Date().toISOString(),
    };

    currentItems[index] = updatedItem;
    await saveInventory(currentItems);

    res.json(updatedItem);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/inventory/:id
 * Remove a single item by ID.
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const currentItems = await loadInventory();
    const index = currentItems.findIndex((item) => item.id === id);
    if (index === -1) {
      return res.status(404).json({ error: `Item with id ${id} not found` });
    }

    currentItems.splice(index, 1);
    await saveInventory(currentItems);

    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/inventory/csv
 * Bulk import items from CSV string with rich error reporting.
 */
router.post('/csv', async (req, res, next) => {
  try {
    const filename = req.body?.filename || req.query?.filename;
    if (filename) {
      const ext = filename.split('.').pop()?.toLowerCase();
      if (ext !== 'csv') {
        const errorMsg = `This is a .${ext} file. Please upload a .csv file.`;
        return res.status(400).json({
          error: errorMsg,
          added: 0,
          errors: [{
            row: 0,
            field: 'file',
            value: filename,
            reason: errorMsg,
            message: errorMsg,
          }],
          items: [],
        });
      }
    }

    const csvContent = typeof req.body === 'string' ? req.body : req.body?.csv;

    if (csvContent === undefined || csvContent === null) {
      return res.status(400).json({ error: 'Missing CSV content in request body (expected { csv: "..." })' });
    }

    const byteLength = Buffer.byteLength(csvContent, 'utf-8');
    if (byteLength > CONFIG.MAX_CSV_FILE_SIZE) {
      const sizeMB = (byteLength / (1024 * 1024)).toFixed(1);
      const maxMB = (CONFIG.MAX_CSV_FILE_SIZE / (1024 * 1024)).toFixed(0);
      const errorMsg = `File is ${sizeMB} MB. Maximum allowed is ${maxMB} MB.`;
      return res.status(413).json({
        error: errorMsg,
        added: 0,
        errors: [{
          row: 0,
          field: 'file',
          value: `${sizeMB} MB`,
          reason: errorMsg,
          message: errorMsg,
        }],
        items: [],
      });
    }

    const { items: parsedItems, errors, totalRows = 0 } = parseCSV(csvContent);

    // Maximum row count limit check
    if (totalRows > CONFIG.MAX_CSV_ROWS) {
      const errorMsg = `File has ${totalRows} rows. Maximum allowed is ${CONFIG.MAX_CSV_ROWS} rows.`;
      return res.status(400).json({
        error: errorMsg,
        added: 0,
        errors: [{
          row: 0,
          field: 'rows',
          value: `${totalRows} rows`,
          reason: errorMsg,
          message: errorMsg,
        }],
        items: [],
      });
    }

    // Empty file check
    if (errors.length > 0 && errors[0].reason === 'The file is empty.') {
      return res.status(400).json({
        error: 'The file is empty.',
        added: 0,
        errors,
        items: [],
      });
    }

    // Header-only check
    if (errors.length > 0 && errors[0].reason === 'The file has column headers but no data rows.') {
      return res.status(400).json({
        error: 'The file has column headers but no data rows.',
        added: 0,
        errors,
        items: [],
      });
    }

    // Missing columns check
    if (errors.length > 0 && errors[0].field === 'headers') {
      return res.status(400).json({
        error: errors[0].message,
        added: 0,
        errors,
        items: [],
      });
    }

    // Total failure (all rows had errors)
    if (parsedItems.length === 0 && errors.length > 0) {
      const countSkipped = totalRows || errors.length;
      return res.status(400).json({
        error: `0 of ${countSkipped} rows imported`,
        message: `0 of ${countSkipped} rows imported`,
        added: 0,
        errors,
        items: [],
        totalRows,
      });
    }

    const itemsToAdd = parsedItems.map((item) => ({
      ...item,
      id: uuidv4(),
      leadTimeDays: item.leadTimeDays || CONFIG.DEFAULT_LEAD_TIME_DAYS,
      createdAt: new Date().toISOString(),
    }));

    if (itemsToAdd.length > 0) {
      const currentItems = await loadInventory();
      currentItems.push(...itemsToAdd);
      await saveInventory(currentItems);
    }

    const skippedRows = totalRows - itemsToAdd.length;
    let message = `Successfully imported ${itemsToAdd.length} items`;
    if (skippedRows > 0) {
      message = `${itemsToAdd.length} of ${totalRows} rows imported. ${skippedRows} rows skipped.`;
    }

    res.json({
      message,
      added: itemsToAdd.length,
      errors,
      items: itemsToAdd,
      totalRows,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/inventory/csv/sample
 * Downloadable sample CSV for bulk import guidance.
 */
router.get('/csv/sample', (_req, res) => {
  const sample = generateSampleCSV();
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="shopsense-sample.csv"');
  res.send(sample);
});

/**
 * POST /api/inventory/demo
 * Seed the inventory with realistic shop items across all categories.
 */
router.post('/demo', async (_req, res, next) => {
  try {
    const demoItems = getDemoData();
    await saveInventory(demoItems);
    res.json({
      message: 'Demo data loaded successfully',
      count: demoItems.length,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/inventory
 * Clear entire inventory.
 */
router.delete('/', async (_req, res, next) => {
  try {
    await saveInventory([]);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
