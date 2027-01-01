import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import pg from 'pg';
import request from 'supertest';
import { authenticator } from 'otplib';
import dotenv from 'dotenv';

dotenv.config();
const schema = 'flows_' + randomUUID().replaceAll('-', '');
const db = new URL(process.env.DATABASE_URL);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(db.hostname), 'Requires local PostgreSQL');
assert.ok(!db.searchParams.has('host'), 'Use a local database URL with no host override');
const control = new pg.Client({ connectionString: db.href });
let created = false;
let temp, pool, app, admin, customer;
const fullName = 'Integration Tester';
const email = 'tester@example.test';
const password = 'Test1-' + randomUUID();
const phone = '+12025550123';
const license = { licenseNumber: 'TEST01', licenseRegion: 'CA', dateOfBirth: '1990-01-01', licenseExpiresAt: '2040-01-01' };
const future = days => new Date(Date.now() + days * 86400000).toISOString();

function api(token, prefix = '') {
  const agent = request.agent(app);
  return async (route, method = 'get', body, expected, uploadField) => {
    const req = agent[method]('/api' + prefix + route);
    if (token) req.set('Authorization', 'Bearer ' + token);
    if (uploadField) {
      const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
      req.attach(uploadField, Buffer.from(png, 'base64'), 'sample.png');
    } else if (body) req.send(body);
    const res = await req;
    const label = method + ' ' + prefix + route + ' returned ' + res.status;
    if (expected) assert.equal(res.status, expected, label);
    else assert.ok(res.status >= 200 && res.status < 300, label + ' ' + (res.body?.error?.message || ''));
    if (route.endsWith('.pdf')) assert.equal(res.body.subarray(0, 5).toString(), '%PDF-');
    if (route.endsWith('.csv')) assert.ok(res.text.split('\n').length > 1);
    return res.body?.data;
  };
}

before(async () => {
  await control.connect();
  await control.query('CREATE SCHEMA ' + schema);
  created = true;
  db.searchParams.set('options', '-c search_path=' + schema);
  Object.assign(process.env, {
    DATABASE_URL: db.href, NODE_ENV: 'test', DEMO_MODE: 'true', DEMO_PASSWORD: password,
    EMAIL_MODE: 'mock', GMAIL_SENDER_EMAIL: '', GMAIL_REFRESH_TOKEN: '', CROWN_CONNECT_GMAIL: '', SMS_MODE: 'mock', PAYMENTS_MODE: 'mock', STORAGE_DRIVER: 'local',
    CONTACT_RECEIVER_EMAIL: 'inbox@example.test', GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '',
    JWT_ACCESS_SECRET: randomUUID(), JWT_REFRESH_SECRET: randomUUID(), STRIPE_SECRET_KEY: '', STRIPE_WEBHOOK_SECRET: '',
    CORS_ORIGINS: 'http://localhost:5173', LOG_LEVEL: 'error',
    RESEND_API_KEY: '', TWILIO_ACCOUNT_SID: '', TWILIO_AUTH_TOKEN: '', TWILIO_FROM: '',
    CONTACT_FROM_EMAIL: 'Test sender <noreply@example.test>',
  });
  const { config } = await import('../src/config/env.js');
  temp = mkdtempSync(path.join(tmpdir(), 'crown-flows-'));
  Object.assign(config.paths, {
    privateData: temp, firstSignins: path.join(temp, 'signins.jsonl'), pdfs: path.join(temp, 'pdfs'),
    privateUploads: path.join(temp, 'private'), publicUploads: path.join(temp, 'public'),
  });
  ({ pool } = await import('../src/db/pool.js'));
  assert.equal((await pool.query('SELECT current_schema() AS name')).rows[0].name, schema);
  for (const filename of ['migrate', 'seed']) {
    execFileSync(process.execPath, ['src/db/' + filename + '.js'], { stdio: ['ignore', 'ignore', 'inherit'] });
  }
  ({ app } = await import('../src/app.js'));
  const guest = api();
  assert.equal((await guest('/setup/status')).needsSetup, true);
  const owner = await guest('/setup/super-admin', 'post', { fullName, email: 'owner@example.test', password }, 201);
  admin = api(owner.accessToken, '/admin');
  assert.equal((await guest('/setup/status')).needsSetup, false);
  const user = await guest('/auth/register', 'post', { fullName, email, password, phone }, 201);
  assert.equal(user.emailDelivery, 'mocked');
  customer = api(user.accessToken);
  assert.equal((await customer('/auth/resend-verification', 'post')).emailDelivery, 'recent');
  const verify = user;
  await guest('/auth/verify-email', 'post', { token: new URL(verify.devVerificationUrl).searchParams.get('token') });
});

