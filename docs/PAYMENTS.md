# Payments — Stripe, PayPal and mock mode

Payments are provider-agnostic behind `backend/src/services/payments.js`. The default `PAYMENTS_MODE=mock` confirms payments server-side with a mock reference and never contacts a provider.

## Supported flows

| Flow | Amount source | Endpoint + provider |
| --- | --- | --- |
| Shop order | Cart subtotal + shipping + tax − coupon | `POST /api/orders` with `provider: "mock" \| "stripe" \| "paypal" \| "auto"` |
| Rental booking | Quote (rate × days + extras + insurance + delivery − discount + tax) | `POST /api/rentals` with the same `provider` field |
| Vehicle purchase order | Listing price / deposit | `POST /api/sales/orders` with the same `provider` field |

`provider: "auto"` selects Stripe when live payment keys are configured, otherwise mock. Mock payments are idempotent per reference and marked `provider = 'mock'`. The response includes the payment record and, for live providers, a `checkoutUrl` (Stripe) or `approvalUrl` (PayPal). The payment result page (`/payment/:reference`) shows reference, purpose, provider, amount, status and mode.

## Stripe

```env
PAYMENTS_MODE=live
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PUBLISHABLE_KEY=pk_live_...   # frontend reference
```

1. Checkout creation uses Stripe Checkout Sessions with dynamic line items; the API returns `checkoutUrl` and the SPA redirects to Stripe.
2. Register a webhook endpoint at `https://<backend-host>/api/webhooks/stripe` (mounted as `/api/webhooks/stripe`).
3. Subscribe to `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded` (and `checkout.session.completed` if you reconcile sessions).
4. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`. The handler verifies the raw signature before updating payment state.
5. Success and cancel URLs point at `/payment/success?ref=…` and `/payment/cancelled?ref=…` on `FRONTEND_URL`.
6. For local testing use the Stripe CLI:

```bash
stripe listen --forward-to localhost:4000/api/webhooks/stripe
```

## PayPal

```env
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
PAYPAL_MODE=sandbox        # sandbox | live
```

Create a REST app in the PayPal developer dashboard. Sandbox and live credentials are separate. The service obtains an OAuth token, creates a CAPTURE order and returns an `approvalUrl` for the customer; capture/sync happens through `/api/payments/:reference/sync`. Add the PayPal webhook URL in the dashboard if you enable webhook reconciliation.

## Endpoints

| Endpoint | Description |
| --- | --- |
| `POST /api/orders` | Create a shop order + payment (`provider` in the body) |
| `POST /api/rentals` | Create a rental booking + payment (`provider` in the body) |
| `POST /api/sales/orders` | Create a vehicle order + payment (`provider` in the body) |
| `GET /api/payments/status/:reference` | Payment status for the result page |
| `POST /api/payments/:reference/sync` | Reconcile/capture with the provider |
| `GET /api/payments/receipt/:reference.pdf` | Authenticated PDF receipt |
| `POST /api/payments/:id/refund` | Staff refund (permission-checked) |
| `POST /api/webhooks/stripe` | Stripe webhook (raw body, signature checked) |

## Refunds

Refunds are staff-only (`payments:write`). A refund:

1. Calls the provider (mock updates locally).
2. Updates the `payments` row and linked order/reservation.
3. Adds an audit entry and notifies the customer.

## Demo mode

In demo mode the checkout offers **“Demo payment (no charge)”** alongside Stripe/PayPal. The server confirms the mock payment instantly; no card data is collected or stored. Card fields are intentionally absent in mock mode.

## Going live checklist

- [ ] `PAYMENTS_MODE=live`
- [ ] Stripe and/or PayPal keys set; webhook secret configured
- [ ] HTTPS backend with the webhook route publicly reachable
- [ ] Test a small live payment and a refund
- [ ] Confirm receipts and emails
- [ ] Review tax/shipping settings in **Admin → Settings**
- [ ] PCI scope: card data is handled by the provider, never by Crown Drive

**Status in this environment:** the integration code is complete and mock payments are fully tested. Live charges were not executed because no production keys were available.
