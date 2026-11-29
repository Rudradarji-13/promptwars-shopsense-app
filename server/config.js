/**
 * @fileoverview Central configuration for the ShopSense server.
 *
 * All tuneable constants live here so that every module imports a single
 * source of truth.  Environment variables (via .env / process.env) take
 * precedence; sensible defaults are provided for local development.
 */

/** @type {Readonly<Record<string, unknown>>} */
const CONFIG = Object.freeze({
  /* ───── Networking ───── */

  /** HTTP port the Express server listens on. */
  PORT: parseInt(process.env.PORT, 10) || 3001,

  /** Allowed CORS origin (the Vite dev server by default in dev, or empty/configured in prod). */
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173'),

  /* ───── Business rules ───── */

  /**
   * Items expiring within this many days are flagged EXPIRING_SOON.
   * Parsed as an integer from the environment, defaulting to 7.
   */
  EXPIRY_WARNING_DAYS: parseInt(process.env.EXPIRY_WARNING_DAYS, 10) || 7,

  /** Items with daysCover greater than this are considered dead stock. */
  DEAD_STOCK_DAYS_THRESHOLD: 60,

  /** Default lead‑time (in days) used when an item has none specified. */
  DEFAULT_LEAD_TIME_DAYS: 7,

  /**
   * Default wholesale cost ratio when cost price is omitted (e.g. 0.75 means
   * cost is assumed to be 75% of selling price, preserving a 25% gross margin).
   */
  DEFAULT_COST_RATIO: 0.75,

  /* ───── Upload / payload limits ───── */

  /** Maximum CSV upload size in bytes (1 MiB). */
  MAX_CSV_FILE_SIZE: 1 * 1024 * 1024,

  /** Maximum allowed data rows per CSV upload. */
  MAX_CSV_ROWS: 5000,

  /** Maximum JSON request body size (Express body‑parser notation). */
  MAX_REQUEST_BODY_SIZE: '2mb',

  /* ───── AI / promo generation ───── */

  /** Rate‑limit window for the promo endpoint (ms). */
  AI_RATE_LIMIT_WINDOW_MS: 60_000,

  /** Maximum number of promo requests allowed per window. */
  AI_RATE_LIMIT_MAX: 20,

  /** Google Generative AI model identifier. */
  GEMINI_MODEL: 'gemini-1.5-flash',

  /** Maximum items that can be sent to the AI in a single batch. */
  MAX_ITEMS_PER_AI_BATCH: 10,

  /* ───── Persistence ───── */

  /** Path (relative to project root) for the JSON data store. */
  DATA_FILE_PATH: './data/inventory.json',

  /* ───── Input validation caps ───── */

  /** Maximum allowed length for an item name. */
  MAX_ITEM_NAME_LENGTH: 100,

  /** Maximum allowed length for a category string. */
  MAX_CATEGORY_LENGTH: 50,
});

export { CONFIG };
export default CONFIG;