after(async () => {
  await pool?.end();
  try {
    if (created) await control.query('DROP SCHEMA ' + schema + ' CASCADE');
  } finally {
    await control.end();
    if (temp) rmSync(temp, { recursive: true, force: true });
  }
});

test('catalogue, account, permissions and admin dashboards', async () => {
  await customer('/admin/overview', 'get', null, 403);
  for (const page of ['health', 'stats/public', 'settings/public', 'vehicles', 'vehicles/filters',
    'products', 'products/categories', 'sales/listings', 'auth/providers', 'auth/me', 'account/dashboard',
    'account/sessions', 'account/driver', 'orders', 'rentals', 'sales/orders', 'sales/enquiries']) {
    assert.ok(await customer('/' + page), page);
  }
  for (const page of ['overview', 'system/health', 'users', 'roles', 'branches', 'settings', 'audit',
    'reports/revenue', 'team', 'vehicles', 'transfers', 'drivers', 'reservations', 'sales/listings',
    'sales/enquiries', 'sales/orders', 'product-categories', 'products', 'coupons', 'orders', 'payments', 'contact']) {
    assert.ok(await admin('/' + page), page);
  }
  await admin('/exports/reservations.csv');
  await admin('/system/flush-first-signins', 'post');
  await admin('/settings', 'put', { termsVersion: 'integration' });
  await api()('/auth/demo-login', 'post', { email: 'customer@autolux.demo' }, 404);
});

test('sign-in, session rotation, MFA, password change and reset', async () => {
  const guest = api();
  const login = { email: 'security@example.test', password };
  const { accessToken } = await guest('/auth/register', 'post', { ...login, fullName });
  const account = api(accessToken);
  await guest('/auth/refresh', 'post');
  const { secret } = await account('/auth/mfa/setup', 'post');
  const code = () => authenticator.generate(secret);
  await account('/auth/mfa/enable', 'post', { code: code() });
  const { ticket, mfaRequired } = await guest('/auth/login', 'post', login);
  assert.equal(mfaRequired, true);
  const verified = await guest('/auth/mfa/verify', 'post', { ticket, code: code() });
  const signedIn = api(verified.accessToken);
  const { recoveryCodes } = await signedIn('/auth/mfa/recovery-codes', 'post', { password });
  assert.equal(recoveryCodes.length, 10);
  await signedIn('/auth/mfa/disable', 'post', { password, code: code() });
  await signedIn('/auth/change-password', 'post', { currentPassword: password, newPassword: password + '2' });
  const reset = await guest('/auth/forgot-password', 'post', { email: login.email });
  const token = new URL(reset.devResetUrl).searchParams.get('token');
  await guest('/auth/reset-password', 'post', { token, password });
  const fresh = await guest('/auth/login', 'post', login);
  const other = await api()('/auth/login', 'post', login);
  const sessions = await api(other.accessToken)('/account/sessions');
  await api(other.accessToken)('/account/sessions/' + sessions.find(s => !s.current).id, 'delete');
  assert.ok(fresh.accessToken);
  await guest('/auth/logout', 'post');
  await api(other.accessToken)('/auth/logout-all', 'post');
});

