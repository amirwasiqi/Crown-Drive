import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import path from 'node:path';
import { backendRoot, config, corsOptions } from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFound, errorHandler } from './middleware/error.js';
import { getPublicSettings } from './services/settings.js';
import { query } from './db/pool.js';
import { authRouter } from './modules/auth.js';
import { setupRouter } from './modules/setup.js';
import { vehiclesRouter } from './modules/vehicles.js';
import { branchesRouter } from './modules/branches.js';
import { productsRouter } from './modules/products.js';
import { cartRouter } from './modules/cart.js';
import { ordersRouter } from './modules/orders.js';
import { rentalsRouter } from './modules/rentals.js';
import { salesRouter } from './modules/sales.js';
import { contactRouter } from './modules/contact.js';
import { paymentsRouter, webhookRouter } from './modules/payments.js';
import { accountRouter, uploadsRouter } from './modules/account.js';
import { adminRouter } from './modules/admin.js';
import { adminCatalogRouter } from './modules/adminCatalog.js';
import logger from './utils/logger.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  }));
  app.use(cors(corsOptions));
  app.use(compression());
  // Avoid logging verification and reset links in query strings and referrers.
  morgan.token('request-path', (req) => req.originalUrl.split('?')[0]);
  app.use(morgan(':method :request-path :status :response-time ms', {
    skip: (req) => ['/api/health', '/api/auth/google/callback'].includes(req.path),
    stream: { write: (msg) => logger.info(msg.trim()) },
  }));
  app.use(cookieParser());

  // Stripe needs the raw body for signature verification.
  app.use('/api/webhooks', express.raw({ type: 'application/json' }), webhookRouter);

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: false }));

  app.use('/uploads/public', express.static(config.paths.publicUploads, {
    maxAge: '7d',
    fallthrough: true,
    index: false,
  }));

  app.get('/api/health', async (_req, res) => {
    const started = Date.now();
    try {
      await query('SELECT 1');
      res.json({ data: { status: 'ok', db: 'up', latency_ms: Date.now() - started, uptime: Math.round(process.uptime()) } });
    } catch {
      res.status(503).json({ data: { status: 'degraded', db: 'down' } });
    }
  });

  app.get('/api/settings/public', async (_req, res) => {
    res.json({ data: await getPublicSettings() });
  });

  app.get('/api/stats/public', async (_req, res) => {
    const [vehicles, branches, rentals, customers] = await Promise.all([
      query(`SELECT count(*)::int AS n FROM vehicles WHERE status <> 'archived'`),
      query(`SELECT count(*)::int AS n FROM branches WHERE status = 'active'`),
      query(`SELECT count(*)::int AS n FROM reservations WHERE status IN ('completed','active','confirmed')`),
      query(`SELECT count(*)::int AS n FROM users WHERE role_key = 'customer'`),
    ]);
    res.json({
      data: {
        vehicles: vehicles.rows[0].n,
        branches: branches.rows[0].n,
        rentals: rentals.rows[0].n,
        customers: customers.rows[0].n,
      },
    });
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth', authRouter);
  app.use('/api/setup', setupRouter);
  app.use('/api/vehicles', vehiclesRouter);
  app.use('/api/branches', branchesRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/cart', cartRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/rentals', rentalsRouter);
  app.use('/api/sales', salesRouter);
  app.use('/api/contact', contactRouter);
  app.use('/api/payments', paymentsRouter);
  app.use('/api/account', accountRouter);
  app.use('/api/uploads', uploadsRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/admin', adminCatalogRouter);

  if (config.serveFrontend) {
    const build = path.resolve(backendRoot, '../frontend/dist');
    app.use('/api', notFound);
    app.use('/uploads', notFound);
    app.use(express.static(build, { index: false, redirect: false }));
    app.get('/{*path}', (req, res, next) => {
      if (!req.accepts('html') || req.path.startsWith('/assets/') || req.path.includes('/.')) return next();
      res.set('Cache-Control', 'no-store').sendFile(path.join(build, 'index.html'));
    });
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
