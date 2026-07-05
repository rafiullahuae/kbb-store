// KBB Page Builder — vanilla renderer. Turns a page/block JSON document into HTML + scoped CSS.
const KEBAB = s => s.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const _LI = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const _FI = p => `<svg viewBox="0 0 24 24" fill="currentColor">${p}</svg>`;
const BRAND = {
  facebook:{label:'Facebook',color:'#1877F2',s:_FI('<path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12z"/>')},
  instagram:{label:'Instagram',color:'#E4405F',s:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg>'},
  x:{label:'X (Twitter)',color:'#000000',s:_FI('<path d="M18.9 2H22l-7.1 8.1L23 22h-6.6l-5.2-6.8L5.3 22H2.2l7.6-8.7L1.5 2h6.8l4.7 6.2zM17.7 20.1h1.7L7.2 3.8H5.4z"/>')},
  youtube:{label:'YouTube',color:'#FF0000',s:_FI('<path d="M23 12s0-3.5-.5-5a2.6 2.6 0 0 0-1.8-1.8C19 4.7 12 4.7 12 4.7s-7 0-8.7.5A2.6 2.6 0 0 0 1.5 7C1 8.5 1 12 1 12s0 3.5.5 5a2.6 2.6 0 0 0 1.8 1.8c1.7.5 8.7.5 8.7.5s7 0 8.7-.5A2.6 2.6 0 0 0 22.5 17c.5-1.5.5-5 .5-5zM9.7 15.4V8.6l5.8 3.4z"/>')},
  linkedin:{label:'LinkedIn',color:'#0A66C2',s:_FI('<path d="M20.5 2h-17A1.5 1.5 0 0 0 2 3.5v17A1.5 1.5 0 0 0 3.5 22h17a1.5 1.5 0 0 0 1.5-1.5v-17A1.5 1.5 0 0 0 20.5 2zM8 19H5V9h3zM6.5 7.7a1.8 1.8 0 1 1 0-3.5 1.8 1.8 0 0 1 0 3.5zM19 19h-3v-5.3c0-1.3 0-2.9-1.8-2.9S12.3 12 12.3 13.6V19h-3V9h2.9v1.4a3.2 3.2 0 0 1 2.9-1.6c3 0 3.6 2 3.6 4.6z"/>')},
  tiktok:{label:'TikTok',color:'#000000',s:_FI('<path d="M16 3a5 5 0 0 0 5 5v3a8 8 0 0 1-5-1.7V15a6 6 0 1 1-6-6v3a3 3 0 1 0 3 3V3z"/>')},
  whatsapp:{label:'WhatsApp',color:'#25D366',s:_FI('<path d="M12 2a10 10 0 0 0-8.5 15.2L2 22l4.9-1.3A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 20zm4.4-6c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1-.6.8-.7 1-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.2-.4.2-.4.6-1.2.1-.2 0-.3 0-.5s-.5-1.3-.7-1.7-.4-.4-.5-.4h-.5a1 1 0 0 0-.7.3A3 3 0 0 0 6.5 10a5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.6 4c2.2.9 2.2.6 2.6.6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3z"/>')},
  pinterest:{label:'Pinterest',color:'#BD081C',s:_FI('<path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2 0-2.9l1.1-4.9s-.3-.6-.3-1.4c0-1.3.8-2.3 1.7-2.3.8 0 1.2.6 1.2 1.3 0 .8-.5 2-.8 3.1a1.4 1.4 0 0 0 1.4 1.7c1.7 0 2.9-2.2 2.9-4.8 0-2-1.3-3.4-3.7-3.4a4.3 4.3 0 0 0-4.5 4.3c0 .8.3 1.5.7 1.9.1.1.1.2.1.3l-.2.9c0 .2-.2.3-.4.2-1.1-.5-1.8-2-1.8-3.4C6.2 8.6 8.4 6 12.3 6c3.1 0 5.5 2.2 5.5 5.2 0 3.1-1.9 5.5-4.6 5.5a2.4 2.4 0 0 1-2-1l-.6 2.1c-.2.8-.6 1.7-1 2.3A10 10 0 1 0 12 2z"/>')},
  telegram:{label:'Telegram',color:'#26A5E4',s:_FI('<path d="M21.9 4.3L2.9 11.6c-1 .4-1 1.4-.1 1.7l4.8 1.5 1.8 5.6c.2.6.4.7.9.3l2.7-2.4 4.7 3.5c.7.4 1.2.2 1.4-.6l3.2-15c.2-.9-.4-1.4-1.1-1.4zM8.9 14.5l8-5.1-6.6 6z"/>')},
  snapchat:{label:'Snapchat',color:'#FFFC00',s:_FI('<path d="M12 2c2.5 0 4.1 1.8 4.2 4.4 0 .8 0 1.5-.1 2.1.4.2.9 0 1.4-.1.7-.3 1.3.6.6 1.2-.4.4-1.2.5-1.7.9-.3.2-.1.6 0 1 .5 1.1 1.6 2.2 3 2.5.5.1.5.7.1 1-.6.4-1.6.4-2 .8-.2.2 0 .6-.3.8-.4.3-1.2-.2-2.2-.1-.9.1-1.5.9-3 .9s-2.1-.8-3-.9c-1-.1-1.8.4-2.2.1-.3-.2-.1-.6-.3-.8-.4-.3-1.4-.4-2-.8-.4-.3-.4-.9.1-1 1.4-.3 2.5-1.4 3-2.5.1-.4.4-.8 0-1-.5-.4-1.3-.5-1.7-.9-.7-.6-.1-1.5.6-1.2.5.2 1 .3 1.4.1-.1-.6-.1-1.3-.1-2.1C7.9 3.8 9.5 2 12 2z"/>')},
  email:{label:'Email',color:'#EA4335',s:_LI('<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22 6 12 13 2 6"/>')},
  website:{label:'Website',color:'#E0567B',s:_LI('<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z"/>')}
};
const _LINK = _LI('<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>');
function shareMeta(){return {facebook:BRAND.facebook,x:BRAND.x,whatsapp:BRAND.whatsapp,linkedin:BRAND.linkedin,pinterest:BRAND.pinterest,telegram:BRAND.telegram,email:BRAND.email,copy:{label:'Copy link',color:'#5B6472',s:_LINK}};}
function iconRowStyle(p){const align=p.align||'center';const just=align==='left'?'flex-start':align==='right'?'flex-end':'center';const sp=(p.space||'8'),rg=(p.rowGap||p.space||'8');if(p.columns&&p.columns!=='auto')return `display:grid;grid-template-columns:repeat(${p.columns},max-content);gap:${rg}px ${sp}px;justify-content:${just}`;return `display:flex;flex-wrap:wrap;gap:${rg}px ${sp}px;justify-content:${just}`;}
function _ytId(u){return (String(u||'').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/)||[])[1]||'';}
function _vimeoId(u){return (String(u||'').match(/vimeo\.com\/(?:video\/)?(\d+)/)||[])[1]||'';}
function videoPlaySvg(){return '<svg viewBox="0 0 24 24" width="1em" height="1em"><circle cx="12" cy="12" r="11" fill="rgba(0,0,0,.4)"/><path d="M9.6 7.6v8.8l7-4.4z" fill="currentColor"/></svg>';}
function _star(){return '<svg viewBox="0 0 24 24" fill="currentColor" width="1em" height="1em"><polygon points="12 2 15 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3"/></svg>';}
function videoEmbedSrc(p,ap){const src=p.source||'youtube';if(src==='hosted')return p.url||'';const auto=ap?1:(p.autoplay==='1'?1:0);if(src==='vimeo'){const id=_vimeoId(p.url);if(!id)return '';const q=[`autoplay=${auto}`,`muted=${(p.mute==='1'||auto)?1:0}`,`loop=${p.loop==='1'?1:0}`,`controls=${(p.controls==null||p.controls==='1')?1:0}`];return `https://player.vimeo.com/video/${id}?${q.join('&')}`;}const id=_ytId(p.url);if(!id)return '';const host=p.privacy==='1'?'www.youtube-nocookie.com':'www.youtube.com';const q=[`autoplay=${auto}`,`mute=${(p.mute==='1'||auto)?1:0}`,`controls=${(p.controls==null||p.controls==='1')?1:0}`,`loop=${p.loop==='1'?1:0}`,'rel=0'];if(p.loop==='1')q.push(`playlist=${id}`);if(p.modest==='1')q.push('modestbranding=1');if(p.startTime)q.push(`start=${parseInt(p.startTime)||0}`);if(p.endTime)q.push(`end=${parseInt(p.endTime)||0}`);return `https://${host}/embed/${id}?${q.join('&')}`;}

function styleObjToCss(obj) {
  if (!obj) return '';
  return Object.entries(obj).filter(([k, v]) => v != null && v !== '' && k[0] !== '_')
    .map(([k, v]) => `${KEBAB(k)}:${v}`).join(';');
}
const IMG_KEYS = new Set(['width','maxWidth','height','objectFit','objectPosition','opacity','filter','borderStyle','borderWidth','borderColor','borderRadius','boxShadow']);
const BTN_WRAP = new Set(['textAlign','margin']);
function splitBy(o, isInner){const w={},i={};if(o)for(const[k,v]of Object.entries(o)){if(k[0]==='_'||v==null||v==='')continue;(isInner(k)?i:w)[k]=v;}return[styleObjToCss(w),styleObjToCss(i)];}
function compileStyle(id, style, type) {
  if (!style) return '';
  const sel = `#el-${id}`; let css = '';
  if (type === 'image' || type === 'button') {
    const isel = sel + (type === 'image' ? ' .kbb-img-el' : ' .kbb-btn');
    const isInner = type === 'image' ? (k => IMG_KEYS.has(k)) : (k => !BTN_WRAP.has(k));
    let [w,i]=splitBy(style.desktop,isInner); if(w)css+=`${sel}{${w}}`; if(i)css+=`${isel}{${i}}`;
    [w,i]=splitBy(style.tablet,isInner); if(w)css+=`@media(max-width:1024px){${sel}{${w}}}`; if(i)css+=`@media(max-width:1024px){${isel}{${i}}}`;
    [w,i]=splitBy(style.mobile,isInner); if(w)css+=`@media(max-width:640px){${sel}{${w}}}`; if(i)css+=`@media(max-width:640px){${isel}{${i}}}`;
    [w,i]=splitBy(style.hover,isInner); if(w)css+=`${sel}:hover{${w}}`; if(i)css+=`${isel}:hover{${i}}`;
    if (style.css) css += String(style.css).replace(/selector/g, sel);
    const h = style.hide || {};
    if (h.desktop) css += `@media(min-width:1025px){${sel}{display:none!important}}`;
    if (h.tablet) css += `@media(max-width:1024px) and (min-width:641px){${sel}{display:none!important}}`;
    if (h.mobile) css += `@media(max-width:640px){${sel}{display:none!important}}`;
    return css;
  }
  const d = styleObjToCss(style.desktop); if (d) css += `${sel}{${d}}`;
  const t = styleObjToCss(style.tablet); if (t) css += `@media(max-width:1024px){${sel}{${t}}}`;
  const m = styleObjToCss(style.mobile); if (m) css += `@media(max-width:640px){${sel}{${m}}}`;
  const hv = styleObjToCss(style.hover); if (hv) css += `${sel}:hover{${hv}}`;
  if (style.css) css += String(style.css).replace(/selector/g, sel);
  const h = style.hide || {};
  if (h.desktop) css += `@media(min-width:1025px){${sel}{display:none!important}}`;
  if (h.tablet) css += `@media(max-width:1024px) and (min-width:641px){${sel}{display:none!important}}`;
  if (h.mobile) css += `@media(max-width:640px){${sel}{display:none!important}}`;
  return css;
}
function inlineBlocks(nodes, blocks, seen = new Set(), depth = 0) {
  if (!nodes || depth > 6) return nodes || [];
  const out = [];
  for (const n of nodes) {
    const isBlock = (n.type === 'shortcode' || n.type === 'block') && n.props && n.props.block;
    if (isBlock) {
      const slug = n.props.block; if (seen.has(slug)) continue;
      const b = blocks[slug];
      if (b && b.root) { const s2 = new Set(seen); s2.add(slug); out.push(...inlineBlocks(b.root, blocks, s2, depth + 1)); }
      continue;
    }
    const copy = { ...n };
    if (n.children) copy.children = inlineBlocks(n.children, blocks, seen, depth);
    out.push(copy);
  }
  return out;
}
const VMAP = { top: 'flex-start', middle: 'center', bottom: 'flex-end', stretch: 'stretch' };

