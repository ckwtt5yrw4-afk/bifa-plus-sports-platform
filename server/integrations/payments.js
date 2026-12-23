// Payment processor adapter (replaceable). Stripe Checkout is wired for web purchases in AED.
// Mobile apps must use Apple In-App Purchase / Google Play Billing for digital content (streaming
// passes); those receipts are verified server-side via verifyStoreReceipt() before an entitlement
// is granted. Card data never touches BIFA Plus servers (PCI-DSS SAQ-A scope).
import Stripe from 'stripe';

let stripe = null;
export const paymentsConfigured = () => !!process.env.STRIPE_SECRET_KEY;
function client() {
  if (!paymentsConfigured()) return null;
  stripe ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return stripe;
}

export async function createCheckout({ order, product, user, baseUrl }) {
  const s = client();
  if (!s) throw Object.assign(new Error('payments_not_configured'), { status: 503 });
  const session = await s.checkout.sessions.create({
    mode: 'payment',
    currency: 'aed',
    customer_email: user.email,
    client_reference_id: String(order.id),
    line_items: [{ quantity: 1, price_data: { currency: 'aed', unit_amount: order.amount_fils, product_data: { name: product.name } } }],
    metadata: { order_id: String(order.id), user_id: String(user.id), product_id: String(product.id) },
    success_url: `${baseUrl}/account?order=${order.id}&status=success`,
    cancel_url: `${baseUrl}/account?order=${order.id}&status=cancelled`,
  }, { idempotencyKey: `order-${order.id}` });
  return { url: session.url, provider_ref: session.id };
}

/** Verifies the webhook signature – the only path that can mark an order paid. */
export function parseWebhook(rawBody, signature) {
  const s = client();
  if (!s || !process.env.STRIPE_WEBHOOK_SECRET) throw Object.assign(new Error('payments_not_configured'), { status: 503 });
  return s.webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);
}

export async function refund(providerRef, amountFils) {
  const s = client();
  if (!s) throw Object.assign(new Error('payments_not_configured'), { status: 503 });
  const session = await s.checkout.sessions.retrieve(providerRef);
  return s.refunds.create({ payment_intent: session.payment_intent, amount: amountFils });
}

/** App Store Server API / Google Play Developer API verification. Requires store credentials. */
export async function verifyStoreReceipt(channel /* 'apple_iap' | 'google_play' */) {
  const ok = channel === 'apple_iap' ? !!process.env.APPLE_IAP_KEY_ID : !!process.env.GOOGLE_PLAY_SERVICE_ACCOUNT;
  if (!ok) throw Object.assign(new Error(`${channel}_not_configured`), { status: 503 });
  // Wire the store SDK call here; never grant an entitlement without a verified receipt.
  throw Object.assign(new Error(`${channel}_verification_not_implemented`), { status: 501 });
}

/** Donation checkout (one-off or monthly) in AED via Stripe Checkout. */
export async function createDonationCheckout({ donation, causeName, baseUrl }) {
  const s = client();
  if (!s) throw Object.assign(new Error('payments_not_configured'), { status: 503 });
  const monthly = donation.frequency === 'monthly';
  const session = await s.checkout.sessions.create({
    mode: monthly ? 'subscription' : 'payment',
    customer_email: donation.email || undefined,
    client_reference_id: `donation-${donation.id}`,
    line_items: [{ quantity: 1, price_data: { currency: 'aed', unit_amount: donation.amount_fils, product_data: { name: `Donation – ${causeName}` }, ...(monthly ? { recurring: { interval: 'month' } } : {}) } }],
    metadata: { donation_id: String(donation.id) },
    success_url: `${baseUrl}/donate?status=thanks`,
    cancel_url: `${baseUrl}/donate?status=cancelled`,
  }, { idempotencyKey: `donation-${donation.id}` });
  return { url: session.url, provider_ref: session.id };
}