test('contact inbox, replies and opted-in mock notifications', async () => {
  const msg = await api()('/contact', 'post', { name: fullName, email, subject: 'Rental', message: 'Test contact submission.', consent: true });
  assert.equal(msg.emailStatus, 'mocked');
  await admin('/contact/' + msg.id, 'patch', { status: 'replied', response: 'Test reply', sendReply: true });
  await customer('/auth/profile', 'patch', { phone, notifSms: true, notifEmail: true, language: 'ar' });
  const result = await admin('/broadcast', 'post', {
    channels: ['email', 'sms', 'inapp'], title: 'Test notice', message: 'Test message',
  });
  assert.ok(result.sms && result.emails && result.inapp);
  assert.deepEqual(result.mode, { email: 'mock', sms: 'mock' });
  const notices = await customer('/account/notifications');
  const notice = notices.find(n => n.title === 'Test notice');
  await customer('/account/notifications/' + notice.id + '/read', 'patch');
  await customer('/account/notifications/read-all', 'post');
  await customer('/account/notifications/' + notice.id, 'delete');
});

test('driver documents, verification and image uploads', async () => {
  const { driver } = await customer('/account/driver', 'put', license);
  const { documents } = await customer('/account/driver/documents', 'post', null, 201, 'files');
  await customer('/account/driver/documents/' + documents[0].id + '/file');
  await admin('/documents/' + documents[0].id, 'patch', { status: 'approved' });
  await admin('/drivers/' + driver.id, 'patch', { status: 'verified' });
  assert.equal((await admin('/drivers/' + driver.id)).driver.status, 'verified');
  await customer('/account/avatar', 'post', null, 201, 'file');
  const owner = await api()('/auth/login', 'post', { email: 'owner@example.test', password });
  await api(owner.accessToken)('/uploads', 'post', null, 201, 'files');
});

test('branch, vehicle, transfers and staff management', async () => {
  const { branch } = await admin('/branches', 'post', {
    name: 'Test Branch', address: '1 Test Road', city: 'Chicago', state: 'IL', zip: '60601',
  });
  await admin('/branches/' + branch.id, 'patch', { phone });
  await customer('/branches/' + branch.slug);
  const { vehicle } = await admin('/vehicles', 'post', {
    make: 'Test', model: 'Sedan', year: 2025, category: 'Sedan', rentalPriceDaily: 60, branchId: branch.id,
  });
  const route = '/vehicles/' + vehicle.id;
  await admin(route, 'patch', { mileage: 50 });
  await admin(route + '/history', 'post', { event: 'service', mileage: 50 });
  const next = (await customer('/branches')).find(b => b.id !== branch.id);
  const { transfer } = await admin('/transfers', 'post', { vehicleId: vehicle.id, toBranchId: next.id });
  await admin('/transfers/' + transfer.id, 'patch', { status: 'completed' });
  assert.equal((await admin(route)).vehicle.branch_id, next.id);
  await admin(route, 'delete');
  const { user } = await admin('/users', 'post', { fullName, email: 'staff@example.test', role: 'support', password });
  const staff = '/users/' + user.id;
  await admin(staff);
  await admin(staff, 'patch', { phone });
  await admin(staff + '/reset-password', 'post', { password: password + '3' });
  await admin('/roles/support/permissions', 'put', { permissions: ['users:read'] });
  await admin(staff, 'delete');
});

