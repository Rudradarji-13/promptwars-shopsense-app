/**
 * @fileoverview Centralised Express error-handling middleware.
 */

/**
 * Error handler – must be registered AFTER all routes.
 * Express recognises this as an error handler because it has four parameters.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  console.error('[ShopSense Error]', err.message || err);

  // body-parser "entity too large" error
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body too large' });
  }

  // Zod / validation errors forwarded with a status property
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
}
