/**
 * @fileoverview Robust CSV parsing with validation, sanitization, BOM/CRLF handling,
 * header aliases, and rich per-row error reporting.
 */

import { sanitizeString } from './sanitizer.js';
import { CONFIG } from '../config.js';

/**
 * Canonical header aliases map.
 * All comparisons are case-insensitive with spaces and underscores stripped.
 */
const HEADER_ALIASES = Object.freeze({
  name: ['name', 'item', 'itemname', 'product'],
  qty: ['qty', 'quantity', 'stock'],
  price: ['price', 'sellingprice', 'mrp'],
  expiry: ['expirydate', 'expiry', 'expirationdate', 'expdate'],
  sales: ['avgdailysales', 'avgdaily_sales', 'dailysales', 'sales'],
  cost: ['costprice', 'cost', 'wholesale', 'cost_price'],
  category: ['category', 'cat', 'type'],
  unit: ['unit', 'uom'],
  reorder: ['reorderlevel', 'reorder', 'minstock', 'reorder_level'],
  leadtime: ['leadtimedays', 'leadtime'],
});

const REQUIRED_CANONICAL = ['name', 'qty', 'price'];

/**
 * Truncate a value to maxLen characters and HTML-escape it.
 *
 * @param {unknown} val
 * @param {number} [maxLen=40]
 * @returns {string}
 */