test('rental, date conflicts, contract downloads, inspection, extension and cancellation', async () => {
  const { vehicle } = await admin('/vehicles', 'post', {
    make: 'Test', model: 'Rental', year: 2025, category: 'SUV', rentalPriceDaily: 80,
    branchId: (await customer('/branches'))[0].id,
  });
  await customer('/vehicles/' + vehicle.slug);
  const fav = '/account/favorites/' + vehicle.id;
  await customer(fav, 'post');
  assert.ok((await customer('/account/favorites')).length);
  await customer(fav, 'delete');
  const details = {
    pickupAt: future(60), returnAt: future(62), vehicleId: vehicle.id, pickupBranchId: vehicle.branch_id,
    driver: { ...license, fullName, email, phone }, acceptedTerms: true,
  };
  const availability = '/vehicles/' + vehicle.id + '/availability?pickup=' + details.pickupAt + '&return=' + details.returnAt;
  assert.equal((await customer(availability)).available, true);
  const { reservation, payment } = await customer('/rentals', 'post', details, 201);
  assert.equal(payment.status, 'paid');
  assert.equal((await customer(availability)).available, false);
  await customer('/rentals', 'post', details, 409);
  const route = '/rentals/' + reservation.id;
  const staff = '/reservations/' + reservation.id;
  await customer('/rentals/' + reservation.reference);
  await customer(route + '/contract.pdf');
  await admin(staff);
  await admin(staff + '/contract.pdf');
  await admin(staff, 'patch', { status: 'ready_for_pickup' });
  await admin(staff + '/inspections', 'post', { type: 'pickup', mileage: 120, fuelLevel: 90 });
  await customer(route + '/extend', 'post', { returnAt: future(64) });
  await customer(route + '/cancel', 'post', {}, 400);
  await admin(staff + '/inspections', 'post', { type: 'return', mileage: 200, fuelLevel: 80 });
  assert.equal((await admin(staff)).reservation.status, 'completed');
  const second = await customer('/rentals', 'post', details, 201);
  await customer('/rentals/' + second.reservation.id + '/cancel', 'post');
  assert.equal((await customer(availability)).available, true);
  assert.equal((await customer('/payments/status/' + second.payment.reference)).status, 'refunded');
});

test('guest cart, merge, coupons, checkout, receipt and cancellation', async () => {
  const { category } = await admin('/product-categories', 'post', { name: 'Fixture category' });
  await admin('/product-categories/' + category.id, 'patch', { description: 'Test accessories' });
  const { product } = await admin('/products', 'post', { name: 'Sample product', categoryId: category.id, price: 50, stock: 10 });
  await admin('/products/' + product.id, 'patch', { price: 40 });
  await customer('/products/' + product.slug);
  const { coupon } = await admin('/coupons', 'post', { code: 'FIXTURE', type: 'percent', value: 10 });
  await admin('/coupons/' + coupon.id, 'patch', { value: 15 });
  const guest = api();
  const { token } = await guest('/cart/items', 'post', { productId: product.id });
  assert.ok(token);
  await guest('/cart/items/' + product.id, 'patch', { qty: 2 });
  assert.equal((await customer('/cart/merge', 'post', { token })).count, 2);
  const { order, payment } = await customer('/orders', 'post', {
    deliveryType: 'pickup', branchId: (await customer('/branches'))[0].id, couponCode: coupon.code,
  });
  assert.equal(Number(order.discount), 12);
  assert.equal((await customer('/cart')).count, 0);
  await customer('/orders/' + order.reference);
  await admin('/orders/' + order.id);
  await admin('/orders/' + order.id, 'patch', { status: 'processing' });
  assert.equal((await customer('/payments/' + payment.reference + '/sync', 'post')).status, 'paid');
  await customer('/payments/receipt/' + payment.reference + '.pdf');
  await customer('/orders/' + order.id + '/cancel', 'post');
  assert.equal((await customer('/payments/status/' + payment.reference)).status, 'refunded');
  await customer('/cart/items', 'post', { productId: product.id });
  await customer('/cart/items/' + product.id, 'delete');
  await customer('/cart', 'delete');
  await admin('/products/' + product.id, 'delete');
});

test('vehicle listing, enquiry, deposit order and finance refund', async () => {
  const { vehicle } = await admin('/vehicles', 'post', {
    make: 'Test', model: 'Sale', year: 2026, category: 'Sedan', availableForRent: false,
  });
  const vehicleId = vehicle.id;
  const { listing } = await admin('/sales/listings', 'post', { vehicleId, price: 25000 });
  await admin('/sales/listings/' + listing.id, 'patch', { price: 24000 });
  const inquiry = await customer('/sales/enquiries', 'post', { name: fullName, email, vehicleId, message: 'Test sales enquiry' });
  await admin('/sales/enquiries/' + inquiry.id, 'patch', { status: 'contacted' });
  const { order, payment } = await customer('/sales/orders', 'post', { vehicleId, paymentOption: 'deposit' });
  assert.equal(Number(payment.amount), 2400);
  await admin('/sales/orders/' + order.id, 'patch', { status: 'ready_for_pickup' });
  const owner = await api()('/auth/login', 'post', { email: 'owner@example.test', password });
  await api(owner.accessToken)('/payments/' + payment.id + '/refund', 'post', { reason: 'Integration test' }, 201);
  assert.equal((await customer('/payments/status/' + payment.reference)).status, 'refunded');
});

