// db.js — node:sqlite (built-in, Node >= 22.5). Creates schema and seeds once.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

export const db = new DatabaseSync('kbb.db');

db.exec(`
CREATE TABLE IF NOT EXISTS customers(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT UNIQUE, phone TEXT,
  emirate TEXT, address TEXT, whatsapp_optin INTEGER DEFAULT 0, created_at TEXT, notes TEXT);
CREATE TABLE IF NOT EXISTS orders(
  id INTEGER PRIMARY KEY, customer_id INTEGER, status TEXT, billing TEXT, shipping TEXT,
  ship_method TEXT, ship_via TEXT, origin TEXT, subtotal INTEGER, delivery INTEGER,
  cod_fee INTEGER, total INTEGER, invoice_no INTEGER, created_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS order_items(
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER, product_id INTEGER,
  name TEXT, brand TEXT, qty INTEGER, unit_price INTEGER);
CREATE TABLE IF NOT EXISTS payments(
  id TEXT PRIMARY KEY, order_id INTEGER, provider TEXT, provider_ref TEXT, amount INTEGER,
  currency TEXT, status TEXT, failure_code TEXT, created_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS payment_events(
  id TEXT PRIMARY KEY, payment_id TEXT, type TEXT, received_at TEXT);
CREATE TABLE IF NOT EXISTS store_settings(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS payment_providers(id TEXT PRIMARY KEY, enabled INTEGER, mode TEXT, config_json TEXT);
CREATE TABLE IF NOT EXISTS products(
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE, name TEXT, brand TEXT, category TEXT,
  concerns TEXT, price INTEGER, sale_price INTEGER, sku TEXT, stock INTEGER,
  rating REAL, reviews INTEGER, labels_json TEXT, image_grad TEXT, status TEXT DEFAULT 'active',
  wc_id INTEGER, collections_json TEXT, images_json TEXT, image TEXT,
  short_description TEXT, description TEXT, custom_tabs_json TEXT,
  featured INTEGER DEFAULT 0, position INTEGER DEFAULT 0, in_stock INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS reviews(
  id INTEGER PRIMARY KEY AUTOINCREMENT, product_slug TEXT, author TEXT, rating INTEGER,
  title TEXT, body TEXT, verified INTEGER DEFAULT 0, likes INTEGER DEFAULT 0,
  reply TEXT, status TEXT DEFAULT 'approved', created_at TEXT);
CREATE TABLE IF NOT EXISTS quiz_submissions(
  id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT, status TEXT DEFAULT 'new',
  skin_type TEXT, concerns TEXT, age TEXT, routine_depth TEXT, budget TEXT,
  name TEXT, phone TEXT, email TEXT, recommended_routines TEXT,
  expert_requested INTEGER DEFAULT 0, expert_message TEXT, expert_requested_at TEXT,
  source_url TEXT, utm TEXT, consent INTEGER DEFAULT 0, consent_at TEXT,
  admin_notes TEXT, assigned_to TEXT);
CREATE TABLE IF NOT EXISTS posts(
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE, title TEXT, excerpt TEXT,
  body TEXT, cover TEXT, tag TEXT, author TEXT DEFAULT 'K-Beauty Bliss',
  status TEXT DEFAULT 'published', created_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS pages(
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE, title TEXT,
  doc_json TEXT, status TEXT DEFAULT 'draft', seo_json TEXT, css TEXT,
  created_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS blocks(
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE, name TEXT,
  doc_json TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS builder_templates(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, type TEXT,
  doc_json TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS media(
  id INTEGER PRIMARY KEY AUTOINCREMENT, filename TEXT, url TEXT, mime TEXT,
  size INTEGER, alt TEXT DEFAULT '', folder TEXT DEFAULT '', created_at TEXT);
CREATE TABLE IF NOT EXISTS template_parts(
  id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT, name TEXT,
  doc_json TEXT, is_global INTEGER DEFAULT 0, status TEXT DEFAULT 'published',
  created_at TEXT, updated_at TEXT);
`);
for (const col of ['header_part TEXT', 'footer_part TEXT']) {
  try { db.exec(`ALTER TABLE pages ADD COLUMN ${col}`); } catch (e) { /* already present */ }
}