const R = {
  section: (n, r) => {
    const p = n.props || {}; const kids = n.children || [];
    const tag = /^[a-z]+$/.test(p.htmlTag || '') ? p.htmlTag : 'section';
    const hasCols = kids.some(c => c.type === 'column');
    const inner = [`max-width:${p.contentWidth === 'full' ? '100%' : (p.boxedWidth || '1140px')}`, 'margin:0 auto', 'width:100%'];
    if (hasCols) { inner.push('display:flex', 'flex-wrap:nowrap', `gap:${p.gap || '20px'}`, `align-items:${VMAP[p.vAlign] || 'flex-start'}`); }
    if (p.minHeight) inner.push(`min-height:${p.minHeight}`);
    return `<${tag} id="el-${n.id}" class="kbb-el kbb-section"><div class="kbb-sec-inner" style="${inner.join(';')}">${r(kids)}</div></${tag}>`;
  },
  column: (n, r) => {
    const p = n.props || {}; const w = p.customWidth || p.width || '100%';
    const st = [`flex:0 1 ${w}`, `max-width:${w}`];
    const vmap = { top: 'flex-start', middle: 'center', bottom: 'flex-end', 'space-between': 'space-between', 'space-around': 'space-around', 'space-evenly': 'space-evenly' };
    if (p.vAlign && vmap[p.vAlign]) st.push(`justify-content:${vmap[p.vAlign]}`);
    const hmap = { left: 'flex-start', center: 'center', right: 'flex-end', stretch: 'stretch' };
    if (p.hAlign && hmap[p.hAlign]) st.push(`align-items:${hmap[p.hAlign]}`);
    if (p.widgetSpace) st.push(`gap:${/[a-z%]/.test(String(p.widgetSpace)) ? p.widgetSpace : p.widgetSpace + 'px'}`);
    if (p.minHeight) st.push(`min-height:${/[a-z%]/.test(String(p.minHeight)) ? p.minHeight : p.minHeight + 'px'}`);
    if (p.order) st.push(`order:${p.order}`);
    const tag = /^[a-z]+$/.test(p.htmlTag || '') ? p.htmlTag : 'div';
    const link = p.link ? `<a class="kbb-col-link" href="${esc(p.link)}" aria-label="column link"></a>` : '';
    return `<${tag} id="el-${n.id}" class="kbb-el kbb-col" style="${st.join(';')}">${link}${r(n.children)}</${tag}>`;
  },
  // legacy layout types kept for backward compatibility
  container: (n, r) => `<div id="el-${n.id}" class="kbb-el kbb-container">${r(n.children)}</div>`,
  columns: (n, r) => { const k = n.children || []; return `<div id="el-${n.id}" class="kbb-el kbb-cols" style="--cols:${(n.props && n.props.cols) || k.length || 1}">` + k.map(ch => `<div class="kbb-col">${r([ch])}</div>`).join('') + `</div>`; },
  grid: (n, r) => `<div id="el-${n.id}" class="kbb-el kbb-grid" style="--cols:${(n.props && n.props.cols) || 3}">${r(n.children)}</div>`,
  heading: n => { const p = n.props || {}; const t = /^(h[1-6]|div|span|p)$/.test(p.tag) ? p.tag : 'h2'; const sz = p.size ? (' kbb-h-' + p.size) : ''; let txt = esc(p.text || ''); if (p.link) txt = `<a href="${esc(p.link)}"${p.linkTarget === '_blank' ? ' target="_blank"' : ''}${p.linkRel === 'nofollow' ? ' rel="nofollow"' : ''}>${txt}</a>`; return `<${t} id="el-${n.id}" class="kbb-el kbb-heading${sz}">${txt}</${t}>`; },
  text: n => `<div id="el-${n.id}" class="kbb-el kbb-text">${(n.props && n.props.html) || ''}</div>`,
  image: n => { const p = n.props || {}; if (!p.src) return `<div id="el-${n.id}" class="kbb-el kbb-image"></div>`; let img = `<img class="kbb-img-el" src="${esc(p.src)}" alt="${esc(p.alt || '')}" loading="lazy">`; if (p.link === 'custom' && p.linkUrl) img = `<a href="${esc(p.linkUrl)}"${p.linkTarget === '_blank' ? ' target="_blank"' : ''}${p.linkRel === 'nofollow' ? ' rel="nofollow"' : ''}>${img}</a>`; else if (p.link === 'media') img = `<a href="${esc(p.src)}">${img}</a>`; else if (p.href) img = `<a href="${esc(p.href)}">${img}</a>`; if (p.caption === 'custom' && p.captionText) img = `<figure class="kbb-fig">${img}<figcaption class="kbb-img-cap">${esc(p.captionText)}</figcaption></figure>`; return `<div id="el-${n.id}" class="kbb-el kbb-image">${img}</div>`; },
  button: n => { const p = n.props || {}; const sz = p.size ? (' kbb-btn-' + p.size) : ''; const ty = (p.btnType && p.btnType !== 'default') ? (' kbb-btn-' + p.btnType) : ''; const an = p.hoverAnim ? (' kbb-anim-' + p.hoverAnim) : ''; const jt = p.align === 'justify' ? ' kbb-btn-just' : ''; const ico = p.icon ? `<span class="kbb-btn-ico">${p.icon}</span>` : ''; const lbl = `<span class="kbb-btn-txt">${esc(p.label || 'Button')}</span>`; const ordr = (p.iconPos === 'after') ? (lbl + ico) : (ico + lbl); const gap = p.iconSpacing ? ` style="gap:${/[a-z%]/.test(String(p.iconSpacing)) ? esc(p.iconSpacing) : esc(p.iconSpacing) + 'px'}"` : ''; const wal = (p.align && p.align !== 'justify') ? ` style="text-align:${esc(p.align)}"` : ''; return `<div id="el-${n.id}" class="kbb-el kbb-btn-wrap"${wal}><a class="kbb-btn${sz}${ty}${an}${jt}" href="${esc(p.href || '#')}"${p.linkTarget === '_blank' ? ' target="_blank"' : ''}${p.linkRel === 'nofollow' ? ' rel="nofollow"' : ''}${gap}>${ordr}</a></div>`; },
  divider: n => { const p = n.props || {}; const add = p.dAdd || 'none'; const line = '<span class="kbb-dv-line"></span>'; let mid = ''; if (add === 'text') { const tag = /^(h[1-6]|div|span|p)$/.test(p.dTag || '') ? p.dTag : 'span'; mid = `<${tag} class="kbb-dv-text">${esc(p.dText || '')}</${tag}>`; } else if (add === 'icon') { mid = `<span class="kbb-dv-icon">${iconHTML(p.dIcon)}</span>`; } let inner; if (add === 'none' || !mid) { inner = line; } else { const pos = p.dPos || 'center'; inner = pos === 'left' ? `${mid}${line}` : pos === 'right' ? `${line}${mid}` : `${line}${mid}${line}`; } return `<div id="el-${n.id}" class="kbb-el kbb-divider">${inner}</div>`; },
  spacer: n => { const p = n.props || {}; const hasStyleH = n.style && n.style.desktop && n.style.desktop.height; const inline = (!hasStyleH && p.height) ? ` style="height:${p.height}"` : ''; return `<div id="el-${n.id}" class="kbb-el kbb-spacer"${inline}></div>`; },
  icon: n => { const p = n.props || {}; const view = p.iconView || 'default'; const shape = p.iconShape || 'circle'; const size = p.iconSize || '40'; const prim = p.iconPrimary || '#E0567B'; const sec = p.iconSecondary || '#ffffff'; const pad = (p.iconPad !== '' && p.iconPad != null) ? p.iconPad : ''; const rot = p.iconRotate || ''; const bw = p.iconBorderW || '2'; const radius = shape === 'square' ? '10px' : '50%'; const box = [`font-size:${size}px`, 'display:inline-flex', 'align-items:center', 'justify-content:center', 'line-height:1']; if (view === 'stacked') box.push(`background:${prim}`, `color:${sec}`, `padding:${pad || '.5em'}`, `border-radius:${radius}`); else if (view === 'framed') box.push(`border:${bw}px solid ${prim}`, `color:${prim}`, `padding:${pad || '.5em'}`, `border-radius:${radius}`); else box.push(`color:${prim}`); const glyph = `<span class="kbb-icon-glyph"${rot ? ` style="display:inline-flex;transform:rotate(${rot}deg)"` : ''}>${iconHTML(p.svg)}</span>`; let inner = `<span class="kbb-icon-box" style="${box.join(';')}">${glyph}</span>`; if (p.hoverAnim) inner = `<span class="kbb-anim-${p.hoverAnim}" style="display:inline-flex">${inner}</span>`; if (p.link) inner = `<a href="${esc(p.link)}"${p.linkTarget === '_blank' ? ' target="_blank"' : ''}${p.linkRel === 'nofollow' ? ' rel="nofollow"' : ''} style="display:inline-flex">${inner}</a>`; return `<div id="el-${n.id}" class="kbb-el kbb-icon">${inner}</div>`; },
  html: n => `<div id="el-${n.id}" class="kbb-el kbb-html">${(n.props && n.props.html) || ''}</div>`,
  tabs: n => { const p = n.props || {}; const items = p.items || []; const active = Math.min(+p.active || 0, Math.max(0, items.length - 1)); const nav = items.map((it, i) => `<button class="kbb-tab-title${i === active ? ' on' : ''}" data-tabsel="${i}" type="button">${esc(it.title || ('Tab ' + (i + 1)))}</button>`).join(''); const panels = items.map((it, i) => `<div class="kbb-tab-panel${i === active ? ' on' : ''}">${it.content || ''}</div>`).join(''); return `<div id="el-${n.id}" class="kbb-el kbb-tabs" data-layout="${p.layout || 'horizontal'}"><div class="kbb-tabs-nav">${nav}</div><div class="kbb-tabs-panels">${panels}</div></div>`; },
  accordion: n => { const p = n.props || {}; const items = p.items || []; const openFirst = (p.defaultState||'first')==='first'; const tag = p.titleTag||'h3'; const showIco = (p.iconStyle||'chevron')!=='none'; const strip = x => String(x||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim(); const rows = items.map((it,i)=>{ const on = (openFirst&&i===0)?' on':''; const ico = showIco?'<span class="kbb-acc-ico"></span>':''; return `<div class="kbb-acc-item${on}"><${tag} class="kbb-acc-head" data-accsel="${i}" role="button" tabindex="0"><span class="kbb-acc-ttl">${esc(it.title||('Item '+(i+1)))}</span>${ico}</${tag}><div class="kbb-acc-panel"><div class="kbb-acc-inner"><div class="kbb-acc-body">${it.content||''}</div></div></div></div>`; }).join(''); let schema=''; if(p.faqSchema==='1' && items.length){ const qa = items.map(it=>({ '@type':'Question', name: strip(it.title), acceptedAnswer:{ '@type':'Answer', text: strip(it.content) } })); schema = `<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'FAQPage',mainEntity:qa})}</script>`; } return `<div id="el-${n.id}" class="kbb-el kbb-acc" data-icon="${p.iconStyle||'chevron'}" data-pos="${p.iconPos||'right'}" data-max="${p.maxOpen||'one'}">${rows}</div>${schema}`; },
  carousel: n => { const p = n.props || {}; const sl = p.slides || []; const lz = p.lazy==='1'?' loading="lazy"':''; const slide = it => { const im = it.image?`<img class="kbb-car-img" src="${esc(it.image)}"${lz} alt="">`:'<div class="kbb-car-ph"></div>'; const cap = (p.captionShow==='1'&&it.caption)?`<figcaption class="kbb-car-cap">${esc(it.caption)}</figcaption>`:''; const media = it.link?`<a href="${esc(it.link)}">${im}</a>`:im; return `<div class="kbb-car-slide"><figure class="kbb-car-fig">${media}${cap}</figure></div>`; }; return `<div id="el-${n.id}" class="kbb-el kbb-carousel" data-nav="${p.nav||'both'}" data-autoplay="${p.autoplay||''}" data-speed="${p.autoplaySpeed||'3000'}" data-loop="${p.loop||''}" data-pausehover="${p.pauseHover||''}" data-scroll="${p.slidesToScroll||'1'}" data-dir="${p.direction||'ltr'}"><div class="kbb-car-viewport"><div class="kbb-car-track">${sl.map(slide).join('')}</div><button class="kbb-car-arrow kbb-car-prev" type="button" aria-label="Previous"></button><button class="kbb-car-arrow kbb-car-next" type="button" aria-label="Next"></button></div><div class="kbb-car-dots"></div></div>`; },
  starRating: n => { const p = n.props || {}; const g = p.icon==='heart'?'\u2665':(p.icon==='smiley'?'\u263A':'\u2605'); const scale = Math.max(1, parseInt(p.scale)||5); const val = parseFloat(p.value)||0; const pct = Math.max(0, Math.min(100, (val/scale)*100)); const gl = Array(scale).fill(g).join(''); return `<div id="el-${n.id}" class="kbb-el kbb-rating">${p.title?`<div class="kbb-rating-title">${esc(p.title)}</div>`:''}<div class="kbb-rating-stars"><span class="kbb-rating-base">${gl}</span><span class="kbb-rating-fill" style="width:${pct}%">${gl}</span></div></div>`; },
  progress: n => { const p = n.props || {}; const cl = v => Math.max(0, Math.min(100, parseFloat(v)||0)); const bars = (p.bars&&p.bars.length)?p.bars:(p.percent?[{title:p.title||'',percent:p.percent,inner:p.inner||'',color:''}]:[]); const showP = p.showPercent==='1'; const one = b => { const pc = cl(b.percent); const st = `width:0`+(b.color?`;background:${b.color}`:''); return `<div class="kbb-prog-item">${(b.title||showP)?`<div class="kbb-prog-top"><span class="kbb-prog-title">${esc(b.title||'')}</span>${showP?`<span class="kbb-prog-pct">${pc}%</span>`:''}</div>`:''}<div class="kbb-prog-track"><div class="kbb-prog-bar" data-pct="${pc}" style="${st}">${b.inner?`<span class="kbb-prog-inner">${esc(b.inner)}</span>`:''}</div></div></div>`; }; return `<div id="el-${n.id}" class="kbb-el kbb-progress">${bars.map(one).join('')}</div>`; },
  counter: n => { const p = n.props || {}; const end = parseFloat(p.end)||0; const disp = (p.sep==='1')?end.toLocaleString('en-US'):String(end); return `<div id="el-${n.id}" class="kbb-el kbb-counter"><div class="kbb-count-num"><span>${esc(p.prefix||'')}</span><span class="kbb-count-val" data-start="${esc(p.start||'0')}" data-end="${esc(p.end||'0')}" data-dur="${esc(p.duration||'2000')}" data-sep="${p.sep==='1'?'1':''}">${disp}</span><span>${esc(p.suffix||'')}</span></div>${p.title?`<div class="kbb-count-title">${esc(p.title)}</div>`:''}</div>`; },
  countdown: n => { const p = n.props || {}; const U = [['showDays','labelDays','d'],['showHours','labelHours','h'],['showMinutes','labelMinutes','m'],['showSeconds','labelSeconds','s']]; const boxes = U.filter(u=>p[u[0]]==='1').map(u=>`<div class="kbb-cd-box" data-u="${u[2]}"><span class="kbb-cd-dig">00</span><span class="kbb-cd-lab">${esc(p[u[1]]||'')}</span></div>`).join(''); return `<div id="el-${n.id}" class="kbb-el kbb-cd" data-due="${esc(p.due||'')}" data-expire="${p.expireAction||'none'}"><div class="kbb-cd-boxes">${boxes}</div>${p.expireAction==='message'?`<div class="kbb-cd-expired" style="display:none">${esc(p.expireText||'')}</div>`:''}</div>`; },
  video: n => { const p = n.props || {}; const src = p.source || 'youtube'; const overlay = p.overlay === '1' && p.overlayImg; let media; if (overlay) { const play = (p.playIcon == null || p.playIcon === '1') ? `<span class="kbb-video-play">${videoPlaySvg()}</span>` : ''; const clickSrc = videoEmbedSrc(p, true); media = `<div class="kbb-video-facade" role="button" tabindex="0" data-embed="${esc(clickSrc)}" data-type="${src === 'hosted' ? 'hosted' : 'embed'}" data-lightbox="${p.lightbox === '1' ? '1' : ''}" style="background-image:url(${esc(p.overlayImg)})">${play}</div>`; } else if (src === 'hosted') { media = p.url ? `<video class="kbb-video-el" src="${esc(p.url)}"${(p.controls == null || p.controls === '1') ? ' controls' : ''}${p.autoplay === '1' ? ' autoplay' : ''}${(p.mute === '1' || p.autoplay === '1') ? ' muted' : ''}${p.loop === '1' ? ' loop' : ''} playsinline></video>` : ''; } else { const emb = videoEmbedSrc(p, false); media = emb ? `<iframe class="kbb-video-if" src="${esc(emb)}" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>` : ''; } return `<div id="el-${n.id}" class="kbb-el kbb-video"><div class="kbb-video-frame">${media}</div></div>`; },
  iconBox: n => { const p = n.props || {}; const view = p.ibView || 'default', shape = p.ibShape || 'circle', align = p.align || 'center', pos = p.iconPos || 'top'; const size = p.ibSize || '40', prim = p.ibPrimary || '#E0567B', sec = p.ibSecondary || '#ffffff', pad = (p.ibPad !== '' && p.ibPad != null) ? p.ibPad : '', rot = p.ibRotate || '', gap = p.ibGap || '14px', radius = shape === 'square' ? '12px' : '50%'; const box = [`font-size:${size}px`, 'display:inline-flex', 'align-items:center', 'justify-content:center', 'line-height:1']; if (view === 'stacked') box.push(`background:${prim}`, `color:${sec}`, `padding:${pad || '.5em'}`, `border-radius:${radius}`); else if (view === 'framed') box.push(`border:2px solid ${prim}`, `color:${prim}`, `padding:${pad || '.5em'}`, `border-radius:${radius}`); else box.push(`color:${prim}`); const glyph = `<span class="kbb-ib-glyph"${rot ? ` style="display:inline-flex;transform:rotate(${rot}deg)"` : ''}>${iconHTML(p.icon)}</span>`; const anim = p.ibHoverAnim ? ` kbb-anim-${p.ibHoverAnim}` : ''; const iconEl = `<div class="kbb-ib-iconwrap"><span class="kbb-ib-box${anim}" style="${box.join(';')}">${glyph}</span></div>`; const tag = /^(h[1-6]|div|span|p)$/.test(p.titleTag || '') ? p.titleTag : 'h4'; const u = v => /[a-z%]/.test(String(v)) ? v : v + 'px'; const tSt = []; if (p.titleColor) tSt.push('color:' + p.titleColor); if (p.titleSize) tSt.push('font-size:' + u(p.titleSize)); if (p.titleWeight) tSt.push('font-weight:' + p.titleWeight); if (p.titleGap) tSt.push('margin-bottom:' + u(p.titleGap)); const dSt = []; if (p.descColor) dSt.push('color:' + p.descColor); if (p.descSize) dSt.push('font-size:' + u(p.descSize)); const content = `<div class="kbb-ib-content"><${tag} class="kbb-ib-title" style="${tSt.join(';')}">${esc(p.title || '')}</${tag}><p class="kbb-ib-desc" style="${dSt.join(';')}">${esc(p.text || '')}</p></div>`; const alItems = align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center'; const wrapSt = [`gap:${gap}`, 'position:relative', 'display:flex']; if (pos === 'left') wrapSt.push('flex-direction:row', 'align-items:flex-start', 'text-align:left'); else if (pos === 'right') wrapSt.push('flex-direction:row-reverse', 'align-items:flex-start', 'text-align:left'); else wrapSt.push('flex-direction:column', `align-items:${alItems}`, `text-align:${align}`); const link = p.link ? `<a class="kbb-ib-link" href="${esc(p.link)}"${p.linkTarget === '_blank' ? ' target="_blank"' : ''}${p.linkRel === 'nofollow' ? ' rel="nofollow"' : ''} aria-label="${esc(p.title || 'link')}"></a>` : ''; return `<div id="el-${n.id}" class="kbb-el kbb-iconbox" style="${wrapSt.join(';')}">${link}${iconEl}${content}</div>`; },
  imageBox: n => { const p = n.props || {}; const pos = p.imgPos || 'top', align = p.align || 'center', gap = p.imgGap || '14px'; const iu = v => /[a-z%]/.test(String(v)) ? v : v + 'px'; const imgSt = ['display:block', 'max-width:100%', 'height:auto']; if (p.imgWidth) imgSt.push('width:' + (/[a-z%]/.test(String(p.imgWidth)) ? p.imgWidth : p.imgWidth + '%')); if (p.borderStyle) imgSt.push(`border:${p.borderWidth || '1px'} ${p.borderStyle} ${p.borderColor || '#E0567B'}`); if (p.borderRadius) imgSt.push('border-radius:' + iu(p.borderRadius)); if (p.imgShadow) imgSt.push('box-shadow:' + p.imgShadow); if (p.imgOpacity) imgSt.push('opacity:' + p.imgOpacity); const media = p.src ? `<img class="kbb-imgbox-img" src="${esc(p.src)}" alt="${esc(p.title || '')}" loading="lazy" style="${imgSt.join(';')}">` : `<div class="kbb-imgbox-ph"></div>`; const anim = p.imgHoverAnim ? ` kbb-anim-${p.imgHoverAnim}` : ''; const imgEl = `<div class="kbb-imgbox-imgwrap${anim}">${media}</div>`; const tag = /^(h[1-6]|div|span|p)$/.test(p.titleTag || '') ? p.titleTag : 'h4'; const tSt = []; if (p.titleColor) tSt.push('color:' + p.titleColor); if (p.titleSize) tSt.push('font-size:' + iu(p.titleSize)); if (p.titleWeight) tSt.push('font-weight:' + p.titleWeight); if (p.titleGap) tSt.push('margin-bottom:' + iu(p.titleGap)); const dSt = []; if (p.descColor) dSt.push('color:' + p.descColor); if (p.descSize) dSt.push('font-size:' + iu(p.descSize)); const content = `<div class="kbb-imgbox-content"><${tag} class="kbb-imgbox-title" style="${tSt.join(';')}">${esc(p.title || '')}</${tag}><p class="kbb-imgbox-desc" style="${dSt.join(';')}">${esc(p.text || '')}</p></div>`; const alItems = align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center'; const wrapSt = [`gap:${gap}`, 'position:relative', 'display:flex']; if (pos === 'left') wrapSt.push('flex-direction:row', 'align-items:flex-start', 'text-align:left'); else if (pos === 'right') wrapSt.push('flex-direction:row-reverse', 'align-items:flex-start', 'text-align:left'); else wrapSt.push('flex-direction:column', `align-items:${alItems}`, `text-align:${align}`); const link = p.link ? `<a class="kbb-imgbox-link" href="${esc(p.link)}"${p.linkTarget === '_blank' ? ' target="_blank"' : ''}${p.linkRel === 'nofollow' ? ' rel="nofollow"' : ''} aria-label="${esc(p.title || 'link')}"></a>` : ''; return `<div id="el-${n.id}" class="kbb-el kbb-imagebox" style="${wrapSt.join(';')}">${link}${imgEl}${content}</div>`; },
  iconList: n => { const p = n.props || {}; const items = Array.isArray(p.items) ? p.items : []; const lis = items.map(it => { const ic = it.icon ? `<span class="kbb-il-icon">${iconHTML(it.icon)}</span>` : ''; const inr = `${ic}<span class="kbb-il-text">${esc(it.text || '')}</span>`; const body = it.link ? `<a class="kbb-il-link" href="${esc(it.link)}">${inr}</a>` : `<span class="kbb-il-link">${inr}</span>`; return `<li class="kbb-il-item">${body}</li>`; }).join(''); return `<ul id="el-${n.id}" class="kbb-el kbb-iconlist">${lis}</ul>`; },
  socialIcons: n => { const p = n.props || {}; const items = Array.isArray(p.items) ? p.items : []; const shape = p.shape || 'rounded'; const official = (p.colorMode || 'official') === 'official'; const rad = p.radius || (shape === 'circle' ? '50%' : shape === 'square' ? '0' : '10px'); const size = p.size || '20'; const pad = (p.pad !== '' && p.pad != null) ? p.pad : '10'; const btns = items.map(it => { const b = BRAND[it.network] || BRAND.website; const bg = official ? b.color : (p.primary || '#E0567B'); const fg = official ? '#ffffff' : (p.secondary || '#ffffff'); const anim = p.hoverAnim ? ` kbb-anim-${p.hoverAnim}` : ''; return `<a class="kbb-social-btn${anim}" href="${esc(it.link || '#')}" target="_blank" rel="noopener" aria-label="${esc(b.label)}" style="background:${bg};color:${fg};font-size:${size}px;padding:${pad}px;border-radius:${rad}">${b.s}</a>`; }).join(''); return `<div id="el-${n.id}" class="kbb-el kbb-social" style="${iconRowStyle(p)}">${btns}</div>`; },
  shareButtons: n => { const p = n.props || {}; const nets = Array.isArray(p.networks) ? p.networks : []; const view = p.view || 'icon'; const shape = p.shape || 'rounded'; const official = (p.colorMode || 'official') === 'official'; const rad = p.radius || (shape === 'circle' ? '50%' : shape === 'square' ? '0' : '10px'); const size = p.size || '20'; const SB = shareMeta(); const INTENT = { facebook:'https://www.facebook.com/sharer/sharer.php?u=', x:'https://twitter.com/intent/tweet?url=', whatsapp:'https://wa.me/?text=', linkedin:'https://www.linkedin.com/sharing/share-offsite/?url=', pinterest:'https://pinterest.com/pin/create/button/?url=', telegram:'https://t.me/share/url?url=', email:'mailto:?body=' }; const btns = nets.map(k => { const b = SB[k] || SB.copy; const bg = official ? b.color : (p.primary || '#E0567B'); const fg = official ? '#ffffff' : (p.secondary || '#ffffff'); const ico = view !== 'text' ? `<span class="kbb-share-ic">${b.s}</span>` : ''; const tx = view !== 'icon' ? `<span class="kbb-share-tx">${esc(b.label)}</span>` : ''; const pad = view === 'icon' ? `padding:${Math.round((+size) * 0.55)}px` : 'padding:10px 14px'; const oc = k === 'copy' ? 'navigator.clipboard&&navigator.clipboard.writeText(location.href);return false' : `window.open('${INTENT[k]}'+encodeURIComponent(location.href),'share','width=600,height=520');return false`; return `<a class="kbb-share-btn" href="#" onclick="${oc}" aria-label="Share on ${esc(b.label)}" style="background:${bg};color:${fg};font-size:${size}px;border-radius:${rad};${pad}">${ico}${tx}</a>`; }).join(''); return `<div id="el-${n.id}" class="kbb-el kbb-share" style="${iconRowStyle(p)}">${btns}</div>`; },
  alert: n => { const p = n.props || {}; const type = p.alertType || 'info'; const dismiss = (p.dismiss == null || p.dismiss === '1'); const x = dismiss ? `<button class="kbb-alert-x" aria-label="Dismiss" onclick="this.closest('.kbb-alert').remove()">×</button>` : ''; return `<div id="el-${n.id}" class="kbb-el kbb-alert" data-type="${type}"><div class="kbb-alert-body"><span class="kbb-alert-title">${esc(p.title || '')}</span>${p.text ? `<span class="kbb-alert-desc">${esc(p.text)}</span>` : ''}</div>${x}</div>`; },
  testimonial: n => { const p = n.props || {}; const rating = parseInt(p.rating) || 0; const img = p.image ? `<div class="kbb-testi-img"><img src="${esc(p.image)}" alt="${esc(p.name || '')}"></div>` : ''; const stars = rating ? `<div class="kbb-testi-rating">${[1,2,3,4,5].map(i => `<span class="kbb-testi-star${i <= rating ? ' on' : ''}">${_star()}</span>`).join('')}</div>` : ''; const cite = `<div class="kbb-testi-cite">${stars}<div class="kbb-testi-name">${esc(p.name || '')}</div>${p.role ? `<div class="kbb-testi-role">${esc(p.role || '')}</div>` : ''}</div>`; const meta = `<div class="kbb-testi-meta">${img}${cite}</div>`; const quote = p.quote ? `<div class="kbb-testi-content"><p class="kbb-testi-quote">${esc(p.quote)}</p></div>` : ''; return `<div id="el-${n.id}" class="kbb-el kbb-testi">${quote}${meta}</div>`; },
  productRail: n => { const p = n.props || {}; const showHead = (p.showHead == null || p.showHead === '1'); const head = showHead ? `<div class="kbb-rail-head">${esc(p.title || '')}</div>` : ''; return `<div id="el-${n.id}" class="kbb-el kbb-rail" data-hydrate="rail" data-source="${esc(p.source || 'bestsellers')}" data-cat="${esc(p.cat || '')}" data-limit="${esc(p.limit || 4)}">${head}<div class="kbb-rail-track"></div></div>`; },
  productGrid: n => { const p = n.props || {}; const cbit = (k, def) => ((p[k] == null ? def : p[k]) === '1' ? '1' : '0'); return `<div id="el-${n.id}" class="kbb-el kbb-pgrid" data-skin="${esc(p.skin || 'classic')}" data-hydrate="grid" data-source="${esc(p.source || 'all')}" data-custom="${esc((p.customList || []).join(','))}" data-cat="${esc(p.category || '')}" data-collection="${esc(p.collection || '')}" data-brand="${esc(p.brand || '')}" data-orderby="${esc(p.orderby || 'default')}" data-order="${esc(p.order || 'asc')}" data-min="${esc(p.minPrice || '')}" data-max="${esc(p.maxPrice || '')}" data-exclude="${esc(p.exclude || '')}" data-oos="${p.hideOOS === '1' ? '1' : '0'}" data-hideempty="${p.hideEmpty === '1' ? '1' : '0'}" data-limit="${esc(p.limit || 8)}" data-lazy="${(p.lazy == null || p.lazy === '1') ? '1' : '0'}" data-titletag="${esc(p.titleTag || 'h3')}" data-c-thumb="${cbit('cThumb','1')}" data-c-cat="${cbit('cCat','')}" data-c-sdesc="${cbit('cSdesc','')}" data-c-price="${cbit('cPrice','1')}" data-c-rating="${cbit('cRating','1')}" data-c-disc="${cbit('cDisc','1')}" data-c-new="${cbit('cNew','1')}" data-c-cart="${cbit('cCart','')}"></div>`; },
  siteLogo: n => { const p = n.props || {}; const w = p.width ? (';--kbb-logo-w:' + (/[a-z%]/.test(String(p.width)) ? esc(p.width) : esc(p.width) + 'px')) : ''; return `<div id="el-${n.id}" class="kbb-el kbb-sitelogo" data-hydrate="sitelogo" data-logotype="${esc(p.logoType || 'auto')}" data-link="${esc(p.link || 'kbb-home.html')}" data-text="${esc(p.text || '')}" style="text-align:${esc(p.align || 'left')}${w}"></div>`; },
  navMenu: n => { const p = n.props || {}; return `<nav id="el-${n.id}" class="kbb-el kbb-navmenu kbb-pt-${esc(p.pointer || 'underline')}" data-hydrate="navmenu" data-align="${esc(p.align || 'left')}" data-indicator="${esc(p.indicator || 'chevron')}" data-lastbtn="${p.lastAsButton === '1' ? '1' : '0'}" data-breakpoint="${esc(p.breakpoint || '1024')}"></nav>`; },
  searchBar: n => { const p = n.props || {}; const skin = esc(p.skin || 'classic'); return `<div id="el-${n.id}" class="kbb-el kbb-search kbb-search-${skin}" data-hydrate="search" data-skin="${skin}" data-ph="${esc(p.placeholder || 'Search products')}"></div>`; },
};

function attrsStr(n) {
  const a = n.props && n.props.attrs; if (!a) return '';
  return String(a).split('\n').map(l => { const i = l.indexOf('|'); if (i < 0) return ''; const k = l.slice(0, i).trim(), v = l.slice(i + 1).trim(); return k ? ` ${esc(k)}="${esc(v)}"` : ''; }).join('');
}
function dropCapCss(n) {
  const p = n.props || {}, sel = `#el-${n.id}`, view = p.dcView || 'default', c = p.dcColor || '#C13E63';
  const size = p.dcSize || '3', space = (p.dcSpace !== '' && p.dcSpace != null) ? p.dcSpace : '10', rad = p.dcRadius || '';
  let r = `float:left;font-weight:700;line-height:1;font-size:${size}em;margin-right:${space}px;`;
  if (view === 'stacked') r += `background:${c};color:#fff;padding:.08em .18em;` + (rad ? `border-radius:${rad};` : '');
  else if (view === 'framed') r += `border:2px solid ${c};color:${c};padding:.05em .16em;` + (rad ? `border-radius:${rad};` : '');
  else r += `color:${c};`;
  return `${sel}::first-letter{${r}}`;
}
function iconHTML(v){ v = v == null ? '' : String(v); if (/\.svg(\?|$)/i.test(v) && (v.startsWith('/media/') || /^https?:/.test(v))) return `<img class="kbb-glyph-img" src="${esc(v)}" alt="" loading="lazy">`; return v || '★'; }
function renderNode(node, ctx) {
  let css = compileStyle(node.id, node.style, node.type);
  if (node.type === 'text' && node.props && node.props.dropCap) css += dropCapCss(node);
  if (node.type === 'icon' && node.props && node.props.iconHoverPrimary) { const view = node.props.iconView || 'default'; const hc = node.props.iconHoverPrimary; const r = view === 'stacked' ? `background:${hc}` : view === 'framed' ? `border-color:${hc};color:${hc}` : `color:${hc}`; css += `#el-${node.id}:hover .kbb-icon-box{${r}}`; }
  if (node.type === 'icon' && node.props && node.props.iconHeight) { css += `#el-${node.id} .kbb-icon-glyph svg,#el-${node.id} .kbb-icon-glyph .kbb-glyph-img{height:${node.props.iconHeight}em;width:auto}`; }
  if (node.type === 'iconBox' && node.props && node.props.ibHoverPrimary) { const view = node.props.ibView || 'default'; const hc = node.props.ibHoverPrimary; const r = view === 'stacked' ? `background:${hc}` : view === 'framed' ? `border-color:${hc};color:${hc}` : `color:${hc}`; css += `#el-${node.id} .kbb-ib-box{transition:all .3s}#el-${node.id}:hover .kbb-ib-box{${r}}`; }
  if (node.type === 'imageBox' && node.props && node.props.imgHoverOpacity) { css += `#el-${node.id} .kbb-imgbox-img{transition:opacity .3s}#el-${node.id}:hover .kbb-imgbox-img{opacity:${node.props.imgHoverOpacity}}`; }
  if (node.type === 'iconList') { const q = node.props || {}; const inline = q.layout === 'inline'; const align = q.align || 'left'; const alv = align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center'; const u = v => /[a-z%]/.test(String(v)) ? v : v + 'px'; const sel = `#el-${node.id}`; css += `${sel}{display:flex;flex-wrap:wrap;flex-direction:${inline ? 'row' : 'column'};${q.space ? `gap:${u(q.space)};` : ''}${inline ? `justify-content:${alv}` : `align-items:${alv}`}}`; if (q.iconColor) css += `${sel} .kbb-il-icon{color:${q.iconColor}}`; if (q.iconSize) css += `${sel} .kbb-il-icon{font-size:${u(q.iconSize)}}`; if (q.iconGap) css += `${sel} .kbb-il-icon{margin-right:${u(q.iconGap)}}`; if (q.iconHoverColor) css += `${sel} .kbb-il-item:hover .kbb-il-icon{color:${q.iconHoverColor}}`; if (q.textColor) css += `${sel} .kbb-il-text{color:${q.textColor}}`; if (q.textSize) css += `${sel} .kbb-il-text{font-size:${u(q.textSize)}}`; if (q.textWeight) css += `${sel} .kbb-il-text{font-weight:${q.textWeight}}`; if (q.textHoverColor) css += `${sel} .kbb-il-item:hover .kbb-il-text{color:${q.textHoverColor}}`; if (q.divider) { const side = inline ? 'border-left' : 'border-top'; const padk = inline ? 'padding-left' : 'padding-top'; css += `${sel} .kbb-il-item + .kbb-il-item{${side}:${u(q.dividerWeight || '1')} ${q.dividerStyle || 'solid'} ${q.dividerColor || '#EADFE3'};${padk}:${q.space ? u(q.space) : '8px'}}`; } }
  if (node.type === 'socialIcons' && node.props && node.props.hoverPrimary) css += `#el-${node.id} .kbb-social-btn:hover{background:${node.props.hoverPrimary}}`;
  if (node.type === 'divider') { const q = node.props || {}; const sel = `#el-${node.id}`; const u = v => /[a-z%]/.test(String(v)) ? v : v + 'px'; const w = q.dWidth || '100'; const wv = /[a-z%]/i.test(String(w)) ? w : w + '%'; const al = q.dAlign || 'center'; const gap = (q.dGap != null && q.dGap !== '') ? q.dGap : '15'; const mg = al === 'center' ? 'margin-left:auto;margin-right:auto' : al === 'right' ? 'margin-left:auto' : 'margin-right:auto'; css += `${sel}{display:flex;align-items:center;width:${wv};${mg};padding-top:${u(gap)};padding-bottom:${u(gap)}}`; const st = q.dStyle || 'solid'; const weight = q.dWeight || '2'; const wn = parseFloat(weight) || 2; const color = q.dColor || '#EADFE3'; let lc; if (st === 'dots') { lc = `height:${u(weight)};background-image:radial-gradient(circle,${color} 42%,transparent 45%);background-size:${wn * 3}px ${wn * 3}px;background-repeat:repeat-x;background-position:center;border:none`; } else { lc = `border-top:${u(weight)} ${st} ${color};height:0`; } css += `${sel} .kbb-dv-line{flex:1;${lc}}`; const add = q.dAdd || 'none'; if (add !== 'none') { const sp = (q.dSpacing != null && q.dSpacing !== '') ? q.dSpacing : '15'; css += `${sel} .kbb-dv-text,${sel} .kbb-dv-icon{margin:0 ${u(sp)};white-space:nowrap;display:inline-flex;align-items:center}`; } if (add === 'text') { if (q.dTextColor) css += `${sel} .kbb-dv-text{color:${q.dTextColor}}`; if (q.dTextSize) css += `${sel} .kbb-dv-text{font-size:${u(q.dTextSize)}}`; if (q.dTextWeight) css += `${sel} .kbb-dv-text{font-weight:${q.dTextWeight}}`; } if (add === 'icon') { css += `${sel} .kbb-dv-icon{color:${q.dIconColor || '#E0567B'};font-size:${u(q.dIconSize || '20')}}`; if (q.dIconRotate) css += `${sel} .kbb-dv-icon svg{transform:rotate(${q.dIconRotate}deg)}`; } }
  if (node.type === 'video') { const q = node.props || {}; const sel = `#el-${node.id}`; const ratio = (q.ratio || '16:9').replace(':', '/'); css += `${sel} .kbb-video-frame{aspect-ratio:${ratio}}`; const filt = []; if (q.fBlur) filt.push(`blur(${/[a-z%]/.test(String(q.fBlur)) ? q.fBlur : q.fBlur + 'px'})`); if (q.fBright) filt.push(`brightness(${parseFloat(q.fBright)}%)`); if (q.fSat) filt.push(`saturate(${parseFloat(q.fSat)}%)`); if (q.fContrast) filt.push(`contrast(${parseFloat(q.fContrast)}%)`); if (filt.length) css += `${sel} .kbb-video-if,${sel} .kbb-video-el,${sel} .kbb-video-facade{filter:${filt.join(' ')}}`; if (q.playColor) css += `${sel} .kbb-video-play{color:${q.playColor}}`; if (q.playSize) css += `${sel} .kbb-video-play{font-size:${/[a-z%]/.test(String(q.playSize)) ? q.playSize : q.playSize + 'px'}}`; }
  if (node.type === 'testimonial') { const q = node.props || {}; const sel = `#el-${node.id}`; const u = v => /[a-z%]/.test(String(v)) ? v : v + 'px'; const align = q.align || 'center'; const pos = q.imgPos || 'top'; const alItems = align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center'; const dir = pos === 'top' ? 'column' : pos === 'right' ? 'row-reverse' : 'row'; css += `${sel}{text-align:${align}}`; css += `${sel} .kbb-testi-meta{display:flex;flex-direction:${dir};gap:${pos === 'top' ? '10px' : '14px'};align-items:${pos === 'top' ? alItems : 'center'};${pos === 'top' ? `justify-content:${alItems}` : ''}}`; if (q.quoteColor) css += `${sel} .kbb-testi-quote{color:${q.quoteColor}}`; if (q.quoteSize) css += `${sel} .kbb-testi-quote{font-size:${u(q.quoteSize)}}`; if (q.nameColor) css += `${sel} .kbb-testi-name{color:${q.nameColor}}`; if (q.nameSize) css += `${sel} .kbb-testi-name{font-size:${u(q.nameSize)}}`; if (q.roleColor) css += `${sel} .kbb-testi-role{color:${q.roleColor}}`; if (q.roleSize) css += `${sel} .kbb-testi-role{font-size:${u(q.roleSize)}}`; if (q.imgSize) css += `${sel} .kbb-testi-img{width:${u(q.imgSize)};height:${u(q.imgSize)}}`; if (q.imgRadius) css += `${sel} .kbb-testi-img{border-radius:${/[a-z%]/.test(String(q.imgRadius)) ? q.imgRadius : q.imgRadius + 'px'}}`; if (q.imgBorderStyle && q.imgBorderStyle !== 'none') css += `${sel} .kbb-testi-img{border:${u(q.imgBorderW || '1')} ${q.imgBorderStyle} ${q.imgBorderColor || '#EADFE3'}}`; if (q.ratingColor) css += `${sel} .kbb-testi-star.on{color:${q.ratingColor}}`; if (q.ratingSize) css += `${sel} .kbb-testi-rating{font-size:${u(q.ratingSize)}}`; }
  if (node.type === 'alert') { const q = node.props || {}; const sel = `#el-${node.id}`; const u = v => /[a-z%]/.test(String(v)) ? v : v + 'px'; if (q.bg) css += `${sel}{background:${q.bg}}`; if (q.accent) css += `${sel}{border-color:${q.accent}}`; if (q.titleColor) css += `${sel} .kbb-alert-title{color:${q.titleColor}}`; if (q.titleSize) css += `${sel} .kbb-alert-title{font-size:${u(q.titleSize)}}`; if (q.descColor) css += `${sel} .kbb-alert-desc{color:${q.descColor}}`; if (q.descSize) css += `${sel} .kbb-alert-desc{font-size:${u(q.descSize)}}`; }
  if (node.type === 'productRail') { const q = node.props || {}; const sel = `#el-${node.id}`; const u = v => /[a-z%]/.test(String(v)) ? v : v + 'px'; if (q.railGap) css += `${sel} .kbb-rail-track{gap:${u(q.railGap)}}`; if (q.cardW) css += `${sel} .kbb-card,${sel} .kbb-ph-card{flex:0 0 ${u(q.cardW)};width:${u(q.cardW)}}`; if (q.cardRadius) css += `${sel} .kbb-card,${sel} .kbb-ph-card{border-radius:${u(q.cardRadius)}}`; if (q.headColor) css += `${sel} .kbb-rail-head{color:${q.headColor}}`; if (q.headSize) css += `${sel} .kbb-rail-head{font-size:${u(q.headSize)}}`; if (q.headAlign) css += `${sel} .kbb-rail-head{text-align:${q.headAlign}}`; }
  if (node.type === 'productGrid') { const q = node.props || {}; const sel = `#el-${node.id}`; const u = v => /[a-z%]/.test(String(v)) ? v : v + 'px'; const cd = q.columns || '4', ct = q.columnsTablet || '3', cm = q.columnsMobile || '2'; const cg = q.colGap ? u(q.colGap) : '14px', rg = q.rowGap ? u(q.rowGap) : '14px'; const blk = (cols, sc) => sc ? `display:flex;flex-wrap:nowrap;overflow-x:auto;gap:${cg};scroll-snap-type:x proximity` : `display:grid;grid-template-columns:repeat(${cols},1fr);gap:${rg} ${cg}`; css += `${sel}{${blk(cd, q.hDesk === '1')}}`; css += `@media(max-width:1024px){${sel}{${blk(ct, q.hTab === '1')}}}`; css += `@media(max-width:640px){${sel}{${blk(cm, q.hMob === '1')}}}`; if (q.hDesk === '1') css += `${sel}>.kbb-card{flex:0 0 220px;scroll-snap-align:start}`; if (q.hTab === '1') css += `@media(max-width:1024px){${sel}>.kbb-card{flex:0 0 240px;scroll-snap-align:start}}`; if (q.hMob === '1') css += `@media(max-width:640px){${sel}>.kbb-card{flex:0 0 72%;scroll-snap-align:start}}`; if (q.vMargin) css += `${sel}>.kbb-card{margin-bottom:${u(q.vMargin)}}`; if (q.textColor) css += `${sel} .kbb-card .cn{color:${q.textColor}}`; if (q.linkColor) css += `${sel} .kbb-card{color:${q.linkColor}}`; if (q.linkHover) css += `${sel} .kbb-card:hover .cn{color:${q.linkHover}}`; if (q.cardAlign) css += `${sel} .kbb-card .cb{text-align:${q.cardAlign}}`; const bx = []; if (q.boxBorderW) { bx.push(`border-width:${u(q.boxBorderW)}`, 'border-style:solid'); } if (q.boxBorderColor) bx.push(`border-color:${q.boxBorderColor}`); if (q.boxRadius) bx.push(`border-radius:${u(q.boxRadius)}`); if (q.boxPad) bx.push(`padding:${u(q.boxPad)}`); if (q.boxBg) bx.push(`background:${q.boxBg}`); const SH = { soft: '0 4px 14px rgba(0,0,0,.06)', medium: '0 8px 24px rgba(0,0,0,.1)', strong: '0 14px 40px rgba(0,0,0,.16)' }; if (q.boxShadow && SH[q.boxShadow]) bx.push(`box-shadow:${SH[q.boxShadow]}`); if (bx.length) css += `${sel} .kbb-card{${bx.join(';')}}`; const bh = []; if (q.boxBgHover) bh.push(`background:${q.boxBgHover}`); if (q.boxBorderHover) bh.push(`border-color:${q.boxBorderHover}`); if (bh.length) css += `${sel} .kbb-card:hover{${bh.join(';')}}`; if(q.imgRatio)css+=`${sel} .kbb-card-thumb{aspect-ratio:${q.imgRatio}}`;if(q.thumbRadius)css+=`${sel} .kbb-card-thumb{border-radius:${u(q.thumbRadius)}}`;if(q.hoverFx==='none')css+=`${sel} .kbb-card:hover .kbb-card-thumb img,${sel} .kbb-card:hover .kbb-card-thumb .im{transform:none}${sel} .kbb-card:hover{transform:none;box-shadow:none}`;else if(q.hoverFx==='lift'||q.hoverFx==='liftzoom')css+=`${sel} .kbb-card{transition:transform .25s,box-shadow .25s}${sel} .kbb-card:hover{transform:translateY(-6px);box-shadow:0 16px 34px rgba(42,34,40,.14)}`;else if(q.hoverFx==='border')css+=`${sel} .kbb-card{transition:border-color .2s,box-shadow .2s}${sel} .kbb-card:hover{border-color:${q.accentColor||'#E0567B'};box-shadow:0 12px 28px rgba(224,86,123,.14)}`;if(q.badgeStyle==='ribbon')css+=`${sel} .kbb-badge-sale{top:16px;right:-36px;left:auto;transform:rotate(45deg);width:140px;text-align:center;border-radius:0;padding:5px 0}`;else if(q.badgeStyle==='square')css+=`${sel} .kbb-badge{border-radius:4px}`;else if(q.badgeStyle==='minimal')css+=`${sel} .kbb-badge{background:rgba(255,255,255,.92);color:#2A2228;box-shadow:0 1px 4px rgba(0,0,0,.12)}`;if(q.priceStyle==='pill')css+=`${sel} .cp{display:inline-flex;align-items:center;gap:6px;background:#FFF0F4;padding:5px 12px;border-radius:20px;margin-top:8px}`;else if(q.priceStyle==='gradient')css+=`${sel} .kbb-card-price{background:linear-gradient(90deg,#e0967f,#d98fae);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}`;if(q.cartStyle==='reveal')css+=`@media(hover:hover){${sel} .kbb-card-cart{opacity:0;transform:translateY(8px);transition:opacity .25s,transform .25s}${sel} .kbb-card:hover .kbb-card-cart{opacity:1;transform:none}}`;else if(q.cartStyle==='bar')css+=`${sel} .kbb-card{position:relative}${sel} .kbb-card-cart{position:absolute;left:0;right:0;bottom:0;margin:0;border-radius:0;transform:translateY(100%);transition:transform .28s}${sel} .kbb-card:hover .kbb-card-cart{transform:none}`;else if(q.cartStyle==='fab')css+=`${sel} .cb{position:relative;padding-top:22px}${sel} .kbb-card-cart{position:absolute;right:12px;top:-22px;margin:0;width:44px;height:44px;border-radius:50%;padding:0;font-size:0;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 16px rgba(224,86,123,.4)}${sel} .kbb-card-cart:after{content:'+';font-size:24px}`;if(q.accentBar==='1')css+=`${sel} .kbb-card{border-left:4px solid ${q.accentColor||'#E0567B'}}`; }
  if (node.type === 'tabs') { const q = node.props || {}; const sel = `#el-${node.id}`; const u = v => /[a-z%]/.test(String(v)) ? v : v + 'px'; if (q.accent) css += `${sel}{--kbb-acc:${q.accent}}`; const al = q.align || 'start'; if ((q.layout || 'horizontal') !== 'vertical') { if (al === 'stretch') css += `${sel} .kbb-tab-title{flex:1}`; else css += `${sel} .kbb-tabs-nav{justify-content:${al === 'center' ? 'center' : al === 'end' ? 'flex-end' : 'flex-start'}}`; } if (q.titleColor) css += `${sel} .kbb-tab-title{color:${q.titleColor}}`; if (q.titleSize) css += `${sel} .kbb-tab-title{font-size:${u(q.titleSize)}}`; if (q.titleWeight) css += `${sel} .kbb-tab-title{font-weight:${q.titleWeight}}`; if (q.titleBg) css += `${sel} .kbb-tab-title{background:${q.titleBg}}`; if (q.titleActiveColor) css += `${sel} .kbb-tab-title.on{color:${q.titleActiveColor}}`; if (q.titleActiveBg) css += `${sel} .kbb-tab-title.on{background:${q.titleActiveBg}}`; if (q.contentColor) css += `${sel} .kbb-tab-panel{color:${q.contentColor}}`; if (q.contentBg) css += `${sel} .kbb-tabs-panels{background:${q.contentBg}}`; if (q.contentPad) css += `${sel} .kbb-tabs-panels{padding:${u(q.contentPad)}}`; if (q.borderColor) css += `${sel} .kbb-tabs-nav{border-color:${q.borderColor}}`; if (q.radius) css += `${sel} .kbb-tabs-panels{border-radius:0 0 ${u(q.radius)} ${u(q.radius)}}`; }
  if (node.type === 'counter') { const q = node.props || {}; const sel = `#el-${node.id}`; const u = v => /[a-z%]/.test(String(v)) ? v : v + 'px'; const al = q.align||'center';
    css += `${sel}{text-align:${al}}`;
    css += `${sel} .kbb-count-num{justify-content:${al==='left'?'flex-start':al==='right'?'flex-end':'center'}}`;
    if (q.numColor) css += `${sel} .kbb-count-num{color:${q.numColor}}`;
    if (q.numSize) css += `${sel} .kbb-count-num{font-size:${u(q.numSize)}}`;
    if (q.numWeight) css += `${sel} .kbb-count-num{font-weight:${q.numWeight}}`;
    if (q.titleColor) css += `${sel} .kbb-count-title{color:${q.titleColor}}`;
    if (q.titleSize) css += `${sel} .kbb-count-title{font-size:${u(q.titleSize)}}`;
  }
  if (node.type === 'countdown') { const q = node.props || {}; const sel = `#el-${node.id}`; const u = v => /[a-z%]/.test(String(v)) ? v : v + 'px'; const al = q.align||'center';
    css += `${sel}{text-align:${al}}`;
    css += `${sel}{--cd-gap:${u(q.gap||'10')};--cd-rad:${u(q.radius||'10')};--cd-pad:${u(q.boxPad||'14')};--cd-bg:${q.boxBg||'#2A2228'};--cd-dcolor:${q.digitColor||'#fff'};--cd-dsize:${u(q.digitSize||'34')};--cd-lcolor:${q.labelColor||'#fff'};--cd-lsize:${u(q.labelSize||'12')}}`;
  }
  if (node.type === 'starRating') { const q = node.props || {}; const sel = `#el-${node.id}`; const u = v => /[a-z%]/.test(String(v)) ? v : v + 'px';
    css += `${sel}{--rt-size:${u(q.size||'22')};--rt-gap:${u(q.gap||'4')};--rt-color:${q.color||'#F5A623'};--rt-empty:${q.emptyColor||'#E0DAD0'};text-align:${q.align||'left'}}`;
    if (q.titleColor) css += `${sel} .kbb-rating-title{color:${q.titleColor}}`;
    if (q.titleSize) css += `${sel} .kbb-rating-title{font-size:${u(q.titleSize)}}`;
  }
  if (node.type === 'progress') { const q = node.props || {}; const sel = `#el-${node.id}`; const u = v => /[a-z%]/.test(String(v)) ? v : v + 'px';
    css += `${sel}{--pg-track:${q.trackColor||'#F3E7EC'};--pg-bar:${q.barColor||'#E0567B'};--pg-rad:${u(q.radius||'10')};--pg-h:${u(q.height||'16')};--pg-pct:${q.pctColor||'#fff'};--pg-gap:${u(q.gap||'16')}}`;
    if (q.titleColor) css += `${sel} .kbb-prog-top{color:${q.titleColor}}`;
    if (q.titleSize) css += `${sel} .kbb-prog-top{font-size:${u(q.titleSize)}}`;
  }
  if (node.type === 'carousel') { const q = node.props || {}; const sel = `#el-${node.id}`; const u = v => /[a-z%]/.test(String(v)) ? v : v + 'px';
    if (q.accent) css += `${sel}{--kbb-acc:${q.accent}}`;
    css += `${sel}{--per:${q.perView||'3'};--gap:${u(q.gap||'16')};--rad:${u(q.radius||'10')}}`;
    if (q.perTablet) css += `@media(max-width:1024px){${sel}{--per:${q.perTablet}}}`;
    if (q.perMobile) css += `@media(max-width:640px){${sel}{--per:${q.perMobile}}}`;
    if (q.animSpeed) css += `${sel} .kbb-car-track{transition:transform ${q.animSpeed}ms ease}`;
    if (q.imageFit==='contain') css += `${sel} .kbb-car-img{object-fit:contain}`;
    if (q.imageHeight) css += `${sel} .kbb-car-img,${sel} .kbb-car-ph{height:${u(q.imageHeight)};aspect-ratio:auto}`;
    else if (q.aspect) css += `${sel} .kbb-car-img,${sel} .kbb-car-ph{aspect-ratio:${q.aspect}}`;
    if (q.arrowColor) css += `${sel} .kbb-car-arrow{color:${q.arrowColor}}`;
    if (q.arrowBg) css += `${sel} .kbb-car-arrow{background:${q.arrowBg}}`;
    if (q.arrowSize) css += `${sel} .kbb-car-arrow{width:${u(q.arrowSize)};height:${u(q.arrowSize)}}`;
    if (q.dotColor) css += `${sel} .kbb-car-dot{background:${q.dotColor}}`;
    if (q.dotActive) css += `${sel} .kbb-car-dot.on{background:${q.dotActive}}`;
    if (q.captionColor) css += `${sel} .kbb-car-cap{color:${q.captionColor}}`;
    if (q.captionAlign) css += `${sel} .kbb-car-cap{text-align:${q.captionAlign}}`;
  }
  if (node.type === 'accordion') { const q = node.props || {}; const sel = `#el-${node.id}`; const u = v => /[a-z%]/.test(String(v)) ? v : v + 'px';
    if (q.accent) css += `${sel}{--kbb-acc:${q.accent}}`;
    if (q.itemSpace) css += `${sel} .kbb-acc-item{margin-bottom:${u(q.itemSpace)}}`;
    if (q.borderW) css += `${sel} .kbb-acc-item{border-width:${u(q.borderW)};border-style:solid}`;
    if (q.borderColor) css += `${sel} .kbb-acc-item{border-color:${q.borderColor}}`;
    if (q.radius) css += `${sel} .kbb-acc-item{border-radius:${u(q.radius)}}`;
    if (q.titleColor) css += `${sel} .kbb-acc-head{color:${q.titleColor}}`;
    if (q.titleHoverColor) css += `${sel} .kbb-acc-head:hover{color:${q.titleHoverColor}}`;
    if (q.titleActiveColor) css += `${sel} .kbb-acc-item.on>.kbb-acc-head{color:${q.titleActiveColor}}`;
    if (q.titleBg) css += `${sel} .kbb-acc-head{background:${q.titleBg}}`;
    if (q.titleActiveBg) css += `${sel} .kbb-acc-item.on>.kbb-acc-head{background:${q.titleActiveBg}}`;
    if (q.titleSize) css += `${sel} .kbb-acc-head{font-size:${u(q.titleSize)}}`;
    if (q.titleWeight) css += `${sel} .kbb-acc-head{font-weight:${q.titleWeight}}`;
    if (q.titlePad) css += `${sel} .kbb-acc-head{padding:${u(q.titlePad)}}`;
    if (q.iconColor) css += `${sel} .kbb-acc-ico{color:${q.iconColor}}`;
    if (q.iconActiveColor) css += `${sel} .kbb-acc-item.on .kbb-acc-ico{color:${q.iconActiveColor}}`;
    if (q.contentColor) css += `${sel} .kbb-acc-body{color:${q.contentColor}}`;
    if (q.contentBg) css += `${sel} .kbb-acc-body{background:${q.contentBg}}`;
    if (q.contentPad) css += `${sel} .kbb-acc-body{padding:${u(q.contentPad)}}`;
  }
  const r = kids => { let h = ''; for (const c of kids || []) { const o = renderNode(c, ctx); h += o.html; css += o.css; } return h; };
  const fn = R[node.type] || (nn => `<!-- kbb: unknown element "${esc(nn.type)}" -->`);
  let html = fn(node, r, ctx);
  const extra = (node.props && node.props.cssClass) ? esc(node.props.cssClass) : '';
  const at = attrsStr(node);
  if (extra) html = html.replace('class="kbb-el', 'class="kbb-el ' + extra);
  if (at) html = html.replace(`id="el-${node.id}"`, `id="el-${node.id}"${at}`);
  return { html, css };
}
export function renderDoc(doc, opts = {}) {
  if (!doc || !doc.root) return { html: '', css: '' };
  const blocks = opts.blocks || {};
  const root = inlineBlocks(doc.root, blocks);
  let html = '', css = '';
  for (const n of root) { const o = renderNode(n, {}); html += o.html; css += o.css; }
  return { html, css: css + ((doc.settings && doc.settings.css) || '') };
}

export const BASE_CSS = `
.kbb-el{box-sizing:border-box}
.kbb-section{padding:0}
.kbb-sec-inner{margin:0 auto;padding:0 20px}
.kbb-col{display:flex;flex-direction:column;gap:14px;min-width:0;position:relative}
.kbb-col-link{position:absolute;inset:0;z-index:1}
.kbb-container{max-width:1160px;margin:0 auto;padding:0 20px}
.kbb-cols{display:grid;grid-template-columns:repeat(var(--cols,2),1fr);gap:20px}
.kbb-grid{display:grid;grid-template-columns:repeat(var(--cols,3),1fr);gap:18px}
.kbb-heading{font-family:'Poppins',sans-serif;font-weight:700;letter-spacing:-.02em;color:#2A2228;margin:0}
.kbb-heading.kbb-h-small{font-size:15px}.kbb-heading.kbb-h-medium{font-size:19px}.kbb-heading.kbb-h-large{font-size:29px}.kbb-heading.kbb-h-xl{font-size:39px}.kbb-heading.kbb-h-xxl{font-size:59px}
.kbb-heading a{color:inherit;text-decoration:none}
.kbb-text{color:#5E545A;line-height:1.6}
.kbb-img-el{display:inline-block;max-width:100%;height:auto;vertical-align:top}
.kbb-fig{margin:0}.kbb-img-cap{font-size:13px;color:#8C828A;margin-top:8px}
.kbb-btn{display:inline-flex;align-items:center;gap:8px;background:#E0567B;color:#fff;font-weight:600;padding:11px 24px;border-radius:99px;text-decoration:none;font-family:'Poppins',sans-serif;transition:transform .25s,background .2s,box-shadow .25s,filter .2s}
.kbb-btn.kbb-btn-xs{padding:6px 14px;font-size:12px}.kbb-btn.kbb-btn-sm{padding:8px 18px;font-size:13px}.kbb-btn.kbb-btn-md{padding:11px 24px;font-size:14px}.kbb-btn.kbb-btn-lg{padding:14px 32px;font-size:16px}.kbb-btn.kbb-btn-xl{padding:18px 42px;font-size:18px}
.kbb-btn.kbb-btn-info{background:#2f7ff0}.kbb-btn.kbb-btn-success{background:#15a85a}.kbb-btn.kbb-btn-warning{background:#e6941a}.kbb-btn.kbb-btn-danger{background:#d33a4b}
.kbb-btn.kbb-btn-just{display:flex;width:100%;justify-content:center}
.kbb-anim-grow:hover{transform:scale(1.08)}.kbb-anim-shrink:hover{transform:scale(.92)}.kbb-anim-float:hover{transform:translateY(-6px)}
.kbb-anim-pulse:hover{animation:kbb-pulse 1s infinite}.kbb-anim-bob:hover{animation:kbb-bob .6s infinite alternate}
@keyframes kbb-pulse{0%{transform:scale(1)}50%{transform:scale(1.06)}100%{transform:scale(1)}}@keyframes kbb-bob{from{transform:translateY(0)}to{transform:translateY(-5px)}}
.kbb-btn:hover{filter:brightness(.93)}
.kbb-icon{line-height:1}
.kbb-icon-glyph svg{fill:currentColor;width:1em;height:1em;display:block}
.kbb-icon-box{transition:all .25s}
.kbb-glyph-img{width:1em;height:1em;object-fit:contain;display:inline-block;vertical-align:middle}
.kbb-divider{display:flex;align-items:center;width:100%}
.kbb-dv-line{flex:1;border-top:2px solid #EADFE3;height:0}
.kbb-dv-text{font-family:'Poppins',sans-serif;white-space:nowrap;margin:0 15px;color:#2A2228}
.kbb-dv-icon{display:inline-flex;margin:0 15px;color:#E0567B}
.kbb-dv-icon svg{width:1em;height:1em}.kbb-dv-icon .kbb-glyph-img{width:1em;height:1em}
.kbb-video{width:100%}
.kbb-video-frame{position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:12px;background:#000}
.kbb-video-if,.kbb-video-el,.kbb-video-facade{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
.kbb-video-el{object-fit:cover}
.kbb-video-facade{background-size:cover;background-position:center;cursor:pointer;display:flex;align-items:center;justify-content:center}
.kbb-video-play{color:#fff;font-size:56px;line-height:0;transition:transform .2s}
.kbb-video-facade:hover .kbb-video-play{transform:scale(1.08)}
.kbb-video-lb{position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;cursor:pointer}
.kbb-video-lb-in{position:relative;width:min(960px,100%);aspect-ratio:16/9}
.kbb-video-lb-in iframe,.kbb-video-lb-in video{width:100%;height:100%;border:0;border-radius:8px;background:#000}
.kbb-testi{font-family:'Poppins',sans-serif}
.kbb-testi-content{margin-bottom:16px}
.kbb-testi-quote{font-size:18px;line-height:1.6;color:#2A2228;margin:0;font-style:italic}
.kbb-testi-meta{display:flex;flex-direction:column;align-items:center;gap:10px}
.kbb-testi-img{width:64px;height:64px;border-radius:50%;overflow:hidden;flex:none}
.kbb-testi-img img{width:100%;height:100%;object-fit:cover;display:block}
.kbb-testi-name{font-weight:700;color:#2A2228}
.kbb-testi-role{color:#8C828A;font-size:13px}
.kbb-testi-rating{display:inline-flex;gap:2px;font-size:15px;margin-bottom:3px}
.kbb-testi-star{color:#E3DADF;line-height:0}.kbb-testi-star.on{color:#FFB400}
.kbb-imagebox{text-align:center;position:relative}
.kbb-imgbox-content{min-width:0}
.kbb-imgbox-title{font-family:'Poppins',sans-serif;font-weight:600;font-size:17px;color:#2A2228;margin:0 0 6px}
.kbb-imgbox-desc{margin:0;color:#5E545A;font-size:13px;line-height:1.6}
.kbb-imgbox-img{display:block;max-width:100%;height:auto}
.kbb-imgbox-ph{width:100%;min-height:120px;aspect-ratio:16/10;background:linear-gradient(135deg,#FFF0F4,#FCE0E8);border-radius:12px}
.kbb-imgbox-link{position:absolute;inset:0;z-index:2}
.kbb-iconbox{position:relative}
.kbb-ib-content{min-width:0}
.kbb-ib-title{font-family:'Poppins',sans-serif;font-weight:600;font-size:17px;color:#2A2228;margin:0 0 5px}
.kbb-ib-desc{margin:0;color:#5E545A;font-size:13px;line-height:1.6}
.kbb-ib-box svg{width:1em;height:1em;fill:currentColor}
.kbb-ib-link{position:absolute;inset:0;z-index:2}
.kbb-imagebox h4{font-family:'Poppins',sans-serif;font-weight:600;font-size:17px;color:#2A2228;margin:0 0 5px}
.kbb-imagebox p{color:#5E545A;font-size:13px;margin:0}
.kbb-imagebox .im{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:12px;margin-bottom:10px;background:#FFF8F5}
.kbb-list{list-style:none;display:flex;flex-direction:column;gap:8px;padding:0;margin:0}
.kbb-list li{display:flex;gap:9px;align-items:center;color:#3a333a}
.kbb-list li::before{content:'✓';color:#15a85a;font-weight:800}
.kbb-iconlist{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
.kbb-il-item{display:flex}
.kbb-il-link{display:inline-flex;align-items:center;text-decoration:none;color:inherit}
.kbb-il-icon{display:inline-flex;color:#E0567B;margin-right:10px;font-size:16px}
.kbb-il-icon svg{width:1em;height:1em}.kbb-il-icon .kbb-glyph-img{width:1em;height:1em}
.kbb-il-text{font-family:'Poppins',sans-serif;font-size:14px;color:#2A2228;line-height:1.5}
.kbb-social{display:flex;flex-wrap:wrap;gap:8px}
.kbb-social-btn{display:inline-flex;align-items:center;justify-content:center;line-height:1;text-decoration:none;transition:.2s}
.kbb-social-btn svg{width:1em;height:1em}
.kbb-share{display:flex;flex-wrap:wrap;gap:8px}
.kbb-share-btn{display:inline-flex;align-items:center;gap:7px;justify-content:center;line-height:1;text-decoration:none;transition:.2s;font-weight:600;cursor:pointer}
.kbb-share-btn svg{width:1em;height:1em}
.kbb-share-ic{display:inline-flex}.kbb-share-tx{font-size:.72em;font-family:'Poppins',sans-serif}
.kbb-alert{position:relative;display:flex;align-items:flex-start;gap:12px;padding:15px 16px;border-radius:10px;border-left:4px solid #2196F3;background:#E8F4FD;color:#0B3C5D;font-family:'Poppins',sans-serif}
.kbb-alert-body{flex:1;display:flex;flex-direction:column;gap:3px;min-width:0}
.kbb-alert-title{font-weight:700;font-size:15px}
.kbb-alert-desc{font-size:13.5px;line-height:1.5;opacity:.92}
.kbb-alert-x{flex:none;background:none;border:0;font-size:20px;line-height:1;cursor:pointer;color:inherit;opacity:.55;padding:0 2px}
.kbb-alert-x:hover{opacity:1}
.kbb-alert[data-type="success"]{background:#EAF7EE;border-color:#4CAF50;color:#1E4620}
.kbb-alert[data-type="warning"]{background:#FFF6E5;border-color:#FF9800;color:#7A4F00}
.kbb-alert[data-type="danger"]{background:#FDECEA;border-color:#F44336;color:#7A1C13}
.kbb-quote{background:#FFF8F5;border-radius:16px;padding:22px;text-align:center}
.kbb-quote .q{font-family:'Playfair Display',serif;font-size:17px;color:#2A2228;line-height:1.5}
.kbb-quote .who{margin-top:12px;font-weight:600;font-size:13px}
.kbb-quote .role{color:#8C828A;font-size:12px}
.kbb-video{aspect-ratio:16/9;background:#111;border-radius:12px;overflow:hidden}
.kbb-rail-head{font-family:'Poppins',sans-serif;font-weight:700;font-size:20px;color:#2A2228;margin-bottom:14px}
.kbb-rail-track{display:flex;gap:14px;overflow-x:auto;padding-bottom:6px;scroll-snap-type:x proximity}
.kbb-rail .kbb-card{flex:0 0 200px;scroll-snap-align:start}
.kbb-pgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.kbb-card{border:1px solid rgba(42,34,40,.06);border-radius:14px;overflow:hidden;text-decoration:none;color:#2A2228;display:block}
.kbb-card img{width:100%;aspect-ratio:1;object-fit:cover;background:#FFF8F5}
.kbb-card .cb{padding:10px}
.kbb-card .cn{font-size:13px;font-weight:600;font-family:'Poppins',sans-serif}
.kbb-card .cp{font-size:13px;color:#C13E63;font-weight:700;margin-top:3px}
.kbb-card{background:#fff;transition:.18s}
.kbb-card-thumb{position:relative;aspect-ratio:1;background:#FFF8F5;overflow:hidden}
.kbb-card-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.kbb-badge{position:absolute;top:9px;font-size:9.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;padding:4px 9px;border-radius:20px;font-family:'Poppins',sans-serif;color:#fff;z-index:2;box-shadow:0 2px 8px rgba(0,0,0,.18)}
.kbb-badge-new{left:9px;background:linear-gradient(135deg,#1cc36a,#12965a)}.kbb-badge-sale{right:9px;background:linear-gradient(135deg,#ff6f91,#C13E63)}
.kbb-card-cat{font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:#8C828A;font-weight:600;margin-bottom:2px}
.kbb-card-brand{color:#8C828A;font-weight:700}
.kbb-card-sdesc{font-size:11.5px;color:#8C828A;margin-top:3px;line-height:1.4}
.kbb-card-rate{margin-top:4px;display:flex;align-items:center;gap:4px;font-size:12px}
.kbb-crate{letter-spacing:1px}.kbb-cstar{color:#E3DADF}.kbb-cstar.on{color:#FFB400}
.kbb-card-rc{color:#8C828A;font-size:11px}
.kbb-card-reg{color:#b3aab0;font-weight:500;text-decoration:line-through;font-size:12px}
.kbb-card-price{color:#C13E63;font-weight:700}
.kbb-card-cart{margin-top:8px;display:block;text-align:center;border:0;background:#E0567B;color:#fff;border-radius:9px;padding:8px;font-weight:600;font-size:12px;cursor:pointer;font-family:'Poppins',sans-serif}
.kbb-pgrid .kbb-card{display:flex;flex-direction:column;height:100%}
.kbb-pgrid .kbb-card>.kbb-card-thumb{flex:none}
.kbb-pgrid .kbb-card>.cb{flex:1;display:flex;flex-direction:column}
.kbb-pgrid .kbb-card>.cb>.cp{margin-top:auto}
.kbb-pgrid[data-skin="overlay"] .kbb-card{position:relative;border:0;border-radius:16px;overflow:hidden}
.kbb-pgrid[data-skin="overlay"] .kbb-card-thumb{aspect-ratio:3/4}
.kbb-pgrid[data-skin="overlay"] .cb{position:absolute;left:0;right:0;bottom:0;padding:14px;background:linear-gradient(to top,rgba(0,0,0,.82),rgba(0,0,0,.15) 62%,transparent)}
.kbb-pgrid[data-skin="overlay"] .cn,.kbb-pgrid[data-skin="overlay"] .kbb-card-brand,.kbb-pgrid[data-skin="overlay"] .cp,.kbb-pgrid[data-skin="overlay"] .kbb-card-price{color:#fff}
.kbb-pgrid[data-skin="overlay"] .kbb-card-cat{color:rgba(255,255,255,.82)}
.kbb-pgrid[data-skin="overlay"] .kbb-card-reg{color:rgba(255,255,255,.6)}
.kbb-pgrid[data-skin="overlay"] .kbb-card-rc{color:rgba(255,255,255,.75)}
.kbb-pgrid[data-skin="spotlight"] .kbb-card{border:0;border-radius:18px;box-shadow:0 10px 30px rgba(42,34,40,.10);overflow:hidden;transition:transform .25s,box-shadow .25s}
.kbb-pgrid[data-skin="spotlight"] .kbb-card:hover{transform:translateY(-6px);box-shadow:0 20px 44px rgba(42,34,40,.16)}
.kbb-pgrid[data-skin="spotlight"] .cp{display:inline-flex;align-items:center;gap:6px;background:#FFF0F4;padding:5px 12px;border-radius:20px;margin-top:8px}
.kbb-pgrid[data-skin="editorial"] .kbb-card{border:0;background:none;text-align:center}
.kbb-pgrid[data-skin="editorial"] .cb{padding:14px 6px}
.kbb-pgrid[data-skin="editorial"] .kbb-card-brand{display:block;text-transform:uppercase;letter-spacing:.18em;font-size:10px;color:#8C828A;margin-bottom:4px}
.kbb-pgrid[data-skin="editorial"] .cn{font-weight:500}
.kbb-pgrid[data-skin="editorial"] .kbb-card-rate,.kbb-pgrid[data-skin="editorial"] .cp{justify-content:center}
.kbb-pgrid[data-skin="editorial"] .kbb-card-thumb{overflow:hidden}
.kbb-pgrid[data-skin="editorial"] .kbb-card img,.kbb-pgrid[data-skin="editorial"] .kbb-card .im{transition:transform .5s}
.kbb-pgrid[data-skin="editorial"] .kbb-card:hover img,.kbb-pgrid[data-skin="editorial"] .kbb-card:hover .im{transform:scale(1.06)}
.kbb-pgrid[data-skin="minimal"] .kbb-card{border:0;background:none}
.kbb-pgrid[data-skin="minimal"] .kbb-card-thumb{border-radius:12px}
.kbb-pgrid[data-skin="minimal"] .cb{padding:12px 2px}
.kbb-pgrid[data-skin="horizontal"]{grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr))!important}
.kbb-pgrid[data-skin="horizontal"] .kbb-card{display:grid;grid-template-columns:40% 1fr;min-height:148px;border:1px solid rgba(42,34,40,.08);border-radius:14px;overflow:hidden;background:#fff}
.kbb-pgrid[data-skin="horizontal"] .kbb-card-thumb{aspect-ratio:auto;height:100%;border-radius:0}
.kbb-pgrid[data-skin="horizontal"] .kbb-card-thumb img,.kbb-pgrid[data-skin="horizontal"] .kbb-card-thumb .im{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.kbb-pgrid[data-skin="horizontal"] .cb{padding:14px;justify-content:center}
.kbb-pgrid .kbb-card{transition:transform .25s ease,box-shadow .25s ease}
.kbb-pgrid .kbb-card-thumb img{transition:transform .6s cubic-bezier(.2,.7,.2,1)}
.kbb-pgrid .kbb-card:hover .kbb-card-thumb img{transform:scale(1.06)}
.kbb-pgrid[data-skin="classic"] .kbb-card:hover,.kbb-pgrid[data-skin="minimal"] .kbb-card:hover,.kbb-pgrid[data-skin="editorial"] .kbb-card:hover{box-shadow:0 14px 34px rgba(42,34,40,.12)}
.kbb-pgrid[data-skin="overlay"] .kbb-card:hover{transform:translateY(-4px)}
.kbb-pgrid[data-skin="editorial"] .cn{position:relative;padding-bottom:8px}
.kbb-pgrid[data-skin="editorial"] .cn:after{content:'';position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:26px;height:2px;background:var(--kbb-acc,#E0567B);opacity:.5}
.kbb-pgrid[data-skin="classic"] .kbb-card{background:linear-gradient(180deg,#fff,#fffafc)}
.kbb-pgrid[data-skin="overlay"] .cb{background:linear-gradient(to top,rgba(18,10,14,.9),rgba(18,10,14,.22) 55%,transparent)}
.kbb-pgrid[data-skin="overlay"] .kbb-card-brand{text-transform:uppercase;letter-spacing:.12em;font-size:10px;opacity:.92}
.kbb-pgrid[data-skin="overlay"] .cn{font-size:14px;font-weight:600}
.kbb-pgrid[data-skin="spotlight"] .kbb-card{background:#fff;box-shadow:0 6px 16px rgba(42,34,40,.07),0 16px 40px rgba(42,34,40,.09)}
.kbb-pgrid[data-skin="soft"] .kbb-card{border:0;background:#FFF0F4;border-radius:18px;padding:10px}
.kbb-pgrid[data-skin="soft"] .kbb-card-thumb{border-radius:12px;background:#fff}
.kbb-pgrid[data-skin="soft"] .cb{padding:12px 6px 4px}
.kbb-pgrid[data-skin="soft"] .kbb-card:hover{background:#ffe6ee;box-shadow:0 14px 32px rgba(224,86,123,.16);transform:translateY(-3px)}
.kbb-pgrid[data-skin="bold"] .kbb-card{border:0;background:#241b20;border-radius:16px;overflow:hidden;color:#fff}
.kbb-pgrid[data-skin="bold"] .cn,.kbb-pgrid[data-skin="bold"] .kbb-card-price{color:#fff}
.kbb-pgrid[data-skin="bold"] .kbb-card-brand{color:#d9b8c4}
.kbb-pgrid[data-skin="bold"] .kbb-card-cat{color:#9a8890}
.kbb-pgrid[data-skin="bold"] .kbb-card-price{color:#ffcf8f}
.kbb-pgrid[data-skin="bold"] .kbb-card-reg{color:rgba(255,255,255,.45)}
.kbb-pgrid[data-skin="bold"] .kbb-card-rc{color:rgba(255,255,255,.6)}
.kbb-pgrid[data-skin="bold"] .kbb-card:hover{box-shadow:0 20px 44px rgba(36,27,32,.45)}
.kbb-pgrid[data-skin="glass"] .kbb-card{position:relative;border:0;border-radius:18px;overflow:hidden}
.kbb-pgrid[data-skin="glass"] .kbb-card-thumb{aspect-ratio:3/4}
.kbb-pgrid[data-skin="glass"] .cb{position:absolute;left:10px;right:10px;bottom:10px;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.16);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.35)}
.kbb-pgrid[data-skin="glass"] .cn,.kbb-pgrid[data-skin="glass"] .kbb-card-brand,.kbb-pgrid[data-skin="glass"] .cp,.kbb-pgrid[data-skin="glass"] .kbb-card-price{color:#fff}
.kbb-pgrid[data-skin="glass"] .kbb-card-cat{color:rgba(255,255,255,.85)}
.kbb-pgrid[data-skin="glass"] .kbb-card-reg{color:rgba(255,255,255,.65)}
.kbb-pgrid[data-skin="glass"] .kbb-card-rc{color:rgba(255,255,255,.82)}
.kbb-pgrid[data-skin="glass"] .kbb-card-cart{background:rgba(255,255,255,.9);color:#2A2228;margin-top:8px}
.kbb-pgrid[data-skin="split"] .kbb-card{border:0;border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 8px 22px rgba(42,34,40,.08)}
.kbb-pgrid[data-skin="split"] .cb{background:#FFF0F4;padding:14px}
.kbb-pgrid[data-skin="split"] .kbb-card-cat{color:#C13E63}
.kbb-pgrid[data-skin="split"] .cp{display:inline-flex;align-items:center;gap:6px;background:#E0567B;padding:5px 12px;border-radius:20px;margin-top:8px}
.kbb-pgrid[data-skin="split"] .cp .kbb-card-price{color:#fff}
.kbb-pgrid[data-skin="split"] .cp .kbb-card-reg{color:rgba(255,255,255,.72)}
.kbb-pgrid[data-skin="round"] .kbb-card{border:0;background:none;text-align:center}
.kbb-pgrid[data-skin="round"] .kbb-card-thumb{width:66%;margin:8px auto 0;aspect-ratio:1;border-radius:50%;box-shadow:0 12px 28px rgba(42,34,40,.16)}
.kbb-pgrid[data-skin="round"] .cb{padding:14px 8px}
.kbb-pgrid[data-skin="round"] .kbb-card-rate,.kbb-pgrid[data-skin="round"] .cp{justify-content:center;display:flex}
.kbb-pgrid[data-skin="round"] .kbb-badge{top:4px}
.kbb-pgrid[data-skin="polaroid"] .kbb-card{background:#fff;border:0;border-radius:4px;padding:10px 10px 4px;box-shadow:0 6px 18px rgba(42,34,40,.12);transition:transform .3s,box-shadow .3s}
.kbb-pgrid[data-skin="polaroid"] .kbb-card-thumb{border-radius:2px}
.kbb-pgrid[data-skin="polaroid"] .cb{padding:12px 4px 10px;text-align:center}
.kbb-pgrid[data-skin="polaroid"] .kbb-card:hover{transform:rotate(-1.5deg) translateY(-4px);box-shadow:0 16px 34px rgba(42,34,40,.2)}
.kbb-pgrid[data-skin="polaroid"] .kbb-card-rate,.kbb-pgrid[data-skin="polaroid"] .cp{justify-content:center;display:flex}
.kbb-pgrid[data-skin="stacked"] .kbb-card{border:0;background:none}
.kbb-pgrid[data-skin="stacked"] .kbb-card-thumb{border-radius:16px;overflow:hidden}
.kbb-pgrid[data-skin="stacked"] .cb{position:relative;margin:-42px 12px 0;background:#fff;border-radius:14px;padding:14px;box-shadow:0 10px 28px rgba(42,34,40,.14);transition:transform .25s}
.kbb-pgrid[data-skin="stacked"] .kbb-card:hover .cb{transform:translateY(-4px)}
.kbb-pgrid[data-skin="petal"] .kbb-card{border:0;background:#FFF4F8;border-radius:20px;padding:12px;text-align:center}
.kbb-pgrid[data-skin="petal"] .kbb-card-thumb{border-radius:48% 52% 46% 54% / 56% 46% 54% 44%;background:#fff;transition:border-radius .6s ease}
.kbb-pgrid[data-skin="petal"] .kbb-card:hover .kbb-card-thumb{border-radius:54% 46% 52% 48% / 46% 56% 44% 54%}
.kbb-pgrid[data-skin="petal"] .cb{padding:12px 6px 4px}
.kbb-pgrid[data-skin="petal"] .kbb-card-rate,.kbb-pgrid[data-skin="petal"] .cp{justify-content:center;display:flex}
.kbb-pgrid[data-skin="glow"] .kbb-card{border:0;background:radial-gradient(130% 90% at 50% 8%, #FFE3EE 0%, #FFF6FA 55%, #fff 100%);border-radius:20px;text-align:center;padding:16px 14px 6px}
.kbb-pgrid[data-skin="glow"] .kbb-card-thumb{border-radius:16px;box-shadow:0 16px 32px rgba(224,86,123,.20)}
.kbb-pgrid[data-skin="glow"] .cb{padding:12px 4px 4px}
.kbb-pgrid[data-skin="glow"] .kbb-card-rate,.kbb-pgrid[data-skin="glow"] .cp{justify-content:center;display:flex}
.kbb-pgrid[data-skin="luxe"] .kbb-card{border:1px solid #E5D2A8;background:#FFFDF8;border-radius:6px;padding:10px}
.kbb-pgrid[data-skin="luxe"] .kbb-card-thumb{border-radius:3px}
.kbb-pgrid[data-skin="luxe"] .cb{padding:12px 4px 4px;text-align:center}
.kbb-pgrid[data-skin="luxe"] .kbb-card-brand{display:block;text-transform:uppercase;letter-spacing:.22em;font-size:9.5px;color:#B8942E;margin-bottom:5px}
.kbb-pgrid[data-skin="luxe"] .cn{font-weight:500}
.kbb-pgrid[data-skin="luxe"] .kbb-card-price{color:#9A7B1F}
.kbb-pgrid[data-skin="luxe"] .kbb-card-rate,.kbb-pgrid[data-skin="luxe"] .cp{justify-content:center;display:flex}
.kbb-pgrid[data-skin="luxe"] .kbb-card:hover{box-shadow:0 12px 30px rgba(184,148,46,.18)}
.kbb-pgrid[data-skin="pastel"] .kbb-card{border:0;background:linear-gradient(160deg,#F3E7FF,#FFE8F1 55%,#E7FBF3);border-radius:20px;padding:12px}
.kbb-pgrid[data-skin="pastel"] .kbb-card-thumb{border-radius:14px;background:rgba(255,255,255,.6)}
.kbb-pgrid[data-skin="pastel"] .cb{padding:12px 6px 4px}
.kbb-pgrid[data-skin="pastel"] .cp{display:inline-flex;align-items:center;gap:6px;background:#fff;padding:5px 12px;border-radius:20px;margin-top:8px;box-shadow:0 4px 12px rgba(0,0,0,.05)}
.kbb-pgrid[data-skin="rosegold"] .kbb-card{border:0;background:#fff;border-radius:16px;overflow:hidden;position:relative;box-shadow:0 6px 18px rgba(42,34,40,.07)}
.kbb-pgrid[data-skin="rosegold"] .kbb-card:before{content:'';position:absolute;top:0;left:0;right:0;height:4px;background:linear-gradient(90deg,#f7c6a8,#e8a0b0,#d98fae,#f0b9c8);z-index:3}
.kbb-pgrid[data-skin="rosegold"] .cb{padding:13px}
.kbb-pgrid[data-skin="rosegold"] .kbb-card-price{background:linear-gradient(90deg,#e0967f,#d98fae);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:#d98fae}
.kbb-pgrid[data-skin="rosegold"] .kbb-card:hover{box-shadow:0 14px 34px rgba(217,143,174,.25)}
.kbb-pgrid[data-skin="actions"] .kbb-card{position:relative;border:1px solid rgba(42,34,40,.08);border-radius:14px;overflow:hidden;background:#fff}
.kbb-pgrid[data-skin="actions"] .cb{padding:12px 12px 14px}
.kbb-pgrid[data-skin="actions"] .kbb-card-cart{position:absolute;left:0;right:0;bottom:0;margin:0;border-radius:0;transform:translateY(100%);transition:transform .28s ease}
.kbb-pgrid[data-skin="actions"] .kbb-card:hover .kbb-card-cart{transform:none}
.kbb-pgrid[data-skin="ribbon"] .kbb-card{border:1px solid rgba(42,34,40,.1);border-radius:12px;overflow:hidden;background:#fff}
.kbb-pgrid[data-skin="ribbon"] .kbb-badge-sale{top:16px;right:-36px;left:auto;transform:rotate(45deg);width:140px;text-align:center;border-radius:0;padding:5px 0;box-shadow:0 2px 6px rgba(0,0,0,.2)}
.kbb-pgrid[data-skin="frame"] .kbb-card{border:0;background:#fff;padding:14px;position:relative}
.kbb-pgrid[data-skin="frame"] .kbb-card:before{content:'';position:absolute;inset:8px;border:1px solid #E7D9DE;pointer-events:none;z-index:2}
.kbb-pgrid[data-skin="frame"] .cb{text-align:center;padding:14px 6px 4px}
.kbb-pgrid[data-skin="frame"] .kbb-card-rate,.kbb-pgrid[data-skin="frame"] .cp{justify-content:center;display:flex}
.kbb-pgrid[data-skin="duotone"] .kbb-card{border:0;border-radius:14px;overflow:hidden;background:#fff}
.kbb-pgrid[data-skin="duotone"] .kbb-card-thumb:after{content:'';position:absolute;inset:0;background:rgba(224,86,123,.3);mix-blend-mode:multiply;transition:opacity .4s;z-index:1;pointer-events:none}
.kbb-pgrid[data-skin="duotone"] .kbb-card:hover .kbb-card-thumb:after{opacity:0}
.kbb-pgrid[data-skin="magazine"] .kbb-card{border:0;background:none}
.kbb-pgrid[data-skin="magazine"] .kbb-card-thumb{border-radius:10px}
.kbb-pgrid[data-skin="magazine"] .cb{padding:12px 2px}
.kbb-pgrid[data-skin="magazine"] .kbb-card-brand{display:block;font-size:11px;color:#E0567B;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-bottom:3px}
.kbb-pgrid[data-skin="magazine"] .cn{font-size:17px;font-weight:700;line-height:1.25}
.kbb-pgrid[data-skin="magazine"] .cp{font-size:15px}
.kbb-pgrid[data-skin="fab"] .kbb-card{border:0;border-radius:16px;background:#fff;box-shadow:0 6px 18px rgba(42,34,40,.08);position:relative}
.kbb-pgrid[data-skin="fab"] .kbb-card-thumb{border-radius:16px 16px 0 0}
.kbb-pgrid[data-skin="fab"] .cb{position:relative;padding:22px 12px 12px}
.kbb-pgrid[data-skin="fab"] .kbb-card-cart{position:absolute;right:12px;top:-22px;margin:0;width:44px;height:44px;border-radius:50%;padding:0;font-size:0;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 16px rgba(224,86,123,.4);transition:transform .2s}
.kbb-pgrid[data-skin="fab"] .kbb-card-cart:after{content:'+';font-size:24px;font-weight:400;line-height:1}
.kbb-pgrid[data-skin="fab"] .kbb-card:hover .kbb-card-cart{transform:scale(1.08) translateY(-2px)}
.kbb-pgrid[data-skin="outline"] .kbb-card{border:1px solid transparent;background:#fff;border-radius:14px;transition:border-color .2s,box-shadow .2s,transform .2s}
.kbb-pgrid[data-skin="outline"] .kbb-card:hover{border-color:#E0567B;box-shadow:0 12px 28px rgba(224,86,123,.14);transform:translateY(-3px)}
.kbb-pgrid[data-skin="pricetag"] .kbb-card{border:1px solid rgba(42,34,40,.08);border-radius:14px;overflow:hidden;background:#fff}
.kbb-pgrid[data-skin="pricetag"] .cb{position:relative;padding:20px 12px 12px}
.kbb-pgrid[data-skin="pricetag"] .cp{position:absolute;left:12px;top:-26px;margin:0;background:#fff;border-radius:24px;padding:8px 14px;box-shadow:0 6px 16px rgba(42,34,40,.16);font-size:13px;z-index:3}
.kbb-pgrid[data-skin="reveal"] .kbb-card{position:relative;border:0;border-radius:16px;overflow:hidden}
.kbb-pgrid[data-skin="reveal"] .kbb-card-thumb{aspect-ratio:4/5}
.kbb-pgrid[data-skin="reveal"] .cb{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;padding:18px;background:linear-gradient(to top,rgba(0,0,0,.75),transparent 68%)}
.kbb-pgrid[data-skin="reveal"] .cn,.kbb-pgrid[data-skin="reveal"] .kbb-card-brand,.kbb-pgrid[data-skin="reveal"] .cp,.kbb-pgrid[data-skin="reveal"] .kbb-card-price{color:#fff}
.kbb-pgrid[data-skin="reveal"] .kbb-card-cat{color:rgba(255,255,255,.8)}
.kbb-pgrid[data-skin="reveal"] .kbb-card-reg{color:rgba(255,255,255,.6)}
.kbb-pgrid[data-skin="reveal"] .kbb-card-rc{color:rgba(255,255,255,.75)}
.kbb-pgrid[data-skin="reveal"] .kbb-card-cart{background:rgba(255,255,255,.92);color:#2A2228}
.kbb-pgrid[data-skin="accentbar"] .kbb-card{border:1px solid rgba(42,34,40,.08);border-left:4px solid #E0567B;border-radius:0 12px 12px 0;overflow:hidden;background:#fff}
.kbb-pgrid[data-skin="accentbar"] .cp{font-size:16px}
.kbb-pgrid[data-skin="accentbar"] .kbb-card-price{font-weight:800}
@media(hover:hover){.kbb-pgrid[data-skin="reveal"] .cb{opacity:0;transition:opacity .35s}.kbb-pgrid[data-skin="reveal"] .kbb-card:hover .cb{opacity:1}}
@media(hover:hover){.kbb-pgrid[data-skin="overlay"] .kbb-card-cart{opacity:0;transform:translateY(8px);transition:opacity .25s,transform .25s}.kbb-pgrid[data-skin="overlay"] .kbb-card:hover .kbb-card-cart{opacity:1;transform:none}}
.kbb-tabs{--kbb-acc:#E0567B;font-family:'Poppins',sans-serif}
.kbb-tabs-nav{display:flex;flex-wrap:wrap;gap:2px;border-bottom:1px solid #EADFE3}
.kbb-tab-title{appearance:none;background:none;border:0;border-bottom:2px solid transparent;padding:10px 16px;font:inherit;font-size:14px;font-weight:600;color:#6b6b6b;cursor:pointer;margin-bottom:-1px}
.kbb-tab-title:hover{color:#2A2228}
.kbb-tab-title.on{color:var(--kbb-acc);border-bottom-color:var(--kbb-acc)}
.kbb-tabs-panels{padding:16px 2px}
.kbb-tab-panel{display:none}.kbb-tab-panel.on{display:block}
.kbb-tabs[data-layout="vertical"]{display:flex;gap:16px}
.kbb-tabs[data-layout="vertical"] .kbb-tabs-nav{flex-direction:column;flex:0 0 170px;border-bottom:0;border-right:1px solid #EADFE3}
.kbb-tabs[data-layout="vertical"] .kbb-tab-title{border-bottom:0;border-right:2px solid transparent;text-align:left;margin-bottom:0;margin-right:-1px}
.kbb-tabs[data-layout="vertical"] .kbb-tab-title.on{border-right-color:var(--kbb-acc)}
.kbb-acc{--kbb-acc:#E0567B;font-family:'Poppins',sans-serif}
.kbb-acc-item{border:1px solid #EADFE3;border-radius:10px;overflow:hidden;margin-bottom:10px;background:#fff}
.kbb-acc-head{display:flex;align-items:center;gap:12px;cursor:pointer;padding:14px 16px;margin:0;font:inherit;font-size:15px;font-weight:600;color:#2A2228;user-select:none}
.kbb-acc-ttl{flex:1}
.kbb-acc[data-pos="left"] .kbb-acc-head{flex-direction:row-reverse}
.kbb-acc-panel{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s ease}
.kbb-acc-item.on>.kbb-acc-panel{grid-template-rows:1fr}
.kbb-acc-inner{overflow:hidden}
.kbb-acc-body{padding:2px 16px 16px;color:#5b5560;font-size:14px;line-height:1.6}
.kbb-acc-body>:first-child{margin-top:0}
.kbb-acc-ico{color:#8C828A;flex:none;transition:transform .3s}
.kbb-acc[data-icon="chevron"] .kbb-acc-ico{width:9px;height:9px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg)}
.kbb-acc[data-icon="chevron"] .kbb-acc-item.on .kbb-acc-ico{transform:rotate(-135deg)}
.kbb-acc[data-icon="arrow"] .kbb-acc-ico{width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid currentColor}
.kbb-acc[data-icon="arrow"] .kbb-acc-item.on .kbb-acc-ico{transform:rotate(180deg)}
.kbb-acc[data-icon="plus"] .kbb-acc-ico{position:relative;width:14px;height:14px}
.kbb-acc[data-icon="plus"] .kbb-acc-ico:before,.kbb-acc[data-icon="plus"] .kbb-acc-ico:after{content:'';position:absolute;background:currentColor;transition:transform .3s}
.kbb-acc[data-icon="plus"] .kbb-acc-ico:before{left:0;right:0;top:6px;height:2px}
.kbb-acc[data-icon="plus"] .kbb-acc-ico:after{top:0;bottom:0;left:6px;width:2px}
.kbb-acc[data-icon="plus"] .kbb-acc-item.on .kbb-acc-ico:after{transform:scaleY(0)}
.kbb-tabs[data-layout="vertical"] .kbb-tabs-panels{flex:1;padding:0 0 0 4px}
.kbb-carousel{--per:3;--gap:16px;--rad:10px;--kbb-acc:#E0567B;position:relative;font-family:'Poppins',sans-serif}
.kbb-car-viewport{overflow:hidden;position:relative}
.kbb-car-track{display:flex;gap:var(--gap);transition:transform .5s ease;will-change:transform}
.kbb-car-slide{flex:0 0 calc((100% - (var(--per) - 1)*var(--gap))/var(--per));box-sizing:border-box}
.kbb-car-fig{margin:0}
.kbb-car-img,.kbb-car-ph{display:block;width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:var(--rad);background:#FFF0F4}
.kbb-car-ph{background:linear-gradient(135deg,#ffe3ec,#ffd0e0)}
.kbb-car-cap{margin-top:8px;font-size:13px;color:#5b5560;text-align:center}
.kbb-car-arrow{position:absolute;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:50%;border:0;background:#fff;box-shadow:0 4px 14px rgba(0,0,0,.14);cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:2;color:#2A2228}
.kbb-car-prev{left:8px}.kbb-car-next{right:8px}
.kbb-car-arrow:before{content:'';width:9px;height:9px;border-left:2px solid currentColor;border-bottom:2px solid currentColor;display:block}
.kbb-car-prev:before{transform:rotate(45deg);margin-left:3px}
.kbb-car-next:before{transform:rotate(-135deg);margin-right:3px}
.kbb-carousel[data-nav="none"] .kbb-car-arrow,.kbb-carousel[data-nav="dots"] .kbb-car-arrow{display:none}
.kbb-car-dots{display:flex;justify-content:center;gap:7px;margin-top:14px}
.kbb-carousel[data-nav="none"] .kbb-car-dots,.kbb-carousel[data-nav="arrows"] .kbb-car-dots{display:none}
.kbb-car-dot{width:8px;height:8px;border-radius:50%;border:0;background:#dcd3d8;cursor:pointer;padding:0;transition:.2s}
.kbb-car-dot.on{background:var(--kbb-acc);width:20px;border-radius:5px}
.kbb-rating{--rt-size:22px;--rt-gap:4px;--rt-color:#F5A623;--rt-empty:#E0DAD0;font-family:'Poppins',sans-serif}
.kbb-rating-title{font-size:14px;font-weight:600;margin-bottom:5px;color:#2A2228}
.kbb-rating-stars{position:relative;display:inline-block;font-size:var(--rt-size);line-height:1;white-space:nowrap;letter-spacing:var(--rt-gap)}
.kbb-rating-base{color:var(--rt-empty)}
.kbb-rating-fill{position:absolute;top:0;left:0;overflow:hidden;color:var(--rt-color)}
.kbb-progress{--pg-track:#F3E7EC;--pg-bar:#E0567B;--pg-rad:10px;--pg-h:16px;--pg-pct:#fff;--pg-gap:16px;font-family:'Poppins',sans-serif}
.kbb-prog-item+.kbb-prog-item{margin-top:var(--pg-gap)}
.kbb-counter{text-align:center;font-family:'Poppins',sans-serif}
.kbb-count-num{font-size:44px;font-weight:700;color:#2A2228;line-height:1;display:flex;align-items:baseline;justify-content:center;gap:2px}
.kbb-count-title{font-size:15px;color:#6b6169;margin-top:6px}
.kbb-cd{text-align:center;font-family:'Poppins',sans-serif}
.kbb-cd-boxes{display:inline-flex;gap:var(--cd-gap,10px)}
.kbb-cd-box{background:var(--cd-bg,#2A2228);border-radius:var(--cd-rad,10px);padding:var(--cd-pad,14px);min-width:64px;display:flex;flex-direction:column;align-items:center;gap:4px}
.kbb-cd-dig{font-size:var(--cd-dsize,34px);font-weight:700;color:var(--cd-dcolor,#fff);line-height:1;font-variant-numeric:tabular-nums}
.kbb-cd-lab{font-size:var(--cd-lsize,12px);color:var(--cd-lcolor,#fff);opacity:.85;text-transform:uppercase;letter-spacing:.04em}
.kbb-cd-expired{font-size:16px;font-weight:600;color:#C13E63;padding:12px}
.kbb-prog-top{display:flex;justify-content:space-between;align-items:center;font-size:13px;margin-bottom:6px;font-weight:600;color:#2A2228}
.kbb-prog-track{background:var(--pg-track);border-radius:var(--pg-rad);overflow:hidden;height:var(--pg-h)}
.kbb-prog-bar{height:100%;background:var(--pg-bar);border-radius:inherit;transition:width 1.1s cubic-bezier(.2,.8,.2,1);display:flex;align-items:center;justify-content:flex-end;color:var(--pg-pct);font-size:11px;font-weight:600;padding:0 8px;box-sizing:border-box;white-space:nowrap}
@keyframes kbb-fadeInUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
@keyframes kbb-fadeIn{from{opacity:0}to{opacity:1}}
@keyframes kbb-zoomIn{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:none}}
@keyframes kbb-slideInLeft{from{opacity:0;transform:translateX(-40px)}to{opacity:1;transform:none}}
@keyframes kbb-slideInRight{from{opacity:0;transform:translateX(40px)}to{opacity:1;transform:none}}
@media(max-width:900px){.kbb-cols,.kbb-grid,.kbb-pgrid{grid-template-columns:1fr 1fr}}
@media(max-width:600px){.kbb-sec-inner{flex-wrap:wrap}.kbb-col{flex-basis:100%!important;max-width:100%!important}.kbb-cols{grid-template-columns:1fr}}
/* --- Part D: Site Logo --- */
.kbb-sitelogo{display:block}
.kbb-sitelogo a{display:inline-flex;align-items:center;gap:9px;text-decoration:none;color:#2A2228;font-family:'Poppins',sans-serif;font-weight:800}
.kbb-sitelogo img{height:var(--kbb-logo-w,38px);width:auto;display:block}
.kbb-logo-mark{width:var(--kbb-logo-w,38px);height:var(--kbb-logo-w,38px);border-radius:10px;background:linear-gradient(135deg,#E0567B,#C13E63);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:calc(var(--kbb-logo-w,38px)*.5)}
.kbb-logo-txt{font-size:20px}.kbb-logo-txt span{color:#E0567B}
/* --- Part D: Nav Menu --- */
.kbb-navmenu{display:flex;gap:22px;align-items:center;position:relative;font-family:'Poppins',sans-serif}
.kbb-navmenu[data-align="center"]{justify-content:center}.kbb-navmenu[data-align="right"]{justify-content:flex-end}
.kbb-nm-item{position:relative}
.kbb-nm-item>a{font-size:14px;font-weight:600;color:#2A2228;text-decoration:none;padding:8px 2px;display:inline-flex;align-items:center;gap:5px;position:relative}
.kbb-nm-item>a:hover{color:#C13E63}
.kbb-nm-ind{font-size:9px;color:#8a7c84;transition:transform .2s}.kbb-nm-item:hover>a .kbb-nm-ind{transform:rotate(180deg)}
.kbb-pt-underline .kbb-nm-item>a::after{content:"";position:absolute;left:0;right:100%;bottom:0;height:2px;background:#E0567B;transition:right .25s}
.kbb-pt-underline .kbb-nm-item:hover>a::after{right:0}
.kbb-pt-bg .kbb-nm-item>a{border-radius:8px;transition:.15s}.kbb-pt-bg .kbb-nm-item:hover>a{background:#FFF0F4;padding-left:10px;padding-right:10px}
.kbb-nm-item.kbb-nm-btn>a{background:#E0567B;color:#fff;padding:9px 18px;border-radius:30px}.kbb-nm-item.kbb-nm-btn:hover>a{background:#C13E63;color:#fff}
.kbb-nm-sub{position:absolute;top:100%;left:0;min-width:190px;background:#fff;border:1px solid #EADFE3;border-radius:12px;box-shadow:0 16px 34px -12px rgba(42,34,40,.25);padding:7px;opacity:0;visibility:hidden;transform:translateY(8px);transition:.18s;z-index:50}
.kbb-nm-item:hover>.kbb-nm-sub{opacity:1;visibility:visible;transform:none}
.kbb-nm-sub a{display:block;padding:9px 12px;font-size:13px;font-weight:500;color:#2A2228;text-decoration:none;border-radius:8px}.kbb-nm-sub a:hover{background:#FFF0F4;color:#C13E63}
.kbb-nm-toggle{display:none;background:none;border:none;font-size:23px;color:#2A2228;cursor:pointer}
.kbb-nm-mobile{display:none}
@media(max-width:1024px){
 .kbb-navmenu>.kbb-nm-item{display:none}
 .kbb-navmenu>.kbb-nm-toggle{display:inline-block;margin-left:auto}
 .kbb-navmenu.kbb-nm-open .kbb-nm-mobile{display:block;position:absolute;top:100%;left:0;right:0;background:#fff;border:1px solid #EADFE3;border-radius:0 0 14px 14px;padding:8px 16px;box-shadow:0 16px 30px -12px rgba(0,0,0,.2);z-index:60}
 .kbb-nm-mobile a{display:block;padding:12px 4px;font-weight:600;font-size:14px;color:#2A2228;text-decoration:none;border-bottom:1px solid #EADFE3}
}
/* --- Part D: Search --- */
.kbb-search-classic form{display:flex;align-items:center;border:1px solid #EADFE3;border-radius:30px;padding:6px 12px;gap:8px;background:#fff}
.kbb-search-classic input{border:none;outline:none;font-family:'Poppins',sans-serif;font-size:13px;background:none;width:160px}
.kbb-search-classic button{background:#E0567B;color:#fff;border:none;width:28px;height:28px;border-radius:50%;cursor:pointer;flex:none;font-size:14px}
.kbb-search-min>button,.kbb-search-fs>button{background:none;border:none;cursor:pointer;color:#2A2228;display:inline-flex;padding:6px}
.kbb-search-overlay{position:fixed;inset:0;background:rgba(255,248,245,.98);z-index:9000;display:none;flex-direction:column;align-items:center;justify-content:center;padding:20px}
.kbb-search-overlay.on{display:flex}
.kbb-search-overlay input{font-size:26px;border:none;border-bottom:2px solid #E0567B;background:none;font-family:'Poppins',sans-serif;text-align:center;width:min(560px,90vw);padding:12px;outline:none;color:#2A2228}
.kbb-search-x{position:absolute;top:22px;right:26px;font-size:26px;background:none;border:none;cursor:pointer;color:#2A2228}
`;

export const HYDRATE_JS = `
(async function(){
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function stars(r){r=Math.round(+r||0);var h='';for(var i=1;i<=5;i++)h+='<span class="kbb-cstar'+(i<=r?' on':'')+'">★</span>';return '<span class="kbb-crate">'+h+'</span>';}
  function isNew(p){var L=(p.labels||[]).concat(p.collections||[]);return L.some(function(x){return /new/i.test(x);});}
  function card2(p,o){o=o||{};var reg=p.price_aed,sale=p.sale_aed,hasSale=(sale!=null&&sale<reg),price=hasSale?sale:reg;var badges='';if(o.newb&&isNew(p))badges+='<span class="kbb-badge kbb-badge-new">New</span>';if(o.disc&&hasSale){var pct=Math.round((1-sale/reg)*100);badges+='<span class="kbb-badge kbb-badge-sale">-'+pct+'%</span>';}var thumb=(o.thumb!==false)?('<div class="kbb-card-thumb">'+(p.image?'<img src="'+p.image+'"'+(o.lazy?' loading="lazy"':'')+' alt="'+esc(p.name)+'">':'')+badges+'</div>'):'';var cat=o.cat?('<div class="kbb-card-cat">'+esc(p.category||'')+'</div>'):'';var tag=o.titleTag||'div';var name='<'+tag+' class="cn">'+(p.brand?'<span class="kbb-card-brand">'+esc(p.brand)+'</span> ':'')+esc(p.name||'')+'</'+tag+'>';var sdesc=(o.sdesc&&p.short_description)?('<div class="kbb-card-sdesc">'+esc(p.short_description)+'</div>'):'';var rating=(o.rating&&p.reviews)?('<div class="kbb-card-rate">'+stars(p.rating)+' <span class="kbb-card-rc">('+p.reviews+')</span></div>'):'';var pr=(o.price!==false)?('<div class="cp">'+(hasSale?'<span class="kbb-card-reg">AED '+reg+'</span> ':'')+'<span class="kbb-card-price">AED '+price+'</span></div>'):'';var cart=o.cart?('<span class="kbb-card-cart" role="button" data-slug="'+esc(p.slug)+'">Add to cart</span>'):'';return '<a class="kbb-card" href="kbb-product.html?slug='+encodeURIComponent(p.slug)+'">'+thumb+'<div class="cb">'+cat+name+sdesc+rating+pr+cart+'</div></a>';}
  var data=[];try{var r=await fetch('/api/products');if(r.ok)data=await r.json();}catch(e){}
  function pick(src,limit,cat){var d=data.slice();
    if(cat)d=d.filter(function(x){return x.category===cat});
    if(src==='sale')d=d.filter(function(x){return x.sale_aed!=null});
    else if(src==='new')d=d.slice().sort(function(a,b){return (b.wc_id||0)-(a.wc_id||0)});
    else if(src==='bestsellers')d=d.slice().sort(function(a,b){return (b.reviews||0)-(a.reviews||0)});
    return d.slice(0,limit||4);}
  document.querySelectorAll('[data-hydrate="rail"]').forEach(function(el){
    var list=pick(el.getAttribute('data-source'),+el.getAttribute('data-limit')||4,el.getAttribute('data-cat'));
    el.querySelector('.kbb-rail-track').innerHTML=list.map(function(p){return card2(p,{thumb:true,price:true,lazy:true});}).join('');});
  document.querySelectorAll('[data-hydrate="grid"]').forEach(function(el){
    var g=function(k){return el.getAttribute(k)||'';};
    var src=g('data-source')||'all';var d;
    if(src==='custom'){var cl=(g('data-custom')||'').split(',').filter(Boolean);d=cl.map(function(sl){for(var i=0;i<data.length;i++)if(data[i].slug===sl)return data[i];return null;}).filter(Boolean);}
    else{var cat=g('data-cat'),coll=g('data-collection'),brand=g('data-brand');d=data.slice();
    if(cat)d=d.filter(function(x){return x.category===cat});
    if(coll)d=d.filter(function(x){return (x.collections||[]).indexOf(coll)>=0});
    if(brand)d=d.filter(function(x){return x.brand===brand});
    if(g('data-oos')==='1')d=d.filter(function(x){return x.in_stock!=0});
    var mn=+g('data-min')||0,mx=+g('data-max')||0;
    if(mn)d=d.filter(function(x){return (x.sale_aed!=null?x.sale_aed:x.price_aed)>=mn});
    if(mx)d=d.filter(function(x){return (x.sale_aed!=null?x.sale_aed:x.price_aed)<=mx});
    var ex=g('data-exclude').split(',').map(function(s){return s.trim();}).filter(Boolean);
    if(ex.length)d=d.filter(function(x){return ex.indexOf(String(x.wc_id))<0 && ex.indexOf(x.slug)<0});
    if(src==='sale')d=d.filter(function(x){return x.sale_aed!=null});
    else if(src==='featured')d=d.filter(function(x){return x.featured==1});
    var ob=g('data-orderby')||'default',dir=(g('data-order')==='desc')?-1:1;
    if(src==='new'||ob==='date')d.sort(function(a,b){return ((b.wc_id||0)-(a.wc_id||0));});
    else if(src==='bestsellers'||ob==='popularity')d.sort(function(a,b){return ((b.reviews||0)-(a.reviews||0));});
    else if(ob==='title')d.sort(function(a,b){return String(a.name||'').localeCompare(String(b.name||''))*dir;});
    else if(ob==='price')d.sort(function(a,b){return (((a.sale_aed!=null?a.sale_aed:a.price_aed)-(b.sale_aed!=null?b.sale_aed:b.price_aed)))*dir;});
    else if(ob==='rating')d.sort(function(a,b){return (((a.rating||0)-(b.rating||0)))*dir;});
    else if(ob==='random')d.sort(function(){return Math.random()-0.5;});
    else d.sort(function(a,b){return (((a.position||0)-(b.position||0)))*dir;});
    }
    var o={thumb:g('data-c-thumb')!=='0',cat:g('data-c-cat')==='1',sdesc:g('data-c-sdesc')==='1',price:g('data-c-price')!=='0',rating:g('data-c-rating')==='1',disc:g('data-c-disc')==='1',newb:g('data-c-new')==='1',cart:g('data-c-cart')==='1',lazy:g('data-lazy')==='1',titleTag:g('data-titletag')||'div'};
    var items=d.slice(0,+g('data-limit')||8);
    if(!items.length && g('data-hideempty')==='1'){el.style.display='none';return;}
    el.innerHTML=items.map(function(p){return card2(p,o);}).join('');});
  document.addEventListener('click',function(e){var c=e.target&&e.target.closest?e.target.closest('.kbb-card-cart'):null;if(!c)return;e.preventDefault();e.stopPropagation();var slug=c.getAttribute('data-slug');if(window.kbbAddToCart)window.kbbAddToCart(slug);else location.href='kbb-product.html?slug='+encodeURIComponent(slug);},true);
  document.addEventListener('click',function(e){var t=e.target&&e.target.closest?e.target.closest('.kbb-tab-title'):null;if(!t)return;var tabs=t.closest('.kbb-tabs');if(!tabs)return;var i=+t.getAttribute('data-tabsel');tabs.querySelectorAll('.kbb-tab-title').forEach(function(x,xi){x.classList.toggle('on',xi===i);});var pans=tabs.querySelector('.kbb-tabs-panels');if(pans)[].forEach.call(pans.children,function(x,xi){x.classList.toggle('on',xi===i);});});
  document.addEventListener('click',function(e){var h=e.target&&e.target.closest?e.target.closest('.kbb-acc-head'):null;if(!h)return;var item=h.closest('.kbb-acc-item');var acc=h.closest('.kbb-acc');if(!item||!acc)return;var open=item.classList.contains('on');if((acc.getAttribute('data-max')||'one')==='one')acc.querySelectorAll('.kbb-acc-item').forEach(function(x){x.classList.remove('on');});item.classList.toggle('on',!open);});
  document.addEventListener('click',function(e){
    var f=e.target && e.target.closest ? e.target.closest('.kbb-video-facade') : null; if(!f) return;
    var src=f.getAttribute('data-embed'); if(!src) return;
    var type=f.getAttribute('data-type');
    if(f.getAttribute('data-lightbox')==='1'){
      var d=document.createElement('div'); d.className='kbb-video-lb';
      var inner=type==='hosted' ? '<video src="'+src+'" autoplay controls playsinline></video>' : '<iframe src="'+src+'" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>';
      d.innerHTML='<div class="kbb-video-lb-in">'+inner+'</div>';
      d.addEventListener('click',function(){d.remove()});
      document.body.appendChild(d);
    } else {
      var el2;
      if(type==='hosted'){ el2=document.createElement('video'); el2.src=src; el2.autoplay=true; el2.controls=true; el2.setAttribute('playsinline',''); el2.className='kbb-video-el'; }
      else { el2=document.createElement('iframe'); el2.src=src; el2.setAttribute('allow','autoplay; fullscreen; picture-in-picture'); el2.setAttribute('allowfullscreen',''); el2.className='kbb-video-if'; }
      f.replaceWith(el2);
    }
  });
  function kbbCarInit(root){
    if(root.__kbbCar)return;root.__kbbCar=1;
    var track=root.querySelector('.kbb-car-track');if(!track)return;
    var slides=[].slice.call(track.children);if(!slides.length)return;
    var dotsWrap=root.querySelector('.kbb-car-dots');
    var scroll=Math.max(1,parseInt(root.getAttribute('data-scroll'))||1);
    var loop=root.getAttribute('data-loop')==='1';var index=0,timer=null;
    var speed=parseInt(root.getAttribute('data-speed'))||0;
    function per(){return Math.max(1,parseInt(getComputedStyle(root).getPropertyValue('--per'))||1);}
    function maxI(){return Math.max(0,slides.length-per());}
    function stepPx(){var w=slides[0].getBoundingClientRect().width;var g=parseFloat(getComputedStyle(track).gap)||0;return w+g;}
    function draw(){track.style.transform='translateX('+(-(index*stepPx()))+'px)';if(dotsWrap){[].forEach.call(dotsWrap.children,function(d,di){d.classList.toggle('on',di===index);});}}
    function go(i){var m=maxI();if(i<0)i=loop?m:0;if(i>m)i=loop?0:m;index=i;draw();}
    function stop(){if(timer){clearInterval(timer);timer=null;}}
    function play(){if(root.getAttribute('data-autoplay')==='1'&&speed>0){stop();timer=setInterval(function(){go(index+scroll);},speed);}}
    function dots(){if(!dotsWrap)return;dotsWrap.innerHTML='';var pages=maxI()+1;for(var pI=0;pI<pages;pI++){(function(pp){var b=document.createElement('button');b.type='button';b.className='kbb-car-dot'+(pp===index?' on':'');b.addEventListener('click',function(e){e.stopPropagation();stop();go(pp);});dotsWrap.appendChild(b);})(pI);}}
    var prev=root.querySelector('.kbb-car-prev'),next=root.querySelector('.kbb-car-next');
    if(prev)prev.addEventListener('click',function(e){e.stopPropagation();stop();go(index-scroll);});
    if(next)next.addEventListener('click',function(e){e.stopPropagation();stop();go(index+scroll);});
    if(root.getAttribute('data-pausehover')==='1'){root.addEventListener('mouseenter',stop);root.addEventListener('mouseleave',play);}
    var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){dots();go(Math.min(index,maxI()));},150);});
    dots();draw();play();
  }
  [].forEach.call(document.querySelectorAll('.kbb-carousel'),function(c){kbbCarInit(c);});
  var pbars=document.querySelectorAll('.kbb-prog-bar[data-pct]');
  if(pbars.length&&'IntersectionObserver' in window){var pio=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.style.width=e.target.getAttribute('data-pct')+'%';pio.unobserve(e.target);}});},{threshold:.25});pbars.forEach(function(b){pio.observe(b);});}else{[].forEach.call(pbars,function(b){b.style.width=b.getAttribute('data-pct')+'%';});}
  var cvals=document.querySelectorAll('.kbb-count-val');
  function kbbCount(el){var s=parseFloat(el.getAttribute('data-start'))||0,e=parseFloat(el.getAttribute('data-end'))||0,dur=parseInt(el.getAttribute('data-dur'))||2000,sep=el.getAttribute('data-sep')==='1',t0=null;function fmt(x){x=Math.round(x);return sep?x.toLocaleString('en-US'):String(x);}function tick(t){if(!t0)t0=t;var pr=Math.min(1,(t-t0)/dur);var val=s+(e-s)*(0.5-Math.cos(Math.PI*pr)/2);el.textContent=fmt(val);if(pr<1)requestAnimationFrame(tick);else el.textContent=fmt(e);}requestAnimationFrame(tick);}
  if(cvals.length&&'IntersectionObserver' in window){var cio=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){kbbCount(e.target);cio.unobserve(e.target);}});},{threshold:.4});cvals.forEach(function(c){cio.observe(c);});}else{[].forEach.call(cvals,function(c){kbbCount(c);});}
  function kbbCdInit(root){var due=root.getAttribute('data-due');var target=due?new Date(due).getTime():(Date.now()+7*864e5);if(isNaN(target))target=Date.now()+7*864e5;var boxes=[].slice.call(root.querySelectorAll('.kbb-cd-box'));var expAction=root.getAttribute('data-expire');var expEl=root.querySelector('.kbb-cd-expired');var boxWrap=root.querySelector('.kbb-cd-boxes');function upd(){var diff=Math.max(0,target-Date.now());var s=Math.floor(diff/1000);var map={d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60};boxes.forEach(function(b){var v=map[b.getAttribute('data-u')];var dg=b.querySelector('.kbb-cd-dig');if(dg)dg.textContent=(v<10?'0':'')+v;});if(diff<=0){if(root.__cdT){clearInterval(root.__cdT);root.__cdT=null;}if(expAction==='hide')root.style.display='none';else if(expAction==='message'&&expEl){if(boxWrap)boxWrap.style.display='none';expEl.style.display='';}}}upd();root.__cdT=setInterval(upd,1000);}
  [].forEach.call(document.querySelectorAll('.kbb-cd'),function(c){kbbCdInit(c);});
  function kbbCountUp(el){if(el.__cu)return;el.__cu=1;var start=parseFloat(el.getAttribute('data-start'))||0;var end=parseFloat(el.getAttribute('data-end'))||0;var dur=parseInt(el.getAttribute('data-dur'))||2000;var sep=el.getAttribute('data-sep')==='1';function fmt(v){v=Math.round(v);return sep?v.toLocaleString('en-US'):String(v);}var t0=null;function step(ts){if(!t0)t0=ts;var pr=Math.min(1,(ts-t0)/dur);var val=start+(end-start)*(1-Math.pow(1-pr,3));el.textContent=fmt(val);if(pr<1)requestAnimationFrame(step);else el.textContent=fmt(end);}el.textContent=fmt(start);requestAnimationFrame(step);}
  var cvals=document.querySelectorAll('.kbb-count-val[data-end]');
  if(cvals.length){if('IntersectionObserver' in window){var cio=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){kbbCountUp(e.target);cio.unobserve(e.target);}});},{threshold:.4});[].forEach.call(cvals,function(c){cio.observe(c);});}else{[].forEach.call(cvals,kbbCountUp);}}
  /* --- Part D hydration: Site Logo / Nav Menu / Search --- */
  var _KS={};try{var _sr=await fetch('/api/settings');if(_sr.ok)_KS=await _sr.json();}catch(e){}
  document.querySelectorAll('[data-hydrate="sitelogo"]').forEach(function(el){
    var type=el.getAttribute('data-logotype'),link=el.getAttribute('data-link')||'kbb-home.html';
    var name=el.getAttribute('data-text')||_KS.biz_trade_name||_KS.biz_name||'K-Beauty Bliss';var logo=_KS.biz_logo||'';var inner;
    if((type==='image'||type==='auto')&&logo){inner='<img src="'+logo+'" alt="'+esc(name)+'">';}
    else{var pt=name.split(' ');inner='<span class="kbb-logo-mark">'+esc(name.charAt(0)||'K')+'</span><span class="kbb-logo-txt">'+esc(pt[0])+'<span> '+esc(pt.slice(1).join(' '))+'</span></span>';}
    el.innerHTML='<a href="'+esc(link)+'">'+inner+'</a>';
  });
  var _MENU=[];try{_MENU=JSON.parse(_KS.nav_menu||'[]');}catch(e){}
  if(!_MENU.length)_MENU=[{label:'Shop',url:'kbb-shop.html'},{label:'Bestsellers',url:'kbb-shop.html'},{label:'Skin Quiz',url:'kbb-skin-quiz.html'},{label:'Journal',url:'kbb-blog.html'}];
  var _IND={chevron:'\u25BE',plus:'+',angle:'\u203A',none:''};
  document.querySelectorAll('[data-hydrate="navmenu"]').forEach(function(el){
    var ind=_IND[el.getAttribute('data-indicator')];if(ind==null)ind='\u25BE';var lastBtn=el.getAttribute('data-lastbtn')==='1';
    var items=_MENU.map(function(m,i){
      var kids=m.children||m.sub||[];var hasKids=kids&&kids.length;
      var sub=hasKids?('<div class="kbb-nm-sub">'+kids.map(function(c){return '<a href="'+esc(c.url||'#')+'">'+esc(c.label)+'</a>';}).join('')+'</div>'):'';
      var isBtn=(lastBtn&&i===_MENU.length-1)?' kbb-nm-btn':'';
      return '<div class="kbb-nm-item'+isBtn+'"><a href="'+esc(m.url||'#')+'">'+esc(m.label)+((hasKids&&ind)?(' <span class="kbb-nm-ind">'+ind+'</span>'):'')+'</a>'+sub+'</div>';
    }).join('');
    var mob='<div class="kbb-nm-mobile">'+_MENU.map(function(m){return '<a href="'+esc(m.url||'#')+'">'+esc(m.label)+'</a>';}).join('')+'</div>';
    el.innerHTML=items+'<button class="kbb-nm-toggle" aria-label="Menu">\u2630</button>'+mob;
    var tg=el.querySelector('.kbb-nm-toggle');if(tg)tg.addEventListener('click',function(){el.classList.toggle('kbb-nm-open');});
  });
  document.querySelectorAll('[data-hydrate="search"]').forEach(function(el){
    var skin=el.getAttribute('data-skin'),ph=el.getAttribute('data-ph')||'Search';
    function go(q){if(q)location.href='kbb-shop.html?q='+encodeURIComponent(q);}
    if(skin==='classic'){el.innerHTML='<form><input type="search" placeholder="'+esc(ph)+'"><button type="submit" aria-label="Search">\u2192</button></form>';el.querySelector('form').addEventListener('submit',function(e){e.preventDefault();go(el.querySelector('input').value);});}
    else{var ov=document.createElement('div');ov.className='kbb-search-overlay';ov.innerHTML='<button class="kbb-search-x" aria-label="Close">\u2715</button><input type="search" placeholder="'+esc(ph)+'">';document.body.appendChild(ov);
      el.innerHTML='<button aria-label="Search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"><circle cx="11" cy="11" r="7"></circle><path d="m21 21-4-4"></path></svg></button>';
      el.querySelector('button').addEventListener('click',function(){ov.classList.add('on');ov.querySelector('input').focus();});
      ov.querySelector('.kbb-search-x').addEventListener('click',function(){ov.classList.remove('on');});
      ov.querySelector('input').addEventListener('keydown',function(e){if(e.key==='Enter')go(this.value);if(e.key==='Escape')ov.classList.remove('on');});
    }
  });
})();
`;
