import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

const fake = () => randomUUID().replaceAll('-', '');
let config, payments, app, pool;

beforeAll(async () => {
  // The suite never uses provider credentials from a developer's environment.
  const env = {
    NODE_ENV: 'test', DEMO_MODE: 'false', PAYMENTS_MODE: 'test', PAYPAL_MODE: 'sandbox',
    STRIPE_SECRET_KEY: 'sk_test_' + fake(), STRIPE_PUBLISHABLE_KEY: 'pk_test_' + fake(),
    STRIPE_WEBHOOK_SECRET: 'whsec_' + fake(), PAYPAL_CLIENT_ID: fake(), PAYPAL_CLIENT_SECRET: fake(),
    SETUP_TOKEN: fake(), SERVE_FRONTEND: 'false',
  };
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  ({ config } = await import('../src/config/env.js'));
  payments = await import('../src/services/payments.js');
  ({ app } = await import('../src/app.js'));
  ({ pool } = await import('../src/db/pool.js'));
}, 30000);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await pool?.end();
});

describe('Test integration boundaries', () => {
  it('accepts test credentials and refuses mismatched live providers', () => {
    const initial = config.payments;
    try {
      expect(payments.onlineProviders()).toEqual(['stripe', 'paypal']);
      expect(() => payments.resolveProvider('mock')).toThrow();
      config.payments = { ...initial, stripeKey: 'sk_live_' + fake(), paypalMode: 'live' };
      expect(payments.onlineProviders()).toEqual([]);
      expect(() => payments.resolveProvider()).toThrow();
      config.payments = { ...initial, mode: 'live' };
      expect(payments.onlineProviders()).toEqual([]);
    } finally { config.payments = initial; }
  });

  it('uses sandbox OAuth and never contacts the live PayPal API', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ access_token: fake() }));
    vi.stubGlobal('fetch', fetch);
    const { base, token } = await payments.paypalAccessToken();
    expect(token).toBeTruthy();
    expect(base).toBe('https://api-m.sandbox.paypal.com');
    expect(fetch.mock.calls[0][0]).toBe(base + '/v1/oauth2/token');
  });

  it('accepts a signed test webhook and rejects a bad signature or live event', async () => {
    const endpoint = '/api/webhooks/stripe';
    const secret = config.payments.stripeWebhookSecret;
    const post = (livemode, signingSecret) => {
      const payload = JSON.stringify({ type: 'checkout.session.completed', livemode, data: { object: { payment_status: 'unpaid' } } });
      const signature = payments.stripe.webhooks.generateTestHeaderString({ payload, secret: signingSecret });
      return request(app).post(endpoint).type('json').set('stripe-signature', signature).send(payload);
    };
    await post(false, secret).expect(200);
    await post(false, fake()).expect(400);
    await post(true, secret).expect(400);
  });

  it('requires a private setup code on a hosted installation before querying the database', async () => {
    const prod = config.isProd;
    const query = vi.spyOn(pool, 'query').mockRejectedValue(new Error('Unexpected database access'));
    try {
      config.isProd = true;
      const body = { email: 'test@example.org', fullName: 'Test Owner', password: 'Random1!' + fake() };
      await request(app).post('/api/setup/super-admin').send(body).expect(403);
      await request(app).post('/api/setup/super-admin').set('X-Setup-Token', fake()).send(body).expect(403);
      expect(query).not.toHaveBeenCalled();
    } finally { config.isProd = prod; }
  });
});