test('browser guest cart preflight and disabled Stripe webhook', async () => {
  const result = await request(app).options('/api/cart')
    .set('Origin', process.env.CORS_ORIGINS.split(',')[0])
    .set('Access-Control-Request-Method', 'GET')
    .set('Access-Control-Request-Headers', 'x-cart-token');
  assert.match(result.headers['access-control-allow-headers'], /x-cart-token/i);
  await api()('/webhooks/stripe', 'post', {}, 503);
});

test('Google authorization redirect and cookie exchange with simulated Google responses', async (t) => {
  const { OAuth2Client } = await import('google-auth-library');
  const { config } = await import('../src/config/env.js');
  t.after(() => {
    config.google.clientId = process.env.GOOGLE_CLIENT_ID = '';
    config.google.clientSecret = process.env.GOOGLE_CLIENT_SECRET = '';
  });
  const agent = request.agent(app);
  const unavailable = await agent.get('/api/auth/google').expect(302);
  assert.match(unavailable.headers.location, /oauth=unavailable/);
  config.google.clientId = process.env.GOOGLE_CLIENT_ID = 'local-test.apps.googleusercontent.com';
  config.google.clientSecret = process.env.GOOGLE_CLIENT_SECRET = 'fixture';
  t.mock.method(OAuth2Client.prototype, 'getToken', async () => ({ tokens: { id_token: 'fixture' } }));
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({
    getPayload: () => ({ email: 'google@example.test', name: fullName, email_verified: true }),
  }));
  const start = await agent.get('/api/auth/google').expect(302);
  const url = new URL(start.headers.location);
  assert.equal(url.hostname, 'accounts.google.com');
  assert.equal(url.searchParams.get('redirect_uri'), config.google.redirectUri);
  const callback = await agent.get('/api/auth/google/callback')
    .query({ code: 'fixture', state: url.searchParams.get('state') }).expect(302);
  assert.equal(callback.headers.location, config.frontendUrl + '/auth/callback?status=ok');
  const session = await agent.post('/api/auth/refresh').expect(200);
  assert.equal(session.body.data.user.email, 'google@example.test');
  assert.ok(session.body.data.accessToken);
  // A returning account must link to its original user and retain its role.
  const again = await agent.get('/api/auth/google').expect(302);
  const state = new URL(again.headers.location).searchParams.get('state');
  const linked = await agent.get('/api/auth/google/callback').query({ code: 'repeat', state }).expect(302);
  assert.equal(linked.headers.location, config.frontendUrl + '/auth/callback?status=ok');
  const next = await agent.post('/api/auth/refresh').expect(200);
  assert.equal(next.body.data.user.id, session.body.data.user.id);
  const existing = await agent.get('/api/auth/google').expect(302);
  const existingState = new URL(existing.headers.location).searchParams.get('state');
  OAuth2Client.prototype.verifyIdToken.mock.mockImplementation(async () => ({
    getPayload: () => ({
      email: 'owner@example.test', email_verified: true, name: fullName, picture: 'https://example.test/owner.jpg',
    }),
  }));
  const owner = await agent.get('/api/auth/google/callback').query({ code: 'existing', state: existingState }).expect(302);
  assert.equal(owner.headers.location, config.frontendUrl + '/auth/callback?status=ok');
  const refreshed = await agent.post('/api/auth/refresh').expect(200);
  assert.equal(refreshed.body.data.user.role_key, 'super_admin');
  assert.ok(refreshed.body.data.permissions.includes('*'));
});


