import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

const keyGen = (req) => req.ip;

const base = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => config.env === 'test',
  handler: (_req, res) => {
    res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } });
  },
};

export const apiLimiter = rateLimit({ ...base, windowMs: 15 * 60_000, max: 600, keyGenerator: keyGen });
export const authLimiter = rateLimit({ ...base, windowMs: 15 * 60_000, max: 25, keyGenerator: keyGen });
export const loginLimiter = rateLimit({ ...base, windowMs: 15 * 60_000, max: 12, keyGenerator: keyGen });
export const contactLimiter = rateLimit({ ...base, windowMs: 60 * 60_000, max: 6, keyGenerator: keyGen });
export const paymentLimiter = rateLimit({ ...base, windowMs: 10 * 60_000, max: 30, keyGenerator: keyGen });
