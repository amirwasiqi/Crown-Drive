// Explicit opt-in network checks. Do not print keys, tokens, checkout URLs or provider responses.
import { config } from '../src/config/env.js';
import { stripe, paypalAccessToken, verifyStripeWebhook } from '../src/services/payments.js';

let skipped = 0;
let failed = 0;
async function check(name, required, run) {
  if (!required) {
    console.log('SKIP', name, '(test configuration missing)');
    skipped++;
    return;
  }
  try {
    if (!await run()) throw new Error('Not verified');
    console.log('PASS', name);
  } catch {
    console.error('FAIL', name);
    failed++;
  }
}

const p = config.payments;
if (p.mode !== 'test' || p.paypalMode !== 'sandbox' ||
    (p.stripeKey && !p.stripeKey.startsWith('sk_test_')) ||
    (p.stripePublishable && !p.stripePublishable.startsWith('pk_test_')) ) {
  console.error('Stopped. Only test and sandbox configuration is accepted.');
  process.exit(1);
}

await check('Stripe sandbox API', stripe, async () => {
  const balance = await stripe.balance.retrieve({ timeout: 12000, maxNetworkRetries: 0 });
  return balance.livemode === false;
});
await check('Stripe matching test key pair', stripe && p.stripePublishable, async () => {
  // A SetupIntent does not charge a card. Only the matching public key can fetch it.
  const intent = await stripe.setupIntents.create({ payment_method_types: ['card'] });
  try {
    const url = new URL('https://api.stripe.com/v1/setup_intents/' + intent.id);
    url.searchParams.set('client_secret', intent.client_secret);
    const response = await fetch(url, {
      headers: { Authorization: 'Bearer ' + p.stripePublishable }, signal: AbortSignal.timeout(12000),
    });
    const result = await response.json();
    return response.ok && result.id === intent.id && result.livemode === false;
  } finally {
    await stripe.setupIntents.cancel(intent.id);
  }
});
await check('Stripe signature handling (local only)', stripe && p.stripeWebhookSecret, async () => {
  const payload = JSON.stringify({ type: 'test', livemode: false });
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret: p.stripeWebhookSecret });
  return verifyStripeWebhook(payload, header).type === 'test';
});
await check('PayPal sandbox API', p.paypalId && p.paypalSecret, async () => {
  const { token, base } = await paypalAccessToken();
  return base === 'https://api-m.sandbox.paypal.com' && Boolean(token);
});
console.log('Provider checks finished.', { failed, skipped });
process.exitCode = failed ? 1 : skipped ? 2 : 0;