test('verification links expire, are single-use and are issued only after successful sign-in', async () => {
  const guest = api();
  const credentials = { email: 'verify@example.test', password };
  const session = await guest('/auth/register', 'post', { ...credentials, fullName });
  const account = api(session.accessToken);
  const token = new URL(session.devVerificationUrl).searchParams.get('token');
  const id = session.user.id;
  const age = () => pool.query("UPDATE email_verifications SET created_at = now() - interval '2 minutes' WHERE user_id = $1", [id]);
  await age();
  await pool.query("UPDATE email_verifications SET expires_at = now() - interval '1 minute' WHERE user_id = $1", [id]);
  await guest('/auth/verify-email', 'post', { token }, 400);
  await guest('/auth/login', 'post', { ...credentials, password: 'wrong' }, 401);
  const login = await guest('/auth/login', 'post', credentials);
  assert.equal(login.emailDelivery, 'mocked');
  assert.equal((await account('/auth/resend-verification', 'post')).emailDelivery, 'recent');
  await age();
  const resend = await account('/auth/resend-verification', 'post');
  const link = new URL(resend.devVerificationUrl);
  assert.equal(link.pathname, '/verify-email');
  const data = { token: link.searchParams.get('token') };
  const attempts = await Promise.all([1, 2].map(() => request(app).post('/api/auth/verify-email').send(data)));
  assert.deepEqual(attempts.map(r => r.status).sort(), [200, 400]);
  assert.match(attempts.find(r => r.status === 200).body.data.message, /account is verified/);
  assert.equal((await account('/auth/me')).user.email_verified, true);
  await guest('/auth/verify-email', 'post', { token: new URL(login.devVerificationUrl).searchParams.get('token') }, 400);
  assert.equal((await guest('/auth/login', 'post', credentials)).emailDelivery, undefined);
});

test('sender consent is owner-only, separate from sign-in, and sends only the intended verification', async t => {
  const { OAuth2Client } = await import('google-auth-library');
  const { config } = await import('../src/config/env.js');
  const original = config.email;
  const owner = 'sender@example.test';
  const agent = request.agent(app);
  const scope = 'https://www.googleapis.com/auth/gmail.send';
  t.after(() => {
    config.email = original;
    process.env.CROWN_CONNECT_GMAIL = '';
    config.google.clientId = process.env.GOOGLE_CLIENT_ID = '';
    config.google.clientSecret = process.env.GOOGLE_CLIENT_SECRET = '';
  });
  config.google.clientId = process.env.GOOGLE_CLIENT_ID = 'sender-test.apps.googleusercontent.com';
  config.google.clientSecret = process.env.GOOGLE_CLIENT_SECRET = 'fixture';
  config.email = { ...original, mode: 'live', gmailSender: owner, from: 'Crown Drive <onboarding@resend.dev>', resendKey: 'fixture' };
  const connect = () => agent.get('/api/auth/gmail/connect').set('Host', 'localhost');
  await connect().expect(404);
  process.env.CROWN_CONNECT_GMAIL = '1';
  const userUrl = new URL((await agent.get('/api/auth/google')).headers.location);
  assert.ok(!userUrl.searchParams.get('scope').includes('gmail'));
  const begin = async () => {
    const url = new URL((await connect().expect(302)).headers.location);
    assert.equal(url.searchParams.get('scope'), 'openid email ' + scope);
    assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
    return url.searchParams.get('state');
  };
  const complete = state => agent.get('/api/auth/google/callback').set('Host', 'localhost').query({ state, code: 'fixture' });
  let identity = 'different@example.test';
  t.mock.method(OAuth2Client.prototype, 'getToken', async () => ({
    tokens: { id_token: 'fixture', scope, refresh_token: 'fixture' },
  }));
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({
    getPayload: () => ({ email_verified: true, email: identity }),
  }));
  await complete(await begin()).expect(403);
  identity = owner;
  const state = await begin();
  await complete(state + 'wrong').expect(400);
  await complete(state).expect(200);
  await complete(state).expect(400);
  const messages = [];
  t.mock.method(OAuth2Client.prototype, 'request', async opts => {
    messages.push(opts);
    return { data: { id: 'sent' } };
  });
  const guest = api();
  const credentials = { email: 'recipient@example.test', password };
  const session = await guest('/auth/register', 'post', { ...credentials, fullName: 'A <strong>driver</strong>' });
  assert.equal(session.emailDelivery, 'sent');
  assert.equal(session.devVerificationUrl, undefined);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].url, 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send');
  const mime = Buffer.from(messages[0].data.raw, 'base64url').toString();
  const [headers, body] = mime.split('\r\n\r\n');
  assert.ok(headers.includes('To: ' + credentials.email));
  assert.ok(headers.includes('From: Crown Drive <' + owner + '>'));
  const html = Buffer.from(body, 'base64').toString();
  assert.ok(html.includes('&lt;strong&gt;driver'));
  const link = new URL(html.match(/href="([^"]+)"[^>]*>Verify my account/)[1]);
  assert.equal(link.origin, new URL(config.frontendUrl).origin);
  await guest('/auth/verify-email', 'post', { token: link.searchParams.get('token') });
  assert.equal((await guest('/auth/login', 'post', credentials)).user.email_verified, true);
  assert.equal(messages.length, 1);
  OAuth2Client.prototype.request.mock.mockImplementation(async () => { throw new Error('unavailable'); });
  const fail = await guest('/auth/register', 'post', { fullName, password, email: 'retry@example.test' });
  assert.equal(fail.emailDelivery, 'failed');
  OAuth2Client.prototype.request.mock.mockImplementation(async () => ({ data: { id: 'retried' } }));
  assert.equal((await api(fail.accessToken)('/auth/resend-verification', 'post')).emailDelivery, 'sent');
});

