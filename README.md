# KBB Server — store API

Real Node/Express + SQLite backend behind the admin screens and checkout. One dataset; every screen is a query over it (see `KBB-STORE-DATA-MODEL.md`). Amounts are stored as integer **fils** (AED ×100).

## Run

```bash
npm install        # installs express
npm start          # http://localhost:3000   (needs Node >= 22.5 for built-in node:sqlite)
```

First run creates `kbb.db` and seeds sample customers/orders/payments/settings.

## Routes

| Method | Path | Purpose |
|---|---|---|
| GET  | /api/orders?status=&q= | Orders list |
| GET  | /api/orders/:id | Order + items + payment + customer |
| PATCH| /api/orders/:id `{status}` | Change status — propagates to Customers & Payments |
| GET  | /api/customers?segment=&q= | Customers with derived lifetime/tags |
| GET  | /api/customers/:id | Customer + order history |
| GET  | /api/payments?status= | Transactions |
| GET/PUT | /api/settings | Business Details registry |
| PUT  | /api/payment-providers/:id | Save one gateway (behind the admin yes/no) |
| POST | /api/checkout/session | Create order + payment, open provider session |
| POST | /api/payments/:provider/webhook | Provider → KBB; only this marks an order paid |

## Try it

Create an order:
```bash
curl -X POST localhost:3000/api/checkout/session -H 'content-type: application/json' -d '{
  "customer": {"name":"Test User","email":"test@example.com","phone":"+971 50 000 0000","emirate":"Dubai","address":"JLT, Apt 1","whatsapp_optin":true},
  "items": [{"name":"Snail 96 Essence","brand":"COSRX","qty":2,"unit_price":79}],
  "method": "tabby"
}'
```

Then simulate the provider confirming payment (sandbox webhook):
```bash
curl -X POST localhost:3000/api/payments/tabby/webhook -H 'content-type: application/json' -d '{
  "event_id":"evt_test_1","order_id":31325,"status":"captured","payment_ref":"tabby_live_ref"
}'
```
The order flips `pending → processing` and gets an invoice number. Re-send the same `event_id` → it is ignored (idempotent). Check `GET /api/orders/31325`.

## Wiring the previews
Swap each admin screen's `let ORDERS=[…]` / `CUST=[…]` / `TX=[…]` for a `fetch()` to the matching GET route above. Point the checkout "Place order" button at `POST /api/checkout/session`.

## Not yet real (sandbox stubs in `providers.js`)
- Real Stripe/Tabby/Tamara session creation + **signature verification** on webhooks.
- Stock decrement and WhatsApp `order.paid` (§7l) on capture (marked `TODO`).
- Secret encryption at rest, reconciliation cron — see `KBB-PAYMENTS-BACKEND-SPEC.md`.

## Product catalog (real data)

The catalog ships in **`products.json`** (18 products, imported from the WooCommerce export
`wc-product-export-30-6-2026`). On boot, `db.js` loads it into the `products` table and
re-imports automatically whenever `products.json` changes (tracked by a stored signature).

Each product carries: `wc_id, slug, name, brand, category, collections[], price (fils),
sale_price (fils), sku, in_stock, stock, featured, position, images[], image, short_description,
description, custom_tabs[], labels[] (derived), concerns[], rating, reviews`.

To refresh the catalog later: regenerate `products.json` from a new export and restart — the
server detects the change and re-imports. `GET /api/products` and `GET /api/products/:slug`
return the full shape (with `price_aed` / `sale_aed` convenience fields).
