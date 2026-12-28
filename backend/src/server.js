import { app } from './app.js';
import { config } from './config/env.js';
import { pool } from './db/pool.js';
import { ensurePrivateFile, flushPendingFirstSignIns } from './services/firstSignin.js';
import logger from './utils/logger.js';

const server = app.listen(config.port, async () => {
  logger.info(`Crown Drive API listening on http://localhost:${config.port}`, {
    env: config.env,
    demoMode: config.demoMode,
    payments: config.payments.mode,
    email: config.email.mode,
    sms: config.sms.mode,
  });
  await ensurePrivateFile().catch((err) => logger.warn('Could not prepare private data file', { error: err.message }));
  await flushPendingFirstSignIns().catch((err) => logger.warn('Could not flush first sign-ins', { error: err.message }));
});

async function shutdown(signal) {
  logger.info(`${signal} received — shutting down`);
  server.close(async () => {
    await pool.end().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (err) => {
  logger.error('Unhandled promise rejection', { error: err?.message, stack: err?.stack });
});