test('hosted Gmail delivers verification, password resets and security alerts without local files', async t => {
  const { OAuth2Client } = await import('google-auth-library');
  const { config } = await import('../src/config/env.js');
  const original = { email: config.email, isProd: config.isProd, frontendUrl: config.frontendUrl };
  t.after(() => {
    Object.assign(config, original);
    config.google.clientId = process.env.GOOGLE_CLIENT_ID = '';
    config.google.clientSecret = process.env.GOOGLE_CLIENT_SECRET = '';
  });
  config.google.clientId = process.env.GOOGLE_CLIENT_ID = 'hosted-client.apps.googleusercontent.com';
  config.google.clientSecret = process.env.GOOGLE_CLIENT_SECRET = 'fixture';
  config.isProd = true;
  config.frontendUrl = 'https://hosted.example.test';
  const sender = 'hosted-sender@example.test';
  const email = 'hosted-recipient@example.test';
  config.email = { ...original.email, mode: 'live', gmailSender: sender, gmailRefreshToken: randomUUID() };
  const messages = [];
  t.mock.method(OAuth2Client.prototype, 'request', async function (opts) {
    assert.equal(this.credentials.refresh_token, config.email.gmailRefreshToken);
    assert.equal(opts.url, 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send');
    const [headers, body] = Buffer.from(opts.data.raw, 'base64url').toString().split('\r\n\r\n');
    assert.ok(headers.includes('To: ' + email));
    assert.ok(headers.includes('From: Crown Drive <' + sender + '>'));
    messages.push({ headers, html: Buffer.from(body, 'base64').toString() });
    return { data: { id: 'fixture' } };
  });
  const guest = api();
  const tokenFor = (index, pathname) => {
    const url = new URL(messages[index].html.match(/href="([^"]+)"/)[1]);
    assert.equal(url.origin, config.frontendUrl);
    assert.equal(url.pathname, pathname);
    return url.searchParams.get('token');
  };
  const session = await guest('/auth/register', 'post', { fullName, email, password }, 201);
  assert.equal(session.emailDelivery, 'sent');
  assert.equal(session.devVerificationUrl, undefined);
  await guest('/auth/verify-email', 'post', { token: tokenFor(0, '/verify-email') });
  const reset = await guest('/auth/forgot-password', 'post', { email });
  assert.equal(reset.devResetUrl, undefined);
  const token = tokenFor(1, '/reset-password');
  await guest('/auth/reset-password', 'post', { token, password: password + '2' });
  assert.equal(messages.length, 3);
  assert.match(messages[2].headers, /Subject: Crown Drive security alert/);
  await guest('/auth/reset-password', 'post', { token, password }, 400);
  await guest('/auth/login', 'post', { email, password: password + '2' });
  assert.equal(messages.length, 3);
  const settings = await guest('/settings/public');
  assert.ok(!JSON.stringify(settings).includes(config.email.gmailRefreshToken));
});

test('non-demo mode blocks seeded users and prevents simulated purchases', async (t) => {
  const { config } = await import('../src/config/env.js');
  const agent = api();
  const credentials = { email: 'customer@autolux.demo', password };
  const signedIn = await agent('/auth/login', 'post', credentials);
  t.after(() => { config.demoMode = true; });
  config.demoMode = false;
  assert.ok((await admin('/users')).every(user => !user.email.endsWith('@autolux.demo')));
  assert.ok((await admin('/team')).every(user => !user.email.endsWith('@autolux.demo')));
  await agent('/auth/login', 'post', credentials, 401);
  await agent('/auth/refresh', 'post', {}, 403);
  await api(signedIn.accessToken)('/auth/me', 'get', null, 403);
  const branchId = (await customer('/branches'))[0].id;
  const productId = (await customer('/products')).find(item => item.stock > 0).id;
  await customer('/cart/items', 'post', { productId });
  await customer('/orders', 'post', { deliveryType: 'pickup', branchId, provider: 'mock' }, 503);
  assert.equal((await customer('/cart')).count, 1);
  await customer('/cart', 'delete');
});

test('contact form routes one Resend notification to the owner with visitor reply-to', async (t) => {
  const { config } = await import('../src/config/env.js');
  const original = config.email;
  t.after(() => { config.email = original; });
  config.email = { ...original, from: 'Crown Drive <onboarding@resend.dev>', mode: 'live', resendKey: 'local-fixture' };
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(JSON.parse(options.body));
    return Response.json({ id: 'local-contact' });
  });
  const response = await api()('/contact', 'post', { name: fullName, email, subject: 'New enquiry', message: 'A customer question', consent: true });
  assert.equal(response.emailStatus, 'sent');
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].to, [original.contactReceiver]);
  assert.equal(calls[0].reply_to, email);
  assert.match(calls[0].text, /A customer question/);
});

