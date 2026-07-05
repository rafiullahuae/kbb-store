// providers.js — payment provider adapters.
// Real Stripe/Tabby/Tamara calls when keys are present; a sandbox path (no network,
// no signatures) when they are absent so local dev still runs end to end.
import crypto from 'node:crypto';

const hasKeys = cfg => cfg && Object.values(cfg).some(v => v && String(v).trim());
const fmt = fils => (fils / 100).toFixed(2);

async function postJSON(url, body, headers) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${url} -> ${r.status} ${JSON.stringify(data)}`);
  return data;
}

/* ---------------- create a payment session ---------------- */
export async function createSession(provider, ctx) {
  const { order, customer, cfg = {}, mode = 'test', urls = {} } = ctx;

  if (provider === 'cod') return { cod: true };

  if (!hasKeys(cfg)) {                 // sandbox: no real call
    if (provider === 'stripe') return { sandbox: true, clientSecret: `pi_test_${order.id}_secret`, returnUrl: `/api/orders/${order.id}/return` };
    return { sandbox: true, redirectUrl: `https://checkout.${provider}.sandbox/${order.id}` };
  }

  if (provider === 'stripe') {
    const params = new URLSearchParams({
      amount: String(order.total), currency: 'aed',
      'automatic_payment_methods[enabled]': 'true', 'metadata[order_id]': String(order.id)
    });
    const r = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST', headers: { authorization: `Bearer ${cfg.sk}`, 'content-type': 'application/x-www-form-urlencoded' }, body: params
    });
    const d = await r.json();
    if (!r.ok) throw new Error('stripe: ' + (d.error?.message || r.status));
    return { provider_ref: d.id, clientSecret: d.client_secret, publishableKey: cfg.pk };
  }

  if (provider === 'tabby') {
    const d = await postJSON('https://api.tabby.ai/api/v2/checkout', {
      payment: {
        amount: fmt(order.total), currency: 'AED',
        buyer: { email: customer.email, phone: customer.phone, name: customer.name },
        order: { reference_id: String(order.id) }
      },
      lang: 'en', merchant_code: cfg.merchant,
      merchant_urls: { success: urls.success, cancel: urls.cancel, failure: urls.failure }
    }, { authorization: `Bearer ${cfg.pk}` });
    const web = d.configuration?.available_products?.installments?.[0]?.web_url || d.web_url;
    return { provider_ref: d.payment?.id || d.id, redirectUrl: web };
  }

  if (provider === 'tamara') {
    const base = mode === 'live' ? 'https://api.tamara.co' : 'https://api-sandbox.tamara.co';
    const d = await postJSON(`${base}/v2/checkout`, {
      total_amount: { amount: fmt(order.total), currency: 'AED' },
      order_reference_id: String(order.id), payment_type: 'PAY_BY_INSTALMENTS', instalments: 3, locale: 'en_US',
      consumer: { first_name: customer.name, phone_number: customer.phone, email: customer.email },
      merchant_url: { success: urls.success, cancel: urls.cancel, failure: urls.failure, notification: urls.notification }
    }, { authorization: `Bearer ${cfg.token}` });
    return { provider_ref: d.order_id, redirectUrl: d.checkout_url };
  }
  throw new Error('unknown provider ' + provider);
}

/* ---------------- verify an inbound webhook ---------------- */
export function verifyWebhook(provider, req, cfg = {}) {
  const b = req.body || {};
  const secret = cfg.whsec || cfg.notif || cfg.sk || cfg.token;

  if (!secret) {                        // sandbox: accept signed test events
    if (!b.event_id || !b.order_id || !b.status) return { ok: false };
    return { ok: true, event: { id: String(b.event_id), orderId: Number(b.order_id), providerStatus: String(b.status), ref: b.payment_ref || null } };
  }

  if (provider === 'stripe') {
    if (!verifyStripeSig(req.rawBody, req.headers['stripe-signature'] || '', cfg.whsec)) return { ok: false };
    const obj = b.data?.object || {};
    const ps = b.type === 'payment_intent.succeeded' ? 'succeeded' : b.type === 'payment_intent.payment_failed' ? 'failed' : b.type;
    return { ok: true, event: { id: b.id, orderId: Number(obj.metadata?.order_id), providerStatus: ps, ref: obj.id } };
  }
  if (provider === 'tabby') {
    if (cfg.whsec && !hmacOk(req.rawBody, req.headers['x-tabby-signature'] || '', cfg.whsec)) return { ok: false };
    return { ok: true, event: { id: b.id || b.payment?.id, orderId: Number(b.order?.reference_id || b.reference_id), providerStatus: b.status, ref: b.id } };
  }
  if (provider === 'tamara') {
    const tok = req.headers['tamara-token'] || b.token;
    if (cfg.notif && tok && tok !== cfg.notif) return { ok: false };
    return { ok: true, event: { id: `${b.order_id}_${b.order_status}`, orderId: Number(b.order_reference_id || b.order_id), providerStatus: b.order_status, ref: b.order_id } };
  }
  return { ok: false };
}

export function mapStatus(_provider, providerStatus) {
  const m = {
    succeeded: 'captured', paid: 'captured', captured: 'captured', closed: 'captured', fully_captured: 'captured',
    authorized: 'authorized', authorised: 'authorized', approved: 'authorized', new: 'requires_action',
    failed: 'failed', declined: 'failed', rejected: 'failed', expired: 'failed',
    canceled: 'cancelled', cancelled: 'cancelled', refunded: 'refunded', partially_refunded: 'refunded'
  };
  return m[String(providerStatus).toLowerCase()] || 'failed';
}

/* ---------------- signature helpers ---------------- */
function verifyStripeSig(payload, header, secret) {
  try {
    const parts = Object.fromEntries(header.split(',').map(p => p.split('=')));
    const expected = crypto.createHmac('sha256', secret).update(`${parts.t}.${payload}`).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1 || ''));
  } catch { return false; }
}
function hmacOk(payload, sig, secret) {
  try {
    const e = crypto.createHmac('sha256', secret).update(payload || '').digest('hex');
    return crypto.timingSafeEqual(Buffer.from(e), Buffer.from(sig));
  } catch { return false; }
}
