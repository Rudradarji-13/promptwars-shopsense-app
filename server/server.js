/**
 * @fileoverview Express application entry‑point for the ShopSense API.
 *
 * Responsibilities:
 *  1. Load environment variables (dotenv).
 *  2. Apply global middleware (helmet, cors, compression, JSON parser).
 *  3. Mount route modules under /api.
 *  4. Attach the centralised error handler.
 *  5. Start listening.
 *
 * The `app` instance is exported (both named and default) so that test
 * suites can import it without starting the HTTP listener.
 */

/* ── Load .env as early as possible ── */
import 'dotenv/config';

import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';

import { CONFIG } from './config.js';
import inventoryRoutes from './routes/inventory.js';
import promoRoutes from './routes/promo.js';
import { aiRateLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';

/* ── Create the Express application ── */
const app = express();

/* ───────────────────────────── Global middleware ───────────────────────────── */

/**
 * helmet  – sets security‑related HTTP headers.
 * cors    – restricts cross‑origin requests to the configured client.
 * compression – gzip / deflate responses for smaller payloads.
 * express.json – parses incoming JSON bodies up to the configured limit.
 */
app.use(helmet());
app.use(cors({ origin: CONFIG.CLIENT_ORIGIN }));
app.use(compression());
app.use(express.json({ limit: CONFIG.MAX_REQUEST_BODY_SIZE }));

/* ──────────────────────────── Route mounting ──────────────────────────────── */

/** Inventory CRUD + CSV + demo endpoints. */
app.use('/api/inventory', inventoryRoutes);

/** Promotional‑copy generation (AI + template fallback). */
app.use('/api/promo', aiRateLimiter, promoRoutes);

/**
 * GET /api/health
 * Simple liveness probe – returns 200 with a JSON payload.
 */
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

/* ──────────────────────────── Error handling ──────────────────────────────── */

/** Centralised error handler – must be registered *after* all routes. */
app.use(errorHandler);

/* ──────────────────────────── Start listening ─────────────────────────────── */

const isDirectRun = Boolean(
  process.argv[1] &&
  fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()
);

if (isDirectRun && process.env.NODE_ENV !== 'test') {
  app.listen(CONFIG.PORT, () => {
    console.log(`🛒  ShopSense API running on http://localhost:${CONFIG.PORT}`);
    console.log(`    CORS origin : ${CONFIG.CLIENT_ORIGIN}`);
    console.log(`    Environment : ${process.env.NODE_ENV || 'development'}`);
  });
}

/* ── Exports for testing ── */
export { app };
export default app;
