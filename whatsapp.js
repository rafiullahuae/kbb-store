// whatsapp.js — send order events to the separate "WhatsApp Marketing" tool (§7l contract).
// Best-effort: only when the customer opted in and the bridge is configured.
// Never throws into the request path.

const TEMPLATE = {
  'order.paid': 'order_confirmed',
  'order.completed': 'order_delivered',
  'order.refunded': 'order_refunded'
};

export async function notify(event, { order, customer, settings = {} }) {
  if (!customer?.whatsapp_optin || !customer.phone) return;
  const base = process.env.KBB_WA_API || settings.wa_api_base || settings.wa_phone_number_id;
  const token = process.env.KBB_WA_TOKEN || settings.wa_api_token || settings.wa_access_token;
  const template = TEMPLATE[event];
  if (!base || !token || !template) return;            // bridge not wired yet

  try {
    await fetch(base.replace(/\/$/, '') + '/messages/send', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({
        to: customer.phone,
        template,
        params: {
          name: (customer.name || '').split(' ')[0],
          order_id: order.id,
          total: (order.total / 100).toFixed(2) + ' AED'
        }
      })
    });
  } catch { /* WA is non-critical — swallow */ }
}
