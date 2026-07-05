// server.js — KBB store API. Run: npm install && npm start  (needs Node >= 22.5)
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from './db.js';
import * as store from './store.js';
import * as providers from './providers.js';
import * as whatsapp from './whatsapp.js';
import { renderDoc, BASE_CSS, HYDRATE_JS } from './renderer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MEDIA_DIR = path.join(__dirname, 'media');
if (!fs.existsSync(MEDIA_DIR)) fs.mkdirSync(MEDIA_DIR, { recursive: true });

const app = express();
app.use(express.json({ limit: '30mb', verify: (req, _res, buf) => { req.rawBody = buf.toString('utf8'); } }));
app.use('/media', express.static(MEDIA_DIR, { maxAge: '7d' }));
app.use((req, res, next) => {                 // allow the storefront/admin pages to call the API
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,OPTIONS');
  res.set('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

const settings = () =>
  Object.fromEntries(db.prepare('SELECT key,value FROM store_settings').all().map(r => [r.key, r.value]));
const customer = id => db.prepare('SELECT * FROM customers WHERE id=?').get(id);
const ordersOf = cid => db.prepare('SELECT * FROM orders WHERE customer_id=? ORDER BY id DESC').all(cid);
const itemsOf = oid => db.prepare('SELECT * FROM order_items WHERE order_id=?').all(oid);
const latestPayment = oid => db.prepare('SELECT * FROM payments WHERE order_id=? ORDER BY created_at DESC').get(oid);
function decrementStock(orderId) {
  const items = db.prepare('SELECT product_id, qty FROM order_items WHERE order_id=?').all(orderId);
  const dec = db.prepare('UPDATE products SET stock = MAX(0, COALESCE(stock,0) - ?) WHERE id=? AND stock IS NOT NULL');
  const oos = db.prepare('UPDATE products SET in_stock=0 WHERE id=? AND stock IS NOT NULL AND stock<=0');
  for (const it of items) if (it.product_id) { dec.run(it.qty, it.product_id); oos.run(it.product_id); }
}
const J = (s, d = []) => { try { return JSON.parse(s || JSON.stringify(d)); } catch (e) { return d; } };
const reviewSummary = slug => {
  const rows = db.prepare("SELECT rating FROM reviews WHERE product_slug=? AND status='approved'").all(slug);
  const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  if (!rows.length) return { count: 0, avg: 0, dist };
  let sum = 0;
  for (const r of rows) { dist[r.rating] = (dist[r.rating] || 0) + 1; sum += r.rating; }
  return { count: rows.length, avg: Math.round((sum / rows.length) * 10) / 10, dist };
};
const prodOut = p => {
  const o = {
    ...p,
    concerns: (p.concerns || '').split(',').filter(Boolean),
    labels: J(p.labels_json),
    collections: J(p.collections_json),
    images: J(p.images_json),
    custom_tabs: J(p.custom_tabs_json),
    price_aed: Math.round(p.price / 100),
    sale_aed: (p.sale_price != null ? Math.round(p.sale_price / 100) : null),
    variants: J(p.variants_json).map(v => ({
      ...v,
      price_aed: (v.price != null ? Math.round(v.price / 100) : null),
      sale_aed: (v.sale_price != null ? Math.round(v.sale_price / 100) : null)
    })),
    variant_axis: p.variant_axis || ''
  };
  const rs = reviewSummary(p.slug);
  if (rs.count) { o.rating = rs.avg; o.reviews = rs.count; }   // live rating from approved reviews
  o.rating_dist = rs.dist;
  delete o.labels_json; delete o.collections_json; delete o.images_json; delete o.custom_tabs_json; delete o.variants_json;
  return o;
};

function decorateOrder(o) {
  const c = customer(o.customer_id) || {};
  const p = latestPayment(o.id) || {};
  return { ...o, customer_name: c.name, customer_email: c.email, customer_phone: c.phone, payment_method: p.provider, payment_status: p.status };
}

/* ---------------- READS (screens consume these) ---------------- */
app.get('/api/orders', (req, res) => {
  const { status, q } = req.query;
  let rows = db.prepare('SELECT * FROM orders ORDER BY id DESC').all().map(o => ({ ...decorateOrder(o), items: itemsOf(o.id) }));
  if (status && status !== 'all') rows = rows.filter(o => o.status === status);
  if (q) { const s = String(q).toLowerCase(); rows = rows.filter(o => String(o.id).includes(s) || (o.customer_name || '').toLowerCase().includes(s)); }
  res.json(rows);
});
app.get('/api/orders/:id', (req, res) => {
  const o = db.prepare('SELECT * FROM orders WHERE id=?').get(Number(req.params.id));
  if (!o) return res.status(404).json({ error: 'not found' });
  res.json({ ...decorateOrder(o), items: itemsOf(o.id), payment: latestPayment(o.id), customer: customer(o.customer_id) });
});
app.get('/api/customers', (req, res) => {
  const { segment, q } = req.query;
  let rows = db.prepare('SELECT * FROM customers ORDER BY id').all().map(c => {
    const os = ordersOf(c.id);
    return { ...c, orders_count: os.length, lifetime: store.spent(os), tags: store.tags(os), last_order: os[0] || null };
  });
  if (segment === 'vip') rows = rows.filter(c => c.tags.includes('vip'));
  else if (segment === 'repeat') rows = rows.filter(c => c.tags.includes('repeat'));
  else if (segment === 'new') rows = rows.filter(c => c.tags.includes('new'));
  else if (segment === 'wa') rows = rows.filter(c => c.whatsapp_optin);
  if (q) { const s = String(q).toLowerCase(); rows = rows.filter(c => (c.name + ' ' + c.email + ' ' + c.phone).toLowerCase().includes(s)); }
  res.json(rows);
});
app.get('/api/customers/:id', (req, res) => {
  const c = customer(Number(req.params.id));
  if (!c) return res.status(404).json({ error: 'not found' });
  const os = ordersOf(c.id);
  res.json({ ...c, orders: os, orders_count: os.length, lifetime: store.spent(os), tags: store.tags(os) });
});
app.get('/api/payments', (req, res) => {
  const { status } = req.query;
  let rows = db.prepare('SELECT * FROM payments ORDER BY created_at DESC').all();
  if (status) rows = rows.filter(p => p.status === status);
  res.json(rows);
});
app.get('/api/products', (req, res) => {
  const { category, brand, concern, q } = req.query;
  let rows = db.prepare("SELECT * FROM products WHERE status='active' ORDER BY id").all().map(prodOut);
  if (category) rows = rows.filter(p => p.category.toLowerCase() === String(category).toLowerCase());
  if (brand) rows = rows.filter(p => p.brand.toLowerCase() === String(brand).toLowerCase());
  if (concern) rows = rows.filter(p => p.concerns.some(c => c.toLowerCase() === String(concern).toLowerCase()));
  if (q) { const s = String(q).toLowerCase(); rows = rows.filter(p => (p.name + ' ' + p.brand).toLowerCase().includes(s)); }
  res.json(rows);
});
app.get('/api/products/:slug', (req, res) => {
  const r = db.prepare('SELECT * FROM products WHERE slug=?').get(req.params.slug);
  if (!r) return res.status(404).json({ error: 'not found' });
  res.json(prodOut(r));
});
app.get('/api/products/:slug/reviews', (req, res) => {
  const { sort } = req.query;
  const order = sort === 'rating' ? 'rating DESC, likes DESC'
    : sort === 'likes' ? 'likes DESC, datetime(created_at) DESC'
    : 'datetime(created_at) DESC';
  const rows = db.prepare(`SELECT id,author,rating,title,body,verified,likes,reply,created_at FROM reviews WHERE product_slug=? AND status='approved' ORDER BY ${order}`).all(req.params.slug);
  res.json({ summary: reviewSummary(req.params.slug), reviews: rows });
});
app.post('/api/products/:slug/reviews', (req, res) => {
  const { author, rating, title, body } = req.body || {};
  if (!author || !body) return res.status(400).json({ error: 'author and body are required' });
  const rt = Math.max(1, Math.min(5, parseInt(rating, 10) || 5));
  const info = db.prepare(`INSERT INTO reviews(product_slug,author,rating,title,body,verified,likes,status,created_at)
    VALUES(?,?,?,?,?,0,0,'pending',?)`)
    .run(req.params.slug, String(author).slice(0, 60), rt, String(title || '').slice(0, 120), String(body).slice(0, 2000), new Date().toISOString());
  res.json({ ok: true, id: info.lastInsertRowid, status: 'pending' });
});

// ---- admin: review moderation ----
app.get('/api/reviews', (req, res) => {
  const { status } = req.query;
  const where = status && status !== 'all' ? 'WHERE r.status=?' : '';
  const rows = db.prepare(`SELECT r.*, p.name AS product_name, p.category AS product_category FROM reviews r
    LEFT JOIN products p ON p.slug=r.product_slug ${where} ORDER BY datetime(r.created_at) DESC`)
    .all(...(where ? [status] : []));
  const counts = db.prepare('SELECT status, COUNT(*) c FROM reviews GROUP BY status').all()
    .reduce((a, x) => (a[x.status] = x.c, a), {});
  counts.all = db.prepare('SELECT COUNT(*) c FROM reviews').get().c;
  res.json({ reviews: rows, counts });
});
app.patch('/api/reviews/:id', (req, res) => {
  const allow = ['status', 'title', 'body', 'author', 'rating', 'verified', 'likes', 'reply'];
  const sets = [], vals = [];
  for (const f of allow) if (req.body && f in req.body) { sets.push(`${f}=?`); vals.push(req.body[f]); }
  if (!sets.length) return res.status(400).json({ error: 'no updatable fields' });
  vals.push(req.params.id);
  db.prepare(`UPDATE reviews SET ${sets.join(',')} WHERE id=?`).run(...vals);
  res.json({ ok: true, review: db.prepare('SELECT * FROM reviews WHERE id=?').get(req.params.id) });
});
app.post('/api/reviews/bulk', (req, res) => {
  const { ids, action } = req.body || {};
  if (!Array.isArray(ids) || !ids.length || !action) return res.status(400).json({ error: 'ids and action required' });
  const ph = ids.map(() => '?').join(',');
  const run = sql => db.prepare(sql).run(...ids);
  const M = {
    approve: `UPDATE reviews SET status='approved' WHERE id IN (${ph})`,
    unapprove: `UPDATE reviews SET status='pending' WHERE id IN (${ph})`,
    verify: `UPDATE reviews SET verified=1 WHERE id IN (${ph})`,
    unverify: `UPDATE reviews SET verified=0 WHERE id IN (${ph})`,
    delete: `DELETE FROM reviews WHERE id IN (${ph})`
  };
  if (!M[action]) return res.status(400).json({ error: 'unknown action' });
  run(M[action]);
  res.json({ ok: true, affected: ids.length });
});
app.delete('/api/reviews/:id', (req, res) => {
  db.prepare('DELETE FROM reviews WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});
// admin: bulk-create reviews (Bulk Add screen)
app.post('/api/reviews/bulk-create', (req, res) => {
  const { product_slug, status, reviews } = req.body || {};
  if (!Array.isArray(reviews) || !reviews.length) return res.status(400).json({ error: 'reviews[] required' });
  const st = status === 'pending' ? 'pending' : 'approved';
  const ins = db.prepare(`INSERT INTO reviews(product_slug,author,rating,title,body,verified,likes,status,created_at)
    VALUES(?,?,?,?,?,?,?,?,?)`);
  let n = 0;
  db.exec('BEGIN');
  try {
    for (const r of reviews) {
      const rt = Math.max(1, Math.min(5, parseInt(r.rating, 10) || 5));
      ins.run(product_slug || '', String(r.author || 'Anonymous').slice(0, 60), rt,
        String(r.title || '').slice(0, 120), String(r.body || '').slice(0, 2000),
        r.verified ? 1 : 0, Math.max(0, parseInt(r.likes, 10) || 0), st,
        r.created_at || new Date().toISOString());
      n++;
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); return res.status(500).json({ error: 'insert failed' }); }
  res.json({ ok: true, created: n });
});
// admin: bulk-assign random likes within a range (Bulk Likes screen)
app.post('/api/reviews/bulk-likes', (req, res) => {
  const { ids, min, max } = req.body || {};
  const lo = Math.max(0, parseInt(min, 10) || 0), hi = Math.max(lo, parseInt(max, 10) || lo);
  if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ error: 'ids[] required' });
  const upd = db.prepare('UPDATE reviews SET likes=? WHERE id=?');
  db.exec('BEGIN');
  try { for (const id of ids) upd.run(lo + Math.floor(Math.random() * (hi - lo + 1)), id); db.exec('COMMIT'); }
  catch (e) { db.exec('ROLLBACK'); return res.status(500).json({ error: 'update failed' }); }
  res.json({ ok: true, affected: ids.length });
});
// ---- Skin Quiz: lead engine ----
const quizOut = q => ({
  ...q,
  concerns: JSON.parse(q.concerns || '[]'),
  recommended_routines: JSON.parse(q.recommended_routines || '[]'),
  utm: JSON.parse(q.utm || '{}'),
  expert_requested: !!q.expert_requested,
  consent: !!q.consent
});
app.post('/api/quiz', (req, res) => {
  const b = req.body || {};
  if (b.hp) return res.json({ ok: true, id: 0 });                       // honeypot: silently accept, store nothing
  const c = b.contact || {}, a = b.answers || {}, now = new Date().toISOString();
  const info = db.prepare(`INSERT INTO quiz_submissions
    (created_at,status,skin_type,concerns,age,routine_depth,budget,name,phone,email,recommended_routines,source_url,utm,consent,consent_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    now, 'new', b.skinType || '', JSON.stringify(b.concerns || []), a.age || b.age || '',
    a.routineDepth || b.routineDepth || '', a.budget || b.budget || '',
    c.name || '', c.phone || '', c.email || '', JSON.stringify(b.recommendedRoutines || []),
    b.source_url || '', JSON.stringify(b.utm || {}), b.consent ? 1 : 0, b.consent ? now : null);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.post('/api/quiz/:id/expert-request', (req, res) => {
  const id = req.params.id, msg = (req.body || {}).message || '';
  const q = db.prepare('SELECT * FROM quiz_submissions WHERE id=?').get(id);
  if (!q) return res.status(404).json({ error: 'not found' });
  const now = new Date().toISOString();
  db.prepare("UPDATE quiz_submissions SET expert_requested=1, expert_message=?, expert_requested_at=?, status=CASE WHEN status='new' THEN 'contacted' ELSE status END WHERE id=?").run(msg, now, id);
  try { whatsapp.notify('quiz.expert_request', { lead: quizOut(db.prepare('SELECT * FROM quiz_submissions WHERE id=?').get(id)), settings: settings() }); } catch (e) {}
  res.json({ ok: true });
});
app.get('/api/quiz', (req, res) => {
  const { status, expert, concern, skin_type, q: search } = req.query;
  const where = [], vals = [];
  if (status && status !== 'all') { where.push('status=?'); vals.push(status); }
  if (expert === '1') where.push('expert_requested=1');
  if (skin_type) { where.push('skin_type=?'); vals.push(skin_type); }
  if (concern) { where.push('concerns LIKE ?'); vals.push('%' + concern + '%'); }
  if (search) { where.push('(name LIKE ? OR phone LIKE ? OR email LIKE ?)'); vals.push('%' + search + '%', '%' + search + '%', '%' + search + '%'); }
  const sql = 'SELECT * FROM quiz_submissions' + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY id DESC';
  const leads = db.prepare(sql).all(...vals).map(quizOut);
  const counts = {
    all: db.prepare('SELECT COUNT(*) c FROM quiz_submissions').get().c,
    expert: db.prepare('SELECT COUNT(*) c FROM quiz_submissions WHERE expert_requested=1').get().c,
    new: db.prepare("SELECT COUNT(*) c FROM quiz_submissions WHERE status='new'").get().c
  };
  res.json({ leads, counts });
});
app.get('/api/quiz/export', (_req, res) => {
  const rows = db.prepare('SELECT * FROM quiz_submissions ORDER BY id DESC').all();
  const cols = ['id', 'created_at', 'status', 'skin_type', 'concerns', 'age', 'routine_depth', 'budget', 'name', 'phone', 'email', 'expert_requested', 'expert_message', 'assigned_to', 'admin_notes'];
  const esc = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const csv = [cols.join(',')].concat(rows.map(r => cols.map(c => esc(r[c])).join(','))).join('\n');
  res.type('text/csv').set('Content-Disposition', 'attachment; filename="quiz-leads.csv"').send(csv);
});
app.get('/api/quiz/:id', (req, res) => {
  const q = db.prepare('SELECT * FROM quiz_submissions WHERE id=?').get(req.params.id);
  if (!q) return res.status(404).json({ error: 'not found' });
  res.json(quizOut(q));
});
app.patch('/api/quiz/:id', (req, res) => {
  const allow = ['status', 'admin_notes', 'assigned_to'];
  const sets = [], vals = [];
  for (const f of allow) if (req.body && f in req.body) { sets.push(`${f}=?`); vals.push(req.body[f]); }
  if (!sets.length) return res.status(400).json({ error: 'no fields' });
  vals.push(req.params.id);
  db.prepare(`UPDATE quiz_submissions SET ${sets.join(',')} WHERE id=?`).run(...vals);
  res.json({ ok: true, lead: quizOut(db.prepare('SELECT * FROM quiz_submissions WHERE id=?').get(req.params.id)) });
});

// ---- Blog / Posts ----
const mkSlug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
app.get('/api/posts', (req, res) => {
  const admin = req.query.all === '1';
  const rows = db.prepare('SELECT id,slug,title,excerpt,cover,tag,author,status,created_at,updated_at FROM posts' + (admin ? '' : " WHERE status='published'") + ' ORDER BY created_at DESC').all();
  res.json(rows);
});
app.get('/api/posts/:slug', (req, res) => {
  const p = db.prepare('SELECT * FROM posts WHERE slug=?').get(req.params.slug) || db.prepare('SELECT * FROM posts WHERE id=?').get(req.params.slug);
  if (!p) return res.status(404).json({ error: 'not found' });
  res.json(p);
});
app.post('/api/posts', (req, res) => {
  const b = req.body || {}, now = new Date().toISOString();
  let slug = mkSlug(b.slug || b.title);
  if (!slug) return res.status(400).json({ error: 'title required' });
  const base = slug; let k = 2;
  while (db.prepare('SELECT 1 FROM posts WHERE slug=?').get(slug)) slug = base + '-' + (k++);
  const info = db.prepare('INSERT INTO posts(slug,title,excerpt,body,cover,tag,author,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
    .run(slug, b.title || 'Untitled', b.excerpt || '', b.body || '', b.cover || '', b.tag || '', b.author || 'K-Beauty Bliss', b.status || 'draft', now, now);
  res.json({ ok: true, id: info.lastInsertRowid, slug });
});
app.patch('/api/posts/:id', (req, res) => {
  const allow = ['title', 'excerpt', 'body', 'cover', 'tag', 'author', 'status', 'slug'];
  const sets = [], vals = [];
  for (const f of allow) if (req.body && f in req.body) { sets.push(`${f}=?`); vals.push(f === 'slug' ? mkSlug(req.body[f]) : req.body[f]); }
  if (!sets.length) return res.status(400).json({ error: 'no fields' });
  sets.push('updated_at=?'); vals.push(new Date().toISOString());
  vals.push(req.params.id);
  db.prepare(`UPDATE posts SET ${sets.join(',')} WHERE id=?`).run(...vals);
  res.json({ ok: true, post: db.prepare('SELECT * FROM posts WHERE id=?').get(req.params.id) });
});
app.delete('/api/posts/:id', (req, res) => {
  db.prepare('DELETE FROM posts WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ---- Page Builder: Pages / Blocks / Templates ----
function jparse(s, d) { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } }

// Pages
app.get('/api/pages', (req, res) => {
  const admin = req.query.all === '1';
  const rows = db.prepare('SELECT id,slug,title,status,updated_at FROM pages' + (admin ? '' : " WHERE status='published'") + ' ORDER BY updated_at DESC').all();
  res.json(rows);
});
app.get('/api/pages/:slug', (req, res) => {
  const p = db.prepare('SELECT * FROM pages WHERE slug=?').get(req.params.slug) || db.prepare('SELECT * FROM pages WHERE id=?').get(req.params.slug);
  if (!p) return res.status(404).json({ error: 'not found' });
  res.json({ ...p, doc: jparse(p.doc_json, { root: [] }), seo: jparse(p.seo_json, {}) });
});
app.post('/api/pages', (req, res) => {
  const b = req.body || {}, now = new Date().toISOString();
  let slug = mkSlug(b.slug || b.title); if (!slug) return res.status(400).json({ error: 'title required' });
  const base = slug; let k = 2; while (db.prepare('SELECT 1 FROM pages WHERE slug=?').get(slug)) slug = base + '-' + (k++);
  const info = db.prepare('INSERT INTO pages(slug,title,doc_json,status,seo_json,css,header_part,footer_part,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
    .run(slug, b.title || 'Untitled', JSON.stringify(b.doc || { root: [] }), b.status || 'draft', JSON.stringify(b.seo || {}), b.css || '', b.header_part || null, b.footer_part || null, now, now);
  res.json({ ok: true, id: info.lastInsertRowid, slug });
});
app.patch('/api/pages/:id', (req, res) => {
  const b = req.body || {}, sets = [], vals = [];
  if ('title' in b) { sets.push('title=?'); vals.push(b.title); }
  if ('slug' in b) { sets.push('slug=?'); vals.push(mkSlug(b.slug)); }
  if ('doc' in b) { sets.push('doc_json=?'); vals.push(JSON.stringify(b.doc)); }
  if ('status' in b) { sets.push('status=?'); vals.push(b.status); }
  if ('seo' in b) { sets.push('seo_json=?'); vals.push(JSON.stringify(b.seo)); }
  if ('css' in b) { sets.push('css=?'); vals.push(b.css); }
  if ('header_part' in b) { sets.push('header_part=?'); vals.push(b.header_part || null); }
  if ('footer_part' in b) { sets.push('footer_part=?'); vals.push(b.footer_part || null); }
  if (!sets.length) return res.status(400).json({ error: 'no fields' });
  sets.push('updated_at=?'); vals.push(new Date().toISOString()); vals.push(req.params.id);
  db.prepare(`UPDATE pages SET ${sets.join(',')} WHERE id=?`).run(...vals);
  res.json({ ok: true });
});
app.delete('/api/pages/:id', (req, res) => { db.prepare('DELETE FROM pages WHERE id=?').run(req.params.id); res.json({ ok: true }); });

// Template Parts (Header / Footer site parts)
function resolvePart(type, override) {
  if (override === 'none') return null;
  if (override && override !== 'global') {
    const p = db.prepare('SELECT * FROM template_parts WHERE id=?').get(override);
    if (p) return p;
  }
  return db.prepare("SELECT * FROM template_parts WHERE type=? AND is_global=1 AND status='published' ORDER BY id LIMIT 1").get(type) || null;
}
app.get('/api/parts', (req, res) => {
  const t = req.query.type;
  const rows = t
    ? db.prepare('SELECT id,type,name,is_global,status,updated_at FROM template_parts WHERE type=? ORDER BY is_global DESC,updated_at DESC').all(t)
    : db.prepare('SELECT id,type,name,is_global,status,updated_at FROM template_parts ORDER BY type,updated_at DESC').all();
  res.json(rows);
});
app.get('/api/parts/resolve', (req, res) => {
  const type = req.query.type; const slug = req.query.page;
  let override = null;
  if (slug && slug !== 'new') { const pg = db.prepare('SELECT header_part,footer_part FROM pages WHERE slug=?').get(slug); if (pg) override = type === 'header' ? pg.header_part : pg.footer_part; }
  const p = resolvePart(type, override);
  res.json(p ? { id: p.id, type: p.type, name: p.name, is_global: p.is_global, doc: jparse(p.doc_json, { root: [] }) } : null);
});
app.get('/api/parts/:id', (req, res) => {
  const p = db.prepare('SELECT * FROM template_parts WHERE id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  res.json({ id: p.id, type: p.type, name: p.name, is_global: p.is_global, status: p.status, doc: jparse(p.doc_json, { root: [] }) });
});
app.post('/api/parts', (req, res) => {
  const b = req.body || {}, now = new Date().toISOString();
  const r = db.prepare('INSERT INTO template_parts(type,name,doc_json,is_global,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?)')
    .run(b.type || 'header', b.name || ('New ' + (b.type || 'part')), JSON.stringify(b.doc || { root: [] }), b.is_global ? 1 : 0, 'published', now, now);
  res.json({ ok: true, id: r.lastInsertRowid });
});
app.patch('/api/parts/:id', (req, res) => {
  const p = db.prepare('SELECT * FROM template_parts WHERE id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  const b = req.body || {};
  const doc = b.doc !== undefined ? JSON.stringify(b.doc) : p.doc_json;
  const name = b.name !== undefined ? b.name : p.name;
  const status = b.status !== undefined ? b.status : p.status;
  db.prepare('UPDATE template_parts SET name=?,doc_json=?,status=?,updated_at=? WHERE id=?').run(name, doc, status, new Date().toISOString(), req.params.id);
  if (b.is_global) {
    db.prepare('UPDATE template_parts SET is_global=0 WHERE type=?').run(p.type);
    db.prepare('UPDATE template_parts SET is_global=1 WHERE id=?').run(req.params.id);
  }
  res.json({ ok: true });
});
app.delete('/api/parts/:id', (req, res) => { db.prepare('DELETE FROM template_parts WHERE id=?').run(req.params.id); res.json({ ok: true }); });

// Blocks (reusable HTML Blocks)
app.get('/api/blocks', (req, res) => res.json(db.prepare('SELECT id,slug,name,updated_at FROM blocks ORDER BY updated_at DESC').all()));
app.get('/api/blocks/:slug', (req, res) => {
  const b = db.prepare('SELECT * FROM blocks WHERE slug=?').get(req.params.slug) || db.prepare('SELECT * FROM blocks WHERE id=?').get(req.params.slug);
  if (!b) return res.status(404).json({ error: 'not found' });
  res.json({ ...b, doc: jparse(b.doc_json, { root: [] }) });
});
app.post('/api/blocks', (req, res) => {
  const b = req.body || {}, now = new Date().toISOString();
  let slug = mkSlug(b.slug || b.name); if (!slug) return res.status(400).json({ error: 'name required' });
  const base = slug; let k = 2; while (db.prepare('SELECT 1 FROM blocks WHERE slug=?').get(slug)) slug = base + '-' + (k++);
  const info = db.prepare('INSERT INTO blocks(slug,name,doc_json,updated_at) VALUES(?,?,?,?)').run(slug, b.name || 'Block', JSON.stringify(b.doc || { root: [] }), now);
  res.json({ ok: true, id: info.lastInsertRowid, slug });
});
app.patch('/api/blocks/:id', (req, res) => {
  const b = req.body || {}, sets = [], vals = [];
  if ('name' in b) { sets.push('name=?'); vals.push(b.name); }
  if ('slug' in b) { sets.push('slug=?'); vals.push(mkSlug(b.slug)); }
  if ('doc' in b) { sets.push('doc_json=?'); vals.push(JSON.stringify(b.doc)); }
  if (!sets.length) return res.status(400).json({ error: 'no fields' });
  sets.push('updated_at=?'); vals.push(new Date().toISOString()); vals.push(req.params.id);
  db.prepare(`UPDATE blocks SET ${sets.join(',')} WHERE id=?`).run(...vals);
  res.json({ ok: true });
});
app.delete('/api/blocks/:id', (req, res) => { db.prepare('DELETE FROM blocks WHERE id=?').run(req.params.id); res.json({ ok: true }); });

// Saved templates (sections / theme parts / loop items)
app.get('/api/builder-templates', (req, res) => {
  const t = req.query.type;
  const rows = t ? db.prepare('SELECT id,name,type FROM builder_templates WHERE type=? ORDER BY id DESC').all(t)
    : db.prepare('SELECT id,name,type FROM builder_templates ORDER BY id DESC').all();
  res.json(rows);
});
app.post('/api/builder-templates', (req, res) => {
  const b = req.body || {};
  const info = db.prepare('INSERT INTO builder_templates(name,type,doc_json,created_at) VALUES(?,?,?,?)')
    .run(b.name || 'Template', b.type || 'section', JSON.stringify(b.doc || { root: [] }), new Date().toISOString());
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.get('/api/builder-templates/:id', (req, res) => {
  const t = db.prepare('SELECT * FROM builder_templates WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'not found' });
  res.json({ id: t.id, name: t.name, type: t.type, doc: jparse(t.doc_json, { root: [] }) });
});
app.delete('/api/builder-templates/:id', (req, res) => { db.prepare('DELETE FROM builder_templates WHERE id=?').run(req.params.id); res.json({ ok: true }); });

// ===== Media Library =====
const MIME_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'video/mp4': 'mp4', 'video/webm': 'webm', 'application/pdf': 'pdf' };
app.get('/api/media', (req, res) => {
  const q = (req.query.q || '').toString().toLowerCase();
  let rows = db.prepare('SELECT * FROM media ORDER BY id DESC').all();
  if (q) rows = rows.filter(r => (r.filename || '').toLowerCase().includes(q) || (r.alt || '').toLowerCase().includes(q));
  res.json(rows);
});
app.post('/api/media', (req, res) => {
  const b = req.body || {};
  const dataUrl = b.dataUrl || '';
  const m = /^data:([^;]+);base64,(.*)$/s.exec(dataUrl);
  if (!m) return res.status(400).json({ error: 'dataUrl (base64) required' });
  const mime = m[1]; const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 30 * 1024 * 1024) return res.status(413).json({ error: 'file too large (max 30MB)' });
  const ext = MIME_EXT[mime] || (b.filename && b.filename.includes('.') ? b.filename.split('.').pop() : 'bin');
  const safe = String(b.filename || 'file').replace(/\.[^.]+$/, '').replace(/[^a-z0-9-_]+/gi, '-').slice(0, 40).toLowerCase() || 'file';
  const name = `${safe}-${Date.now().toString(36)}.${ext}`;
  fs.writeFileSync(path.join(MEDIA_DIR, name), buf);
  const now = new Date().toISOString(); const url = '/media/' + name;
  const info = db.prepare('INSERT INTO media(filename,url,mime,size,alt,folder,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(b.filename || name, url, mime, buf.length, b.alt || '', b.folder || '', now);
  res.json(db.prepare('SELECT * FROM media WHERE id=?').get(info.lastInsertRowid));
});
app.patch('/api/media/:id', (req, res) => {
  const b = req.body || {}, sets = [], vals = [];
  if ('alt' in b) { sets.push('alt=?'); vals.push(b.alt); }
  if ('filename' in b) { sets.push('filename=?'); vals.push(b.filename); }
  if (!sets.length) return res.status(400).json({ error: 'no fields' });
  vals.push(req.params.id);
  db.prepare(`UPDATE media SET ${sets.join(',')} WHERE id=?`).run(...vals);
  res.json({ ok: true });
});
app.delete('/api/media/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM media WHERE id=?').get(req.params.id);
  if (row && row.url) { const fp = path.join(MEDIA_DIR, path.basename(row.url)); try { if (fs.existsSync(fp)) fs.unlinkSync(fp); } catch (e) {} }
  db.prepare('DELETE FROM media WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});


// Public render: GET /p/:slug -> full HTML page from the builder doc
function blocksMap() {
  const map = {};
  for (const b of db.prepare('SELECT slug,doc_json FROM blocks').all()) map[b.slug] = jparse(b.doc_json, { root: [] });
  return map;
}
app.get('/p/:slug', (req, res) => {
  const page = db.prepare("SELECT * FROM pages WHERE slug=? AND status='published'").get(req.params.slug);
  if (!page) return res.status(404).type('html').send('<h1>Page not found</h1>');
  const doc = jparse(page.doc_json, { root: [] });
  if (page.css) doc.settings = Object.assign({}, doc.settings, { css: (doc.settings && doc.settings.css || '') + '\n' + page.css });
  const bm = blocksMap();
  const out = renderDoc(doc, { blocks: bm });
  const hp = resolvePart('header', page.header_part);
  const fp = resolvePart('footer', page.footer_part);
  const hOut = hp ? renderDoc(jparse(hp.doc_json, { root: [] }), { blocks: bm }) : { html: '', css: '' };
  const fOut = fp ? renderDoc(jparse(fp.doc_json, { root: [] }), { blocks: bm }) : { html: '', css: '' };
  const seo = jparse(page.seo_json, {});
  const esc = s => String(s || '').replace(/"/g, '&quot;');
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>${esc(seo.title || page.title || 'K-Beauty Bliss')}</title>` +
    (seo.description ? `<meta name="description" content="${esc(seo.description)}">` : '') +
    `<link rel="canonical" href="https://kbeautybliss.com/p/${encodeURIComponent(page.slug)}">` +
    `<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">` +
    `<style>*{box-sizing:border-box}body{margin:0;font-family:'Poppins',system-ui,sans-serif;color:#2A2228;background:#fff}${BASE_CSS}${hOut.css}${out.css}${fOut.css}</style></head>` +
    `<body><div id="kbb-page-${esc(page.slug)}">` +
    (hOut.html ? `<header class="kbb-site-header">${hOut.html}</header>` : '') +
    `<main>${out.html}</main>` +
    (fOut.html ? `<footer class="kbb-site-footer">${fOut.html}</footer>` : '') +
    `</div><script>${HYDRATE_JS}</script></body></html>`;
  res.type('html').send(html);
});

app.get('/api/analytics', (req, res) => {
  const gran = req.query.granularity || 'month';
  const from = req.query.from ? new Date(req.query.from) : new Date('2024-01-01');
  const to = req.query.to ? new Date(req.query.to) : new Date();
  const keyOf = d => { const x = new Date(d);
    if (gran === 'day') return x.toISOString().slice(0, 10);
    if (gran === 'week') { const k = (x.getUTCDay() + 6) % 7; x.setUTCDate(x.getUTCDate() - k); return x.toISOString().slice(0, 10); }
    if (gran === 'year') return '' + x.getUTCFullYear();
    return x.toISOString().slice(0, 7);
  };
  const rows = db.prepare('SELECT * FROM orders').all().filter(o => { const d = new Date(o.created_at); return d >= from && d <= to; });
  const map = new Map(); let revenue = 0, orders = 0, refunds = 0; const byMethod = {}, byStatus = {};
  for (const o of rows) {
    const inc = !store.EXCLUDE.has(o.status);
    const k = keyOf(o.created_at);
    if (!map.has(k)) map.set(k, { bucket: k, revenue: 0, orders: 0 });
    const e = map.get(k);
    if (inc) { e.revenue += o.total; e.orders++; revenue += o.total; orders++; }
    if (o.status === 'refunded') refunds += o.total;
    byStatus[o.status] = (byStatus[o.status] || 0) + 1;
    const pm = (latestPayment(o.id) || {}).provider || 'card';
    if (inc) byMethod[pm] = (byMethod[pm] || 0) + o.total;
  }
  res.json({
    granularity: gran, from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10),
    totals: { revenue, orders, aov: orders ? Math.round(revenue / orders) : 0, refunds },
    series: [...map.values()].sort((a, b) => a.bucket < b.bucket ? -1 : 1), byMethod, byStatus
  });
});
app.get('/api/settings', (_req, res) => res.json(settings()));
app.put('/api/settings', (req, res) => {
  const up = db.prepare('INSERT INTO store_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
  for (const [k, v] of Object.entries(req.body || {})) up.run(k, String(v));
  res.json(settings());
});
app.put('/api/payment-providers/:id', (req, res) => {
  const { enabled, mode, config } = req.body || {};
  db.prepare('UPDATE payment_providers SET enabled=?, mode=?, config_json=? WHERE id=?')
    .run(enabled ? 1 : 0, mode || 'test', JSON.stringify(config || {}), req.params.id);
  res.json({ ok: true });
});

/* ---------------- the one mutation that propagates everywhere ---------------- */
app.patch('/api/orders/:id', async (req, res) => {
  const { status } = req.body || {};
  if (!store.SLABEL[status]) return res.status(400).json({ error: 'bad status' });
  const id = Number(req.params.id);
  db.prepare('UPDATE orders SET status=?, updated_at=? WHERE id=?').run(status, new Date().toISOString(), id);
  const ord = db.prepare('SELECT * FROM orders WHERE id=?').get(id);
  const cust = ord && customer(ord.customer_id);
  if (ord && cust) {
    if (status === 'completed') whatsapp.notify('order.completed', { order: ord, customer: cust, settings: settings() });
    else if (status === 'refunded') whatsapp.notify('order.refunded', { order: ord, customer: cust, settings: settings() });
  }
  res.json(decorateOrder(ord));
});

/* ---------------- checkout: create order + payment, open provider session ---------------- */
app.post('/api/checkout/session', async (req, res) => {
  const b = req.body || {}, c = b.customer || {}, items = b.items || [], method = b.method || 'card';
  if (!c.email || !items.length) return res.status(400).json({ error: 'email and items required' });
  const now = new Date().toISOString();

  let cust = db.prepare('SELECT * FROM customers WHERE email=?').get(c.email);     // returning customer = same account
  if (!cust) {
    const r = db.prepare(`INSERT INTO customers(name,email,phone,emirate,address,whatsapp_optin,created_at)
      VALUES(?,?,?,?,?,?,?)`).run(c.name || '', c.email, c.phone || '', c.emirate || '', c.address || '', c.whatsapp_optin ? 1 : 0, now);
    cust = db.prepare('SELECT * FROM customers WHERE id=?').get(r.lastInsertRowid);
  }

  const S = settings();
  const subtotal = items.reduce((a, i) => a + Math.round(i.unit_price * 100) * i.qty, 0); // unit_price given in AED
  const delivery = store.deliveryFee(subtotal, S);
  const cod = store.codFee(method, S);
  const total = subtotal + delivery + cod;
  const orderId = (db.prepare('SELECT MAX(id) m FROM orders').get().m || 31324) + 1;

  db.prepare(`INSERT INTO orders(id,customer_id,status,billing,shipping,ship_method,ship_via,origin,subtotal,delivery,cod_fee,total,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    orderId, cust.id, 'pending', c.address || '', c.address || '', 'standard',
    delivery ? 'Standard delivery' : 'Free shipping', b.origin || 'Direct', subtotal, delivery, cod, total, now, now);
  const ins = db.prepare('INSERT INTO order_items(order_id,product_id,name,brand,qty,unit_price) VALUES(?,?,?,?,?,?)');
  for (const i of items) ins.run(orderId, i.product_id || null, i.name || '', i.brand || '', i.qty, Math.round(i.unit_price * 100));

  const payId = 'pay_' + orderId + '_' + Date.now().toString(36);
  db.prepare(`INSERT INTO payments(id,order_id,provider,amount,currency,status,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?)`).run(payId, orderId, method, total, 'AED', 'created', now, now);

  const prov = db.prepare('SELECT * FROM payment_providers WHERE id=?').get(method) || {};
  const cfg = JSON.parse(prov.config_json || '{}');
  const SITE = process.env.KBB_SITE || 'https://kbeautybliss.com';
  const API = process.env.KBB_API || 'http://localhost:3000';
  const urls = {
    success: `${SITE}/checkout/return?order=${orderId}`, cancel: `${SITE}/checkout/cancel?order=${orderId}`,
    failure: `${SITE}/checkout/failed?order=${orderId}`, notification: `${API}/api/payments/${method}/webhook`
  };
  let session;
  try { session = await providers.createSession(method, { order: { id: orderId, total }, customer: cust, cfg, mode: prov.mode || 'test', urls, settings: S }); }
  catch (e) { session = { error: 'provider_unavailable', detail: String(e.message || e) }; }  // order stays pending
  if (method === 'cod') {                       // COD: no online capture, goes to fulfilment
    db.prepare('UPDATE orders SET status=? WHERE id=?').run('processing', orderId);
    db.prepare('UPDATE payments SET status=? WHERE id=?').run('authorized', payId);
    decrementStock(orderId);
  }
  res.json({ orderId, paymentId: payId, provider: method, total, total_display: store.money(total), session });
});

/* ---------------- webhook: only this can mark an order paid ---------------- */
app.post('/api/payments/:provider/webhook', async (req, res) => {
  const provider = req.params.provider;
  const prov = db.prepare('SELECT * FROM payment_providers WHERE id=?').get(provider) || {};
  const cfg = JSON.parse(prov.config_json || '{}');
  const v = providers.verifyWebhook(provider, req, cfg);
  if (!v.ok) return res.status(401).json({ error: 'bad signature' });

  if (db.prepare('SELECT id FROM payment_events WHERE id=?').get(v.event.id))
    return res.json({ ok: true, deduped: true });                 // idempotent: already processed

  const pay = latestPayment(v.event.orderId);
  if (!pay) return res.status(404).json({ error: 'no payment for order' });

  const internal = providers.mapStatus(provider, v.event.providerStatus);
  const now = new Date().toISOString();
  db.prepare('INSERT INTO payment_events(id,payment_id,type,received_at) VALUES(?,?,?,?)').run(v.event.id, pay.id, v.event.providerStatus, now);
  db.prepare('UPDATE payments SET status=?, provider_ref=?, updated_at=? WHERE id=?').run(internal, v.event.ref || pay.provider_ref, now, pay.id);

  let os = store.PAYMENT_TO_ORDER[internal] || 'pending';
  if (internal === 'failed' && provider === 'tamara') os = 'tamara_failed';
  if (internal === 'captured') {
    const ord = db.prepare('SELECT * FROM orders WHERE id=?').get(v.event.orderId);
    if (ord && !ord.invoice_no) db.prepare('UPDATE orders SET invoice_no=? WHERE id=?').run(v.event.orderId, v.event.orderId);
    const cust = ord && customer(ord.customer_id);
    if (ord && cust) whatsapp.notify('order.paid', { order: ord, customer: cust, settings: settings() });
    decrementStock(v.event.orderId);
  }
  db.prepare('UPDATE orders SET status=?, updated_at=? WHERE id=?').run(os, now, v.event.orderId);
  res.json({ ok: true, order: v.event.orderId, orderStatus: os, paymentStatus: internal });
});

app.get('/robots.txt', (_req, res) => {
  const site = 'https://' + String(settings().biz_website || 'kbeautybliss.com').replace(/^https?:\/\//, '').replace(/\/$/, '');
  res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
});
app.get('/sitemap.xml', (_req, res) => {
  const site = 'https://' + String(settings().biz_website || 'kbeautybliss.com').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const prods = db.prepare('SELECT slug FROM products WHERE slug IS NOT NULL').all();
  const cats = [...new Set(db.prepare('SELECT category FROM products WHERE category IS NOT NULL AND category<>?').all('').map(r => r.category))];
  const brands = [...new Set(db.prepare('SELECT brand FROM products WHERE brand IS NOT NULL AND brand<>?').all('').map(r => r.brand))];
  const urls = [];
  const add = (path, pr, freq = 'weekly') => urls.push(`  <url><loc>${site}${path}</loc><changefreq>${freq}</changefreq><priority>${pr}</priority></url>`);
  add('/', '1.0', 'daily');
  add('/shop', '0.9', 'daily');
  add('/skin-quiz', '0.7');
  add('/blog', '0.6', 'daily');
  db.prepare("SELECT slug FROM posts WHERE status='published'").all().forEach(p => add('/blog/' + encodeURIComponent(p.slug), '0.6'));
  db.prepare("SELECT slug FROM pages WHERE status='published'").all().forEach(p => add('/p/' + encodeURIComponent(p.slug), '0.7'));
  prods.forEach(p => add('/product/' + encodeURIComponent(p.slug), '0.8'));
  cats.forEach(c => add('/category/' + encodeURIComponent(c), '0.7'));
  brands.forEach(b => add('/brand/' + encodeURIComponent(b), '0.6'));
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
});

app.get('/', (_req, res) => res.type('text').send('KBB store API. See README.md for routes.'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`KBB API on http://localhost:${PORT}`));
