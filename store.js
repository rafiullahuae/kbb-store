// store.js — shared rules used by every endpoint, so the logic can't drift.
// Amounts are integer FILS (AED x100) everywhere server-side.

export const EXCLUDE = new Set(['cancelled', 'failed', 'refunded', 'tamara_failed']);
export const money = fils => 'AED ' + Math.round(fils / 100).toLocaleString();

export const SLABEL = {
  pending: 'Pending payment', processing: 'Processing', onhold: 'On hold',
  completed: 'Completed', cancelled: 'Cancelled', refunded: 'Refunded',
  failed: 'Failed', tamara_failed: 'Tamara Payment Failed'
};

// internal payment.status -> orders.status
export const PAYMENT_TO_ORDER = {
  created: 'pending', requires_action: 'pending', authorized: 'processing',
  captured: 'processing', failed: 'failed', cancelled: 'cancelled', refunded: 'refunded'
};

export function spent(orders) {
  return orders.filter(o => !EXCLUDE.has(o.status)).reduce((a, o) => a + o.total, 0);
}
export function tags(orders) {
  const t = [];
  const s = spent(orders), n = orders.length;
  if (s >= 30000) t.push('vip');          // AED 300 lifetime
  if (n >= 2) t.push('repeat'); else t.push('new');
  return t;
}
export function deliveryFee(subtotal, settings) {
  const free = Number(settings.free_ship || 199) * 100;
  return subtotal >= free ? 0 : Number(settings.ship_rate || 15) * 100;
}
export function codFee(method, settings) {
  return method === 'cod' ? Number(settings.cod_fee || 10) * 100 : 0;
}
