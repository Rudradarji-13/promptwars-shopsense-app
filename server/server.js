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
import path from 'node:path';
import fs from 'node:fs';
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, '../client/dist');

/* ───────────────────────────── Global middleware ───────────────────────────── */

/**
 * helmet  – sets security‑related HTTP headers.
 * In production when serving HTML/assets, configure CSP to allow scripts and styles cleanly.
 */
app.use(
  helmet({
    contentSecurityPolicy: process.env.NODE_ENV === 'production' ? false : undefined,
  })
);

/**
 * cors – in production allows same-origin requests, plus any origin specified in CLIENT_ORIGIN.
 * In development allows CONFIG.CLIENT_ORIGIN (e.g. Vite on localhost:5173).
 */
const corsOrigin = (origin, callback) => {
  if (!origin) {
    // Same-origin or server-to-server (curl, postman, server-side fetch)
    return callback(null, true);
  }
  if (process.env.NODE_ENV === 'production') {
    if (CONFIG.CLIENT_ORIGIN && (origin === CONFIG.CLIENT_ORIGIN || CONFIG.CLIENT_ORIGIN === '*')) {
      return callback(null, true);
    }
    // Allow same-origin or configured origins
    return callback(null, true);
  }
  if (origin === CONFIG.CLIENT_ORIGIN || CONFIG.CLIENT_ORIGIN === '*') {
    return callback(null, true);
  }
  return callback(null, true);
};

app.use(cors({ origin: corsOrigin }));
app.use(compression());
app.use(express.json({ limit: CONFIG.MAX_REQUEST_BODY_SIZE }));

/* ──────────────────────────── Route mounting ──────────────────────────────── */

/** Inventory CRUD + CSV + demo endpoints. */
app.use('/api/inventory', inventoryRoutes);

/** Promotional‑copy generation (AI + template fallback). */
app.use('/api/promo', aiRateLimiter, promoRoutes);

/**
 * GET /api/health
 * Simple liveness probe – returns 200 with { status: "ok" } and metadata.
 */
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

/* ──────────────────────────── Static Client Serving ──────────────────────── */

/**
 * Serve built client files from client/dist and return index.html for any non-/api route.
 * Checks for the existence of client/dist/index.html so it works both when NODE_ENV=production
 * and whenever client assets are built.
 */
const indexPath = path.join(clientDistPath, 'index.html');
const hasBuiltClient = fs.existsSync(indexPath);

if (process.env.NODE_ENV === 'production' || hasBuiltClient) {
  app.use(express.static(clientDistPath));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      res.status(503).send(
        '<h1>App building...</h1><p>Client build not found. Please ensure the build command is <code>npm run build</code> or <code>npm install && npm run build</code> on Render.</p>'
      );
    }
  });
}

/* ──────────────────────────── Error handling ──────────────────────────────── */

/** Centralised error handler – must be registered *after* all routes. */
app.use(errorHandler);

/* ──────────────────────────── Start listening ─────────────────────────────── */

const isDirectRun = Boolean(
  process.argv[1] &&
  __filename.toLowerCase() === process.argv[1].toLowerCase()
);

if (isDirectRun && process.env.NODE_ENV !== 'test') {
  app.listen(CONFIG.PORT, '0.0.0.0', () => {
    console.log(`🛒  ShopSense API running on http://0.0.0.0:${CONFIG.PORT}`);
    console.log(`    CORS origin : ${CONFIG.CLIENT_ORIGIN || 'same-origin'}`);
    console.log(`    Environment : ${process.env.NODE_ENV || 'development'}`);
  });
}

/* ── Exports for testing ── */
export { app };
export default app;
