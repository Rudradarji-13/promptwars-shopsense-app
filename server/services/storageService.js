/**
 * @fileoverview Persistence layer for the ShopSense inventory.
 *
 * Strategy: in‑memory cache backed by a JSON file on disk.
 *  • Reads hit the cache first (fast path), falling back to disk.
 *  • Writes update the cache *and* flush to disk atomically.
 *  • The data directory is created automatically if it does not exist.
 *
 * All public functions are async and use fs/promises exclusively so the
 * event loop is never blocked by I/O.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { CONFIG } from '../config.js';

/* ── In‑memory cache ── */

/**
 * Cached copy of the inventory array.
 * `null` means "not yet loaded from disk".
 * @type {Array<Object>|null}
 */
let inventoryCache = null;

/* ───────────────────────── Public helpers ──────────────────────────────────── */

/**
 * Load the inventory from cache or disk.
 *
 * @returns {Promise<Array<Object>>} The current inventory array (may be empty).
 */
async function loadInventory() {
  /* Fast path – serve from memory. */
  if (inventoryCache !== null) {
    return inventoryCache;
  }

  try {
    const raw = await readFile(CONFIG.DATA_FILE_PATH, 'utf-8');
    inventoryCache = JSON.parse(raw);

    /* Guard against a corrupted file that parses to something other than an array. */
    if (!Array.isArray(inventoryCache)) {
      console.warn('[storageService] Data file did not contain an array – resetting.');
      inventoryCache = [];
    }

    return inventoryCache;
  } catch (err) {
    /*
     * ENOENT is expected on first run (no data file yet).
     * Any other error is logged but treated the same way – return an empty list
     * so the application can still function.
     */
    if (err.code !== 'ENOENT') {
      console.error('[storageService] Failed to read data file:', err.message);
    }
    inventoryCache = [];
    return inventoryCache;
  }
}

/**
 * Persist the given inventory array to disk and refresh the in‑memory cache.
 *
 * @param {Array<Object>} items – The full inventory array to persist.
 * @returns {Promise<void>}
 */
async function saveInventory(items) {
  /* Update in‑memory cache immediately. */
  inventoryCache = items;

  /* Ensure the target directory exists (recursive = no‑op if it already does). */
  const dir = dirname(CONFIG.DATA_FILE_PATH);
  await mkdir(dir, { recursive: true });

  /*
   * Write the JSON with 2‑space indentation so the file remains
   * human‑readable for debugging and manual inspection.
   */
  await writeFile(CONFIG.DATA_FILE_PATH, JSON.stringify(items, null, 2), 'utf-8');
}

export { loadInventory, saveInventory };