test('Resend and Twilio request formats with local provider doubles', async (t) => {
  const { config } = await import('../src/config/env.js');
  const { sendEmail } = await import('../src/services/email.js');
  const { sendSms } = await import('../src/services/sms.js');
  const { email: emailConfig, sms } = config;
  t.after(() => { config.email = emailConfig; config.sms = sms; });
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, ...options });
    return Response.json({ id: 'test-email', sid: 'test-sms' });
  });
  config.email = { ...emailConfig, mode: 'live', resendKey: 'local-fixture' };
  config.sms = { mode: 'live', sid: 'test-account', token: 'test-token', from: '+12025550124' };
  const result = await sendEmail({
    to: emailConfig.contactReceiver, replyTo: email, subject: 'Test', html: '<p>Test</p>',
  });
  assert.equal(result.id, 'test-email');
  assert.equal(calls[0].url, 'https://api.resend.com/emails');
  assert.equal(calls[0].headers.Authorization, 'Bearer local-fixture');
  const payload = JSON.parse(calls[0].body);
  assert.equal(payload.from, emailConfig.from);
  assert.deepEqual(payload.to, [emailConfig.contactReceiver]);
  assert.equal(payload.reply_to, email);
  const message = await sendSms({ to: phone, body: 'Test' });
  assert.equal(message.id, 'test-sms');
  assert.equal(calls[1].url, 'https://api.twilio.com/2010-04-01/Accounts/test-account/Messages.json');
  assert.equal(calls[1].body.get('To'), phone);
  assert.equal(calls[1].body.get('From'), config.sms.from);
  assert.equal(calls[1].body.get('Body'), 'Test');
});