export function escapeAndTruncate(val, maxLen = 40) {
  if (val === undefined || val === null) return '';
  let str = String(val);
  if (str.length > maxLen) {
    str = str.slice(0, maxLen - 3) + '...';
  }
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validate a date string in YYYY-MM-DD calendar format.
 *
 * @param {string} dateStr
 * @returns {boolean}
 */
export function isValidDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const day = parseInt(dayStr, 10);
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

/**
 * Parse a single CSV line respecting quoted fields and escaped quotes ("").
 *
 * @param {string} line
 * @returns {string[]}
 */
export function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++; // skip next quote
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

/**
 * Normalize a header string by trimming, lowercasing, and stripping whitespace and underscores.
 *
 * @param {string} header
 * @returns {string}
 */
function normalizeHeader(header) {
  return header.trim().toLowerCase().replace(/[\s_]+/g, '');
}

/**
 * Match a raw header against canonical aliases.
 *
 * @param {string} raw
 * @returns {string|null} canonical key or null
 */
function matchHeaderAlias(raw) {
  const norm = normalizeHeader(raw);
  for (const [canonical, aliases] of Object.entries(HEADER_ALIASES)) {
    if (aliases.some((alias) => normalizeHeader(alias) === norm)) {
      return canonical;
    }
  }
  return null;
}

/**
 * Parse a CSV string into validated inventory items.
 *
 * @param {string} csvString - Raw CSV text (supports \\r\\n, \\r, \\n, and UTF-8 BOM).
 * @returns {{
 *   items: object[],
 *   errors: { row: number, field: string, value: string, reason: string, message: string }[],
 *   summary?: string,
 *   totalRows?: number,
 *   importedCount?: number
 * }}
 */
export function parseCSV(csvString) {
  if (typeof csvString !== 'string') {
    return {
      items: [],
      errors: [{
        row: 0,
        field: 'file',
        value: '',
        reason: 'The file is empty.',
        message: 'The file is empty.',
      }],
      totalRows: 0,
      importedCount: 0,
    };
  }

  // 1. Strip UTF-8 BOM if present
  let cleanCsv = csvString;
  if (cleanCsv.charCodeAt(0) === 0xfeff) {
    cleanCsv = cleanCsv.slice(1);
  }

  // 2. Handle \\r\\n, \\r, and \\n line endings and skip blank lines
  const lines = cleanCsv
    .split(/\r\n|\r|\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  // Check empty file
  if (lines.length === 0) {
    return {
      items: [],
      errors: [{
        row: 0,
        field: 'file',
        value: '',
        reason: 'The file is empty.',
        message: 'The file is empty.',
      }],
      totalRows: 0,
      importedCount: 0,
    };
  }

  // Check header-only
  if (lines.length === 1) {
    return {
      items: [],
      errors: [{
        row: 1,
        field: 'file',
        value: '',
        reason: 'The file has column headers but no data rows.',
        message: 'The file has column headers but no data rows.',
      }],
      totalRows: 0,
      importedCount: 0,
    };
  }

  // 3. Parse headers and match aliases
  const rawHeaders = parseCSVLine(lines[0]).map((h) => h.trim());
  const headerMap = {}; // canonical -> column index

  rawHeaders.forEach((raw, idx) => {
    const matched = matchHeaderAlias(raw);
    if (matched && headerMap[matched] === undefined) {
      headerMap[matched] = idx;
    }
  });

  // Check missing required columns
  const missing = REQUIRED_CANONICAL.filter((req) => headerMap[req] === undefined);
  if (missing.length > 0) {
    const reason = `Missing required column(s): ${missing.join(', ')}. Found: ${rawHeaders.join(', ')}. Expected: name, qty, price, expiry date, avg daily sales.`;
    return {
      items: [],
      errors: [{
        row: 1,
        field: 'headers',
        value: rawHeaders.join(', '),
        reason,
        message: reason,
      }],
      totalRows: lines.length - 1,
      importedCount: 0,
    };
  }

  const cellRaw = (values, canonicalKey) => {
    const idx = headerMap[canonicalKey];
    if (idx === undefined || idx >= values.length) return '';
    return values[idx].trim();
  };

  const cell = (values, canonicalKey) => {
    return sanitizeString(cellRaw(values, canonicalKey));
  };

  // 4. Parse data rows
  const items = [];
  const errors = [];
  const totalRows = lines.length - 1;

  for (let i = 1; i < lines.length; i++) {
    const rowNum = i + 1; // 1-based display
    const values = parseCSVLine(lines[i]);
    const rowErrors = [];

    // Name
    const rawName = cellRaw(values, 'name');
    const name = cell(values, 'name');
    if (!name) {
      rowErrors.push({
        field: 'name',
        value: escapeAndTruncate(rawName),
        reason: 'name is required.',
        message: `Row ${rowNum}: name is required.`,
      });
    }

    // Price
    const rawPrice = cellRaw(values, 'price');
    const sellingPrice = parseFloat(rawPrice);
    if (!rawPrice || isNaN(sellingPrice)) {
      rowErrors.push({
        field: 'price',
        value: escapeAndTruncate(rawPrice),
        reason: `price '${escapeAndTruncate(rawPrice)}' is not a number.`,
        message: `Row ${rowNum} (Bad Price): price '${escapeAndTruncate(rawPrice)}' is not a number.`,
      });
    } else if (sellingPrice < 0) {
      rowErrors.push({
        field: 'price',
        value: escapeAndTruncate(rawPrice),
        reason: 'price cannot be negative.',
        message: `Row ${rowNum} (Bad Price): price cannot be negative.`,
      });
    } else if (sellingPrice > 10_000_000) {
      rowErrors.push({
        field: 'price',
        value: escapeAndTruncate(rawPrice),
        reason: `price ${escapeAndTruncate(rawPrice)} exceeds the maximum of 10000000.`,
        message: `Row ${rowNum}: price ${escapeAndTruncate(rawPrice)} exceeds the maximum of 10000000.`,
      });
    }

    // Quantity
    const rawQty = cellRaw(values, 'qty');
    const quantity = parseFloat(rawQty);
    if (!rawQty || isNaN(quantity)) {
      rowErrors.push({
        field: 'qty',
        value: escapeAndTruncate(rawQty),
        reason: `qty '${escapeAndTruncate(rawQty)}' is not a number.`,
        message: `Row ${rowNum}: qty '${escapeAndTruncate(rawQty)}' is not a number.`,
      });
    } else if (quantity < 0) {
      rowErrors.push({
        field: 'qty',
        value: escapeAndTruncate(rawQty),
        reason: 'qty cannot be negative.',
        message: `Row ${rowNum}: qty cannot be negative.`,
      });
    } else if (quantity > 1_000_000) {
      rowErrors.push({
        field: 'qty',
        value: escapeAndTruncate(rawQty),
        reason: `qty ${escapeAndTruncate(rawQty)} exceeds the maximum of 1000000.`,
        message: `Row ${rowNum}: qty ${escapeAndTruncate(rawQty)} exceeds the maximum of 1000000.`,
      });
    }

    // Expiry Date (optional, but if present must be YYYY-MM-DD)
    const rawExpiry = cellRaw(values, 'expiry');
    let expiryDate = null;
    if (rawExpiry) {
      if (!isValidDate(rawExpiry)) {
        rowErrors.push({
          field: 'expiry date',
          value: escapeAndTruncate(rawExpiry),
          reason: `expiry date '${escapeAndTruncate(rawExpiry)}' is not a valid date (use YYYY-MM-DD).`,
          message: `Row ${rowNum}: expiry date '${escapeAndTruncate(rawExpiry)}' is not a valid date (use YYYY-MM-DD).`,
        });
      } else {
        expiryDate = rawExpiry;
      }
    }

    // Avg Daily Sales (optional, defaults to 0)
    const rawSales = cellRaw(values, 'sales');
    let avgDailySales = 0;
    if (rawSales) {
      const parsedSales = parseFloat(rawSales);
      if (isNaN(parsedSales) || parsedSales < 0) {
        rowErrors.push({
          field: 'avg daily sales',
          value: escapeAndTruncate(rawSales),
          reason: 'avg daily sales must be a non-negative number.',
          message: `Row ${rowNum}: avg daily sales must be a non-negative number.`,
        });
      } else {
        avgDailySales = parsedSales;
      }
    }

    // Optional fields with sensible defaults
    const category = cell(values, 'category') || 'General';
    const unit = cell(values, 'unit') || 'pcs';

    // Cost price: if provided, use it; otherwise apply default cost ratio
    const rawCost = cellRaw(values, 'cost');
    let costPrice;
    if (rawCost) {
      const parsedCost = parseFloat(rawCost);
      if (isNaN(parsedCost) || parsedCost < 0) {
        rowErrors.push({
          field: 'cost',
          value: escapeAndTruncate(rawCost),
          reason: 'cost price must be a non-negative number.',
          message: `Row ${rowNum}: cost price must be a non-negative number.`,
        });
      } else {
        costPrice = parsedCost;
      }
    } else if (!isNaN(sellingPrice) && sellingPrice > 0) {
      // Documented assumption: wholesale cost is 75% of selling price
      costPrice = Math.round(sellingPrice * (CONFIG.DEFAULT_COST_RATIO ?? 0.75) * 100) / 100;
    } else {
      costPrice = 0;
    }

    // Reorder level (optional, defaults to 0)
    const rawReorder = cellRaw(values, 'reorder');
    let reorderLevel = 0;
    if (rawReorder) {
      const parsedReorder = parseFloat(rawReorder);
      if (isNaN(parsedReorder) || parsedReorder < 0) {
        rowErrors.push({
          field: 'reorder',
          value: escapeAndTruncate(rawReorder),
          reason: 'reorder level must be a non-negative number.',
          message: `Row ${rowNum}: reorder level must be a non-negative number.`,
        });
      } else {
        reorderLevel = parsedReorder;
      }
    }

    if (rowErrors.length > 0) {
      rowErrors.forEach((err) => {
        errors.push({
          row: rowNum,
          ...err,
        });
      });
    } else {
      items.push({
        name,
        category,
        quantity,
        unit,
        costPrice,
        sellingPrice,
        expiryDate,
        avgDailySales,
        reorderLevel,
      });
    }
  }

  return {
    items,
    errors,
    totalRows,
    importedCount: items.length,
  };
}

/**
 * Generate a downloadable sample CSV with standard columns.
 *
 * @returns {string}
 */
export function generateSampleCSV() {
  return [
    'name,qty,price,expiry date,avg daily sales',
    'Toor Dal 1kg,30,150,2027-06-15,3',
    'Amul Butter 100g,20,60,2027-01-10,2',
    'Parle-G Biscuits,50,10,,8',
  ].join('\n');
}