function seedOnce() {
  const n = db.prepare('SELECT COUNT(*) c FROM customers').get().c;
  if (n > 0) return;
  const now = new Date().toISOString();

  const cust = db.prepare(`INSERT INTO customers(name,email,phone,emirate,address,whatsapp_optin,created_at,notes)
    VALUES(?,?,?,?,?,?,?,?)`);
  const c1 = cust.run('Aisha Al Mansoori', 'aisha@kbb.ae', '+971 50 123 4567', 'Abu Dhabi', 'Al Reem Island, Villa 12', 1, now, 'Prefers fragrance-free SPF. VIP.').lastInsertRowid;
  const c2 = cust.run('Fatima Khan', 'fatima@kbb.ae', '+971 55 987 6543', 'Dubai', 'Marina Gate, Apt 802', 1, now, '').lastInsertRowid;
  const c3 = cust.run('Reem Yousef', 'reem@gmail.com', '+971 55 656 7878', 'Dubai', 'Arabian Ranches, Villa 9', 1, now, 'High AOV.').lastInsertRowid;

  const ord = db.prepare(`INSERT INTO orders(id,customer_id,status,billing,shipping,ship_method,ship_via,origin,subtotal,delivery,cod_fee,total,invoice_no,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const item = db.prepare(`INSERT INTO order_items(order_id,product_id,name,brand,qty,unit_price) VALUES(?,?,?,?,?,?)`);
  const pay = db.prepare(`INSERT INTO payments(id,order_id,provider,provider_ref,amount,currency,status,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?)`);

  // #31316 Aisha — completed, tabby
  ord.run(31316, c1, 'completed', 'Al Reem Island, Villa 12', 'Al Reem Island, Villa 12', 'standard', 'Free shipping', 'Organic: Google', 11000, 0, 0, 11000, 31316, now, now);
  item.run(31316, null, 'Relief Sun SPF50+', 'Beauty of Joseon', 2, 5500);
  pay.run('pay_31316', 31316, 'tabby', 'tabby_ref_31316', 11000, 'AED', 'captured', now, now);

  // #31319 Fatima — completed, tamara
  ord.run(31319, c2, 'completed', 'Marina Gate, Apt 802', 'Marina Gate, Apt 802', 'standard', 'Free shipping', 'Source: Facebook', 17800, 0, 0, 17800, 31319, now, now);
  item.run(31319, null, 'Heartleaf 77% Toner', 'Anua', 2, 8900);
  pay.run('pay_31319', 31319, 'tamara', 'tamara_ref_31319', 17800, 'AED', 'captured', now, now);

  // #31317 Reem — tamara payment failed
  ord.run(31317, c3, 'tamara_failed', 'Arabian Ranches, Villa 9', 'Arabian Ranches, Villa 9', 'standard', 'Free shipping', 'Source: Ig', 9900, 0, 0, 9900, null, now, now);
  item.run(31317, null, 'PDRN Pink Collagen Cream', 'Medicube', 1, 9900);
  pay.run('pay_31317', 31317, 'tamara', 'tamara_ref_31317', 9900, 'AED', 'failed', now, now);

  const set = db.prepare('INSERT INTO store_settings(key,value) VALUES(?,?)');
  Object.entries({
    biz_trade_name: 'K-Beauty Bliss', biz_legal_name: '', trn: '', vat_rate: '5',
    tax_treatment: 'Prices include 5% VAT', warehouse: '', courier: '',
    free_ship: '199', cod_fee: '10', ship_rate: '15', express_rate: '',
    inv_prefix: 'KBB-', inv_footer: 'Thank you for shopping with K-Beauty Bliss · kbeautybliss.com'
  }).forEach(([k, v]) => set.run(k, v));

  const prov = db.prepare('INSERT INTO payment_providers(id,enabled,mode,config_json) VALUES(?,?,?,?)');
  ['stripe', 'tabby', 'tamara', 'cod'].forEach(p => prov.run(p, 1, 'test', '{}'));

  console.log('Seeded sample data.');
}
seedOnce();

// defensive migration: add product columns if an older kbb.db already exists
const PRODUCT_COLS = [
  'sale_price INTEGER', 'rating REAL', 'reviews INTEGER', 'labels_json TEXT',
  'wc_id INTEGER', 'collections_json TEXT', 'images_json TEXT', 'image TEXT',
  'short_description TEXT', 'description TEXT', 'custom_tabs_json TEXT',
  'featured INTEGER DEFAULT 0', 'position INTEGER DEFAULT 0', 'in_stock INTEGER DEFAULT 1',
  'variants_json TEXT', 'variant_axis TEXT'
];
for (const col of PRODUCT_COLS) {
  try { db.exec(`ALTER TABLE products ADD COLUMN ${col}`); } catch (e) { /* already present */ }
}

// Import the real catalog from products.json (generated from the WooCommerce export).
// Re-imports automatically whenever products.json changes (tracked via a stored hash).
function seedProducts() {
  let catalog;
  try { catalog = JSON.parse(readFileSync(new URL('./products.json', import.meta.url), 'utf8')); }
  catch (e) { console.warn('products.json not found — skipping product import.'); return; }

  // skip if the catalog is already loaded and unchanged
  const sig = `${catalog.length}:${catalog.map(p => p.slug).join('|')}`;
  const prev = db.prepare("SELECT value FROM store_settings WHERE key='catalog_sig'").get();
  if (prev && prev.value === sig && db.prepare('SELECT COUNT(*) c FROM products').get().c === catalog.length) return;

  db.exec('DELETE FROM products');
  const p = db.prepare(`INSERT INTO products
    (slug,name,brand,category,concerns,price,sale_price,sku,stock,rating,reviews,labels_json,image_grad,status,
     wc_id,collections_json,images_json,image,short_description,description,custom_tabs_json,featured,position,in_stock,variants_json,variant_axis)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const r of catalog) {
    p.run(
      r.slug, r.name, r.brand, r.category, (r.concerns || []).join(','),
      r.price, r.sale_price ?? null, r.sku, r.stock ?? null, r.rating ?? 0, r.reviews ?? 0,
      JSON.stringify(r.labels || []), r.category, r.status || 'active',
      r.wc_id ?? null, JSON.stringify(r.collections || []), JSON.stringify(r.images || []),
      r.image || '', r.short_description || '', r.description || '',
      JSON.stringify(r.custom_tabs || []), r.featured ? 1 : 0, r.position ?? 0, r.in_stock ? 1 : 0,
      JSON.stringify(r.variants || []), r.variant_axis || ''
    );
  }
  db.prepare("INSERT INTO store_settings(key,value) VALUES('catalog_sig',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(sig);
  console.log(`Imported ${catalog.length} products from products.json.`);
}
seedProducts();

// Seed a realistic set of reviews per product (deterministic) so ratings are live.
function seedReviews() {
  const haveFor = new Set(db.prepare('SELECT DISTINCT product_slug s FROM reviews').all().map(r => r.s));
  const prods = db.prepare("SELECT slug, name FROM products WHERE status='active'").all().filter(p => !haveFor.has(p.slug));
  if (!prods.length) return;
  const NAMES = ['Aisha K.', 'Fatima R.', 'Noura A.', 'Sara M.', 'Layla H.', 'Mariam S.', 'Huda B.', 'Reem T.', 'Dana Q.', 'Salma W.', 'Yasmin F.', 'Amal N.'];
  const TITLES = ['Genuinely impressed', 'Worth every dirham', 'My new favourite', 'Does what it promises', 'Great for UAE weather', 'Fast results', 'Gentle and effective', 'Will repurchase'];
  const BODIES = [
    'Arrived quickly and the results were visible within a couple of weeks. Skin feels calmer and more even.',
    'Been using it daily and my skin looks noticeably brighter. Packaging is premium too.',
    'Perfect for the humidity here — lightweight and never greasy. Highly recommend.',
    'Was skeptical at first but this genuinely works. Ordered a second one already.',
    'Gentle enough for my sensitive skin, no irritation at all. Love it.',
    'Good value compared to what I paid before. Delivery to Abu Dhabi was fast.',
    'Texture is lovely and a little goes a long way. Five stars from me.',
    'Noticed a difference in firmness and glow. Exactly what I was hoping for.'
  ];
  // simple seeded PRNG for repeatable seeding
  let s = 20260701;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const ins = db.prepare(`INSERT INTO reviews(product_slug,author,rating,title,body,verified,likes,status,created_at) VALUES(?,?,?,?,?,?,?, 'approved', ?)`);
  const now = Date.now();
  for (const p of prods) {
    const n = 3 + Math.floor(rnd() * 8);            // 3–10 reviews each
    for (let i = 0; i < n; i++) {
      const rating = rnd() < 0.72 ? 5 : (rnd() < 0.7 ? 4 : 3);   // mostly 5, some 4, few 3
      const daysAgo = Math.floor(rnd() * 180);
      const created = new Date(now - daysAgo * 86400000).toISOString();
      ins.run(p.slug, pick(NAMES), rating, pick(TITLES), pick(BODIES), rnd() < 0.8 ? 1 : 0, Math.floor(rnd() * 40), created);
    }
  }
  console.log('Seeded reviews for', prods.length, 'products.');
}
seedReviews();

function seedPosts() {
  const n = db.prepare('SELECT COUNT(*) c FROM posts').get().c;
  if (n > 0) return;
  const now = new Date();
  const iso = d => new Date(now.getTime() - d * 86400000).toISOString();
  const POSTS = [
    { slug: 'ten-step-routine-simplified-uae-heat', title: 'The 10-step routine, simplified for UAE heat', tag: 'Routine', cover: 'linear-gradient(135deg,#FFF0F4,#FCE0E8)',
      excerpt: 'You don’t need ten bottles to glow in Dubai humidity. Here’s the lightweight version that actually works.',
      body: '<p>The famous Korean 10-step routine was never meant to be ten steps every single day — especially not in Gulf heat and humidity. The goal is a <b>flexible toolkit</b>, not a checklist.</p><h3>The non-negotiables</h3><p>Cleanse, hydrate, protect. A gentle low-pH cleanser in the morning, a hydrating toner, a lightweight moisturiser, and SPF are enough for most people in the UAE climate.</p><h3>When to add more</h3><p>Layer a targeted serum (vitamin C for tone, niacinamide for pores) a few times a week. Save richer creams and sleeping masks for the cooler, drier months or over-air-conditioned days.</p><p>Listen to your skin, keep it light, and never skip sunscreen.</p>' },
    { slug: 'centella-vs-cica-what-calms-skin', title: 'Centella vs. Cica: what actually calms skin', tag: 'Ingredients', cover: 'linear-gradient(135deg,#e6f7ef,#cdeede)',
      excerpt: 'They sound different but come from the same plant. Here’s what soothes redness — and what to look for on a label.',
      body: '<p>“Centella” and “Cica” are two names for ingredients derived from <i>Centella asiatica</i>, a herb long used to calm and repair skin.</p><h3>The actives that matter</h3><p>Look for madecassoside and asiaticoside on the label — these are the compounds linked to soothing redness and supporting the skin barrier.</p><h3>Who it’s for</h3><p>Sensitive, reactive, or post-blemish skin loves centella. It pairs beautifully with hydrating toners and is gentle enough for daily use.</p>' },
    { slug: 'why-korean-sunscreens-win-daily-wear', title: 'Why Korean sunscreens win for daily wear', tag: 'SPF', cover: 'linear-gradient(135deg,#ece7ff,#d7ccff)',
      excerpt: 'No white cast, no greasy film, and a finish you’ll actually want to reapply. Here’s the science and the picks.',
      body: '<p>Korean sunscreens have a cult following for one reason: <b>they feel good enough to wear every day</b>.</p><h3>The texture advantage</h3><p>Advanced chemical-physical filters give broad-spectrum protection with a weightless, dewy or soft-matte finish — and little to no white cast, even on deeper skin tones.</p><h3>How to use it</h3><p>Apply as the last step of your morning routine, two fingers’ worth for face and neck, and reapply through the day. In UAE sun, this is the single most important step.</p>' }
  ];
  const ins = db.prepare('INSERT INTO posts(slug,title,excerpt,body,cover,tag,author,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)');
  POSTS.forEach((p, i) => ins.run(p.slug, p.title, p.excerpt, p.body, p.cover, p.tag, 'K-Beauty Bliss', 'published', iso(i * 5 + 2), iso(i * 5 + 2)));
  console.log('Seeded', POSTS.length, 'blog posts.');
}
seedPosts();

function seedPageBuilder() {
  const now = new Date().toISOString();
  const nb = db.prepare('SELECT COUNT(*) c FROM blocks').get().c;
  if (nb === 0) {
    const giftBlock = {
      root: [{
        id: 'gp1', type: 'section', props: { contentWidth: 'boxed', boxedWidth: '900px', gap: '0px' },
        style: { desktop: { background: 'linear-gradient(135deg,#FFF0F4,#FFF8F5)', textAlign: 'center', borderRadius: '18px', paddingTop: '34px', paddingBottom: '34px' } },
        children: [{
          id: 'gpc', type: 'column', props: { width: '100%', hAlign: 'center' },
          style: { desktop: {} }, children: [
            { id: 'gp2', type: 'heading', props: { tag: 'h3', text: '🎁 Free gift on orders over AED 199' } },
            { id: 'gp3', type: 'text', props: { html: '<p>Add a little extra glow — automatically at checkout.</p>' } },
            { id: 'gp4', type: 'button', props: { label: 'Shop now', href: 'kbb-shop.html' } }
          ]
        }]
      }]
    };
    db.prepare('INSERT INTO blocks(slug,name,doc_json,updated_at) VALUES(?,?,?,?)')
      .run('gift-promo', 'Free gift promo band', JSON.stringify(giftBlock), now);
  }
  const np = db.prepare('SELECT COUNT(*) c FROM pages').get().c;
  if (np === 0) {
    const pageDoc = {
      settings: { title: 'Summer Sale', css: '#el-hsec .kbb-heading{color:#C13E63}' },
      root: [
        {
          id: 'hsec', type: 'section', props: { contentWidth: 'boxed', boxedWidth: '1140px', gap: '0px' },
          style: { desktop: { background: '#FFF8F5', textAlign: 'center', paddingTop: '56px', paddingBottom: '56px' } },
          children: [{
            id: 'hcol', type: 'column', props: { width: '100%', hAlign: 'center' }, style: { desktop: {} },
            children: [
              { id: 'h1', type: 'heading', props: { tag: 'h1', text: 'Summer Glow Sale — up to 40% off' }, style: { desktop: { fontSize: '38px', animation: 'kbb-fadeInUp .6s 0s both' } } },
              { id: 't1', type: 'text', props: { html: '<p>Limited-time deals on Korean skincare, curated for UAE summer.</p>' } },
              { id: 'b1', type: 'button', props: { label: 'Shop the sale', href: 'kbb-shop.html?sale=1' } }
            ]
          }]
        },
        {
          id: 'rail1', type: 'section', props: { contentWidth: 'boxed', boxedWidth: '1140px' },
          style: { desktop: { paddingTop: '10px', paddingBottom: '40px' } },
          children: [{
            id: 'rcol', type: 'column', props: { width: '100%' }, style: { desktop: {} },
            children: [{ id: 'r1', type: 'productRail', props: { title: '🔥 Trending now', source: 'bestsellers', limit: 4 } }]
          }]
        },
        { id: 'blk1', type: 'shortcode', props: { block: 'gift-promo' } }
      ]
    };
    db.prepare('INSERT INTO pages(slug,title,doc_json,status,seo_json,css,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)')
      .run('summer-sale', 'Summer Sale', JSON.stringify(pageDoc), 'published',
        JSON.stringify({ title: 'Summer Glow Sale · K-Beauty Bliss', description: 'Up to 40% off Korean skincare for UAE summer.' }), '', now, now);
  }
  const npart = db.prepare('SELECT COUNT(*) c FROM template_parts').get().c;
  if (npart === 0) {
    const headerDoc = { settings: { title: 'Global Header', css: '' }, root: [{
      id: 'hdr', type: 'section', props: { contentWidth: 'boxed', boxedWidth: '1200px', gap: '0px', vAlign: 'middle' },
      style: { desktop: { background: '#ffffff', paddingTop: '14px', paddingBottom: '14px', boxShadow: '0 1px 0 rgba(42,34,40,.08)' } },
      children: [
        { id: 'hbrand', type: 'column', props: { width: '30%', vAlign: 'middle' }, children: [
          { id: 'hb1', type: 'heading', props: { tag: 'h2', text: 'K-Beauty Bliss' }, style: { desktop: { fontSize: '22px', color: '#C13E63', margin: '0' } } }] },
        { id: 'hnav', type: 'column', props: { width: '45%', vAlign: 'middle', hAlign: 'center' }, children: [
          { id: 'hn1', type: 'html', props: { html: '<nav style="display:flex;gap:22px;font-weight:600;font-size:14px;flex-wrap:wrap"><a href="/p/shop" style="color:#2A2228;text-decoration:none">Shop</a><a href="#" style="color:#2A2228;text-decoration:none">Bestsellers</a><a href="#" style="color:#2A2228;text-decoration:none">Skin Quiz</a><a href="#" style="color:#2A2228;text-decoration:none">Blog</a></nav>' } }] },
        { id: 'hact', type: 'column', props: { width: '25%', vAlign: 'middle', hAlign: 'right' }, children: [
          { id: 'ha1', type: 'button', props: { label: '\uD83D\uDECD Cart', href: '#' } }] }
      ] }] };
    const footerDoc = { settings: { title: 'Global Footer', css: '' }, root: [
      { id: 'ftr', type: 'section', props: { contentWidth: 'boxed', boxedWidth: '1200px', gap: '30px' },
        style: { desktop: { background: '#2A2228', paddingTop: '46px', paddingBottom: '30px' } },
        children: [
          { id: 'fc1', type: 'column', props: { width: '40%' }, children: [
            { id: 'f1', type: 'heading', props: { tag: 'h3', text: 'K-Beauty Bliss' }, style: { desktop: { color: '#ffffff', fontSize: '20px', margin: '0' } } },
            { id: 'f2', type: 'text', props: { html: '<p style="color:#C9BFC6">Korean beauty, curated for the UAE. Fast delivery across the GCC.</p>' } }] },
          { id: 'fc2', type: 'column', props: { width: '30%' }, children: [
            { id: 'f3', type: 'html', props: { html: '<div style="color:#fff;font-weight:600;margin-bottom:8px">Shop</div><div style="display:flex;flex-direction:column;gap:6px"><a href="#" style="color:#C9BFC6;text-decoration:none">Skincare</a><a href="#" style="color:#C9BFC6;text-decoration:none">Bestsellers</a><a href="#" style="color:#C9BFC6;text-decoration:none">Bundles</a></div>' } }] },
          { id: 'fc3', type: 'column', props: { width: '30%' }, children: [
            { id: 'f4', type: 'html', props: { html: '<div style="color:#fff;font-weight:600;margin-bottom:8px">Help</div><div style="display:flex;flex-direction:column;gap:6px"><a href="#" style="color:#C9BFC6;text-decoration:none">Contact</a><a href="#" style="color:#C9BFC6;text-decoration:none">Shipping</a><a href="#" style="color:#C9BFC6;text-decoration:none">Returns</a></div>' } }] }
        ] },
      { id: 'fbar', type: 'section', props: { contentWidth: 'boxed', boxedWidth: '1200px' }, style: { desktop: { background: '#2A2228', paddingTop: '6px', paddingBottom: '22px' } },
        children: [{ id: 'fbc', type: 'column', props: { width: '100%', hAlign: 'center' }, children: [
          { id: 'fb1', type: 'text', props: { html: '<p style="color:#8C828A;font-size:12px;text-align:center;margin:0">\u00A9 2026 K-Beauty Bliss. All rights reserved.</p>' } }] }] }
    ] };
    const insP = db.prepare('INSERT INTO template_parts(type,name,doc_json,is_global,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?)');
    insP.run('header', 'Global Header', JSON.stringify(headerDoc), 1, 'published', now, now);
    insP.run('footer', 'Global Footer', JSON.stringify(footerDoc), 1, 'published', now, now);
  }
  console.log('Seeded page builder (pages, blocks).');
}
seedPageBuilder();
