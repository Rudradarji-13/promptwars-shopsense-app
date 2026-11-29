/**
 * @fileoverview Rate-limiting middleware for AI endpoints.
 */

import rateLimit from 'express-rate-limit';
import { CONFIG } from '../config.js';

/**
 * Limits the number of AI promo-generation requests per time window
 * to protect the Gemini API quota and prevent abuse.
 */
export const aiRateLimiter = rateLimit({
  windowMs: CONFIG.AI_RATE_LIMIT_WINDOW_MS,
  max: CONFIG.AI_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many AI requests — please try again in a minute.' },
});
