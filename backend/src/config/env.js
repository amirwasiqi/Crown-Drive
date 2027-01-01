import dotenv from 'dotenv';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const backendRoot = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(backendRoot, '.env') });

const isProd = process.env.NODE_ENV === 'production';
const frontendUrl = (process.env.FRONTEND_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173').replace(/\/+$/, '');
const bool = (v, d = false) => (v === undefined ? d : ['1', 'true', 'yes', 'on'].includes(String(v).toLowerCase()));
const num = (v, d) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? d : Number(v));

const devSecret = () => crypto.randomBytes(48).toString('hex');

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (isProd && !value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  env: process.env.NODE_ENV || 'development',
  isProd,
  port: num(process.env.PORT, 4000),
  frontendUrl,
  serveFrontend: bool(process.env.SERVE_FRONTEND),
  setupToken: process.env.SETUP_TOKEN || '',
  corsOrigins: (process.env.CORS_ORIGINS || frontendUrl)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  databaseUrl: required('DATABASE_URL', isProd ? undefined : 'postgres://autolux:autolux@127.0.0.1:5432/autolux'),

  jwt: {
    accessSecret: required('JWT_ACCESS_SECRET', isProd ? undefined : devSecret()),
    refreshSecret: required('JWT_REFRESH_SECRET', isProd ? undefined : devSecret()),
    accessTtl: process.env.ACCESS_TOKEN_TTL || '15m',
    refreshDays: num(process.env.REFRESH_TOKEN_TTL_DAYS, 30),
  },

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirectUri: process.env.GOOGLE_REDIRECT_URI || (isProd ? `${frontendUrl}/api/auth/google/callback` : 'http://localhost:4000/api/auth/google/callback'),
    get enabled() {
      return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
    },
  },

  email: {
    mode: process.env.EMAIL_MODE || 'mock', // mock | live
    gmailSender: (process.env.GMAIL_SENDER_EMAIL || '').trim().toLowerCase(),
    gmailRefreshToken: (process.env.GMAIL_REFRESH_TOKEN || '').trim(),
    resendKey: process.env.RESEND_API_KEY || '',
    from: process.env.CONTACT_FROM_EMAIL || 'Crown Drive <no-reply@crowndrive.example>',
    contactReceiver: process.env.CONTACT_RECEIVER_EMAIL || 'autolux.contact@gmail.com',
  },

  sms: {
    mode: process.env.SMS_MODE || 'mock',
    sid: process.env.TWILIO_ACCOUNT_SID || '',
    token: process.env.TWILIO_AUTH_TOKEN || '',
    from: process.env.TWILIO_FROM || '',
  },

  payments: {
    mode: process.env.PAYMENTS_MODE || 'mock', // mock | test | live
    stripeKey: process.env.STRIPE_SECRET_KEY || '',
    stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
    stripePublishable: process.env.STRIPE_PUBLISHABLE_KEY || '',
    paypalId: process.env.PAYPAL_CLIENT_ID || '',
    paypalSecret: process.env.PAYPAL_CLIENT_SECRET || '',
    paypalMode: process.env.PAYPAL_MODE || 'sandbox',
  },

  mapsKey: process.env.GOOGLE_MAPS_API_KEY || '',

  storage: {
    driver: process.env.STORAGE_DRIVER || 'local',
    s3: {
      endpoint: process.env.S3_ENDPOINT || '',
      bucket: process.env.S3_BUCKET || '',
      accessKey: process.env.S3_ACCESS_KEY || '',
      secretKey: process.env.S3_SECRET_KEY || '',
      region: process.env.S3_REGION || 'us-east-1',
    },
  },

  demoMode: !isProd && bool(process.env.DEMO_MODE, false),
  demoPassword: process.env.DEMO_PASSWORD || 'Demo1234!',

  paths: {
    root: backendRoot,
    privateData: path.join(backendRoot, 'private-data'),
    firstSignins: path.join(backendRoot, 'private-data', 'first-signins.jsonl'),
    uploads: path.join(backendRoot, 'uploads'),
    publicUploads: path.join(backendRoot, 'uploads', 'public'),
    privateUploads: path.join(backendRoot, 'private-uploads'),
    pdfs: path.join(backendRoot, 'storage', 'pdfs'),
  },
};

export const isDemoAccount = email => !config.demoMode && /@autolux\.demo$/i.test(email);

export const corsOptions = {
  origin(origin, callback) {
    if (!origin || config.corsOrigins.includes(origin)) return callback(null, true);
    return callback(new Error(`Origin ${origin} is not allowed by CORS`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Idempotency-Key', 'X-Cart-Token', 'X-Setup-Token'],
};
