// infografia.js — motor de infografías médicas verticales (HTML -> PNG + PDF)
// Uso: node infografia.js spec.json /ruta/salida/nombre   (genera nombre.html, nombre.png, nombre.pdf)
// El spec es JSON: { theme, background, width, blocks: [...] }. Ver references/infografia.md
const fs = require('fs'), path = require('path'), os = require('os'), { createRequire } = require('module');
const CACHE = path.join(os.homedir(), '.cache', 'medslides', 'node_modules');
const creq = createRequire(path.join(CACHE, 'x.js'));
const req = (n) => { try { return require(n); } catch (e) { try { return creq(n); } catch (e2) {
  return createRequire(path.join(process.cwd(), 'x.js'))(n); } } };
const React = req('react'), RDS = req('react-dom/server');

// ---------- Paletas (ver references/colorimetria.md) ----------
const THEMES = {
  'menta-coral':      { p: '0E7C7B', p2: '0A5958', s: 'FF6B4A', a: 'FFC93C', ink: '12263A', bg: 'EEF8F5', em: 'E63946' },
  'oceano-mandarina': { p: '1458A8', p2: '0B3C75', s: 'F28C28', a: '3FC1C9', ink: '0E1F33', bg: 'EAF3FB', em: 'E0201B' },
  'cardio-rojo':      { p: 'C1121F', p2: '7A0B14', s: '0B8A8F', a: 'FFB703', ink: '22161A', bg: 'FFF3F1', em: 'C1121F' },
  'neuro-uva':        { p: '5B2A86', p2: '3A1A57', s: 'F2A541', a: '7BC950', ink: '1E1530', bg: 'F4F0FA', em: 'D7263D' },
  'endocrino-sol':    { p: 'E09F3E', p2: 'A86B12', s: '2E2A6B', a: '2EC4B6', ink: '1D1B3A', bg: 'FFF8EC', em: 'D62828' },
  'pulmon-cielo':     { p: '1D70A2', p2: '0F4C71', s: 'FF7F51', a: 'FFD166', ink: '102A3C', bg: 'EDF6FB', em: 'E63946' },
  'nefro-lima':       { p: '00798C', p2: '00515E', s: 'D1495B', a: 'EDAE49', ink: '13262B', bg: 'EEF7F7', em: 'D1495B' },
};
// Colores con nombre para ítems individuales (pastillas, hitos, barras)
const NAMED = { RED: 'E63946', CORAL: 'FF6B4A', ORANGE: 'F28C28', AMBER: 'F2A541', YELLOW: 'FFC93C', LIME: '7BC950', GREEN: '2A9D8F',
  TEAL: '0E7C7B', CYAN: '3FC1C9', BLUE: '1D70A2', NAVY: '0B3C75', PURPLE: '5B2A86', MAUVE: '8E7DA8', PINK: 'E86A92', OLIVE: '9BAA5A', BROWN: 'A9805B', GRAY: '7A8699' };

// ---------- Utilidades ----------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Marcado ligero: **énfasis** (negrita color de énfasis), ==resaltado== (marcador), __subrayado de color__
const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b class="em">$1</b>').replace(/==(.+?)==/g, '<mark>$1</mark>')
  .replace(/__(.+?)__/g, '<span class="ul">$1</span>').replace(/(^|[^*])\*([^*]+?)\*/g, '$1<i>$2</i>').replace(/\n/g, '<br>');
const col = (c, fb) => c ? '#' + (NAMED[String(c).toUpperCase()] || String(c).replace('#', ''))
  : (String(fb).startsWith('var') ? fb : '#' + String(fb).replace('#', ''));
const ICONSETS = { Fa: ['react-icons/fa6', 'react-icons/fa'], Gi: ['react-icons/gi'], Tb: ['react-icons/tb'], Lu: ['react-icons/lu'], Md: ['react-icons/md'], Bi: ['react-icons/bi'], Pi: ['react-icons/pi'] };
const iconCache = {};
function icon(name, cls = 'ic') {
  if (!name) return '';
  for (const p of ICONSETS[name.slice(0, 2)] || []) {
    try {
      const m = iconCache[p] || (iconCache[p] = req(p));
      if (m[name]) return RDS.renderToStaticMarkup(React.createElement(m[name], { className: cls, 'aria-hidden': true }));
    } catch (e) { }
  }
  console.warn('Ícono no encontrado:', name); return '';
}

// ---------- Imágenes: real o hueco marcado ----------
const pending = []; let specDir = '.';
function img(slot, shape = 'rounded', extra = '') {
  if (!slot) return '';
  if (typeof slot === 'string') slot = { src: slot };
  const cls = `img ${slot.shape || shape} ${extra}`;
  const st = slot.pos ? ` style="object-position:${esc(slot.pos)}"` : '';
  if (slot.src) {
    const f = path.resolve(specDir, slot.src);
    if (fs.existsSync(f)) {
      const ext = path.extname(f).slice(1).toLowerCase().replace('jpg', 'jpeg').replace('svg', 'svg+xml');
      return `<img class="${cls}" src="data:image/${ext};base64,${fs.readFileSync(f).toString('base64')}" alt="${esc(slot.alt || slot.need || '')}"${st}>`;
    }
    console.warn('No existe la imagen:', f);
  }
  const n = pending.length + 1;
  pending.push({ n, need: slot.need || 'imagen', shape: slot.shape || shape, size: slot.size || '', tip: slot.tip || '' });
  return `<div class="${cls} ph"><div>${icon('FaCamera', 'phic')}<b>IMAGEN ${n}</b><span>${esc(slot.need || '')}</span></div></div>`;
}

// ---------- Bloques ----------
const B = {};
B.header = (b) => {
  const pill = b.pill ? `<span class="hpill">${esc(b.pill)}</span>` : '';
  const side = b.image ? img(b.image, 'circle', 'himg') : b.bigNumber ? `<div class="bignum">${esc(b.bigNumber)}<small>${esc(b.bigNumberLabel || '')}</small></div>` : b.icon ? `<div class="hicon">${icon(b.icon)}</div>` : '';
  return `<header class="hdr ${b.style || 'diagonal'}">
    <div class="hbg"></div><svg class="ecg" viewBox="0 0 1080 80" preserveAspectRatio="none"><path d="${ecgPath()}"/></svg>
    <div class="hmain">${b.kicker ? `<div class="kicker">${esc(b.kicker)}</div>` : ''}
      <h1>${pill}${md(b.title)}</h1>${b.subtitle ? `<div class="hsub">${md(b.subtitle)}</div>` : ''}</div>
    <div class="hside">${side}</div></header>`;
};
function ecgPath() { let d = 'M0,50', x = 0; while (x < 1080) { d += ` L${x + 90},50 L${x + 100},44 L${x + 108},50 L${x + 118},50 L${x + 124},12 L${x + 132},74 L${x + 140},50 L${x + 160},50 L${x + 172},40 L${x + 186},50`; x += 186; } return d; }
B.intro = (b) => `<div class="intro" style="--c:${col(b.color, 'var(--em)')}">${b.icon ? icon(b.icon) : ''}<p>${md(b.text)}</p></div>`;
B.section = (b) => `<div class="sec" style="--c:${col(b.color, 'var(--s)')}">${b.num ? `<span class="secn">${esc(b.num)}</span>` : ''}<h2>${md(b.title)}</h2>${b.subtitle ? `<p>${md(b.subtitle)}</p>` : ''}</div>`;
B.stats = (b) => `<div class="stats">${b.items.map(i => `<div class="stat" style="--c:${col(i.color, 'var(--p)')}">
  ${i.icon ? `<div class="static">${icon(i.icon)}</div>` : ''}<div class="statv">${esc(i.value)}</div><div class="statl">${md(i.label)}</div></div>`).join('')}</div>`;
B.pictogram = (b) => { const c = col(b.color, 'var(--s)'); let h = ''; for (let i = 0; i < b.total; i++) h += `<span class="${i < b.filled ? 'on' : ''}">${icon(b.icon || 'FaUser')}</span>`;
  return `<div class="picto" style="--c:${c}"><div class="pgrid">${h}</div><div class="ptext"><div class="pbig">${esc(b.big || `${b.filled} de cada ${b.total}`)}</div><p>${md(b.text)}</p></div></div>`; };
B.donuts = (b) => `<div class="donuts">${b.items.map(i => { const c = col(i.color, 'var(--p)'), r = 54, L = 2 * Math.PI * r;
  return `<div class="donut"><svg viewBox="0 0 140 140"><circle cx="70" cy="70" r="${r}" class="dtrack"/><circle cx="70" cy="70" r="${r}" style="stroke:${c}" stroke-dasharray="${L * i.value / 100} ${L}" transform="rotate(-90 70 70)"/>
  <text x="70" y="${String(i.display || i.value + '%').length > 5 ? 79 : 82}" text-anchor="middle" style="fill:${c};font-size:${String(i.display || i.value + '%').length > 5 ? 29 : 40}px">${esc(i.display || i.value + '%')}</text></svg><div class="dl">${md(i.label)}</div></div>`; }).join('')}</div>`;
B.bars = (b) => { const max = b.max || Math.max(...b.items.map(i => i.value));
  return `<div class="bars">${b.title ? `<h3>${md(b.title)}</h3>` : ''}${b.items.map(i => `<div class="bar"><div class="bl">${md(i.label)}</div><div class="bt"><div class="bf" style="width:${(100 * i.value / max).toFixed(1)}%;--c:${col(i.color, 'var(--p)')}"></div></div><div class="bv">${esc(i.display ?? i.value)}</div></div>`).join('')}</div>`; };
B.chevrons = (b) => `<div class="chev">${b.items.map((i, k) => `<div class="chv" style="--c:${col(i.color, ['var(--p)', 'var(--s)', 'var(--a)', 'var(--p2)'][k % 4])}"><b>${esc(i.value)}</b><span>${md(i.label)}</span></div>`).join('')}</div>`;
B.chart = (b) => {
  const W = 640, H = 360, L = 70, R = 20, T = 20, Bm = 56, xs = b.xTicks, ys = b.yTicks;
  const x0 = xs[0], x1 = xs[xs.length - 1], y0 = ys[0], y1 = ys[ys.length - 1];
  const X = (v) => L + (v - x0) / (x1 - x0) * (W - L - R), Y = (v) => H - Bm - (v - y0) / (y1 - y0) * (H - T - Bm);
  const pts = b.points.map(([x, y]) => [X(x), Y(y)]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`; }
  const zones = (b.zones || []).map(z => `<rect x="${X(z.from)}" y="${T}" width="${X(z.to) - X(z.from)}" height="${H - T - Bm}" fill="${col(z.color, 'FFC93C')}" opacity=".22"/><text class="zl" x="${(X(z.from) + X(z.to)) / 2}" y="${T + 22}" text-anchor="middle">${esc(z.label)}</text>`).join('');
  const notes = (b.notes || []).map(n => `<text class="cn" x="${X(n.x)}" y="${Y(n.y) - 14}" text-anchor="middle">${esc(n.text)}</text><circle cx="${X(n.x)}" cy="${Y(n.y)}" r="7" class="cdot"/>`).join('');
  return `<div class="chart">${b.title ? `<h3>${md(b.title)}</h3>` : ''}<svg viewBox="0 0 ${W} ${H}">${zones}
    ${ys.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text class="tk" x="${L - 10}" y="${Y(v) + 5}" text-anchor="end">${v}${b.ySuffix || ''}</text>`).join('')}
    ${xs.map(v => `<text class="tk" x="${X(v)}" y="${H - Bm + 24}" text-anchor="middle">${v}</text>`).join('')}
    <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--p)" stop-opacity=".35"/><stop offset="1" stop-color="var(--p)" stop-opacity="0"/></linearGradient></defs>
    <path d="${d} L${pts[pts.length - 1][0]},${H - Bm} L${pts[0][0]},${H - Bm} Z" fill="url(#ag)"/><path d="${d}" class="cl"/>${notes}
    <line x1="${L}" x2="${W - R}" y1="${H - Bm}" y2="${H - Bm}" class="axis"/><line x1="${L}" x2="${L}" y1="${T}" y2="${H - Bm}" class="axis"/>
    <text class="al" x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle">${esc(b.xLabel || '')}</text>
    <text class="al" transform="translate(16 ${(T + H - Bm) / 2}) rotate(-90)" text-anchor="middle">${esc(b.yLabel || '')}</text></svg></div>`;
};
B.timeline = (b) => `<div class="tl">${b.items.map((i, k) => `<div class="tli ${k % 2 ? 'dn' : 'up'}"><div class="tlt">${md(i.text)}</div><div class="tly">${esc(i.year)}</div></div>`).join('')}</div>`;
B.milestones = (b) => `<div class="ms">${b.items.map((i, k) => { const c = col(i.color, ['FFA24C', 'F2727F', '3BA7A9', '9BAA5A', '8E7DA8', 'A9805B'][k % 6]);
  const text = `<div class="mst"><div class="mtag">${esc(i.tag)}</div><div class="mtitle">${md(i.title)}</div><div class="mtext">${md(i.text)}</div></div>`;
  const pics = `<div class="mpics">${(i.images || []).map((s, j) => img(s, j === 0 ? 'circle' : 'rounded')).join('')}<svg class="marrow" viewBox="0 0 120 120"><path d="M20,15 C-5,60 15,100 70,105" /><path d="M58,94 L72,105 L56,114"/></svg></div>`;
  return `<div class="msi ${k % 2 ? 'r' : 'l'}" style="--c:#${c.replace('#', '')}">${k % 2 ? pics : text}<div class="mnum">${String(k + 1).padStart(2, '0')}</div>${k % 2 ? text : pics}</div>`; }).join('')}</div>`;
B.versus = (b) => `<div class="vs"><div class="vsh"><div>${esc(b.left)}</div><div></div><div>${esc(b.right)}</div></div>${b.rows.map((r, k) => `
  <div class="vsr"><div class="vsl">${md(r.left)}</div><div class="vsm"><span>${k + 1}</span><b>${md(r.label)}</b></div><div class="vsrr ${r.changed === false ? 'same' : ''}">${md(r.right)}</div></div>`).join('')}</div>`;
B.cards = (b) => `<div class="cards" style="--n:${b.cols || 2}">${b.items.map(i => `<div class="card" style="--c:${col(i.color, 'var(--p)')}">
  ${i.image ? img(i.image, 'rounded', 'cimg') : ''}<div class="cbody">${i.icon ? `<div class="cic">${icon(i.icon)}</div>` : ''}<h4>${md(i.title)}</h4>
  ${(i.lines || []).map(l => `<p>${md(l)}</p>`).join('')}</div>${i.tag ? `<div class="ctag">${md(i.tag)}</div>` : ''}</div>`).join('')}</div>`;
B.hexgallery = (b) => `<div class="hexg">${b.items.map((i, k) => `<div class="hex ${k % 2 ? 'off' : ''}" style="--c:${col(i.color, 'var(--p)')}">${img(i.image, 'hexi')}${i.label ? `<div class="hexl">${md(i.label)}</div>` : ''}</div>`).join('')}</div>`;
B.checklist = (b) => `<div class="check">${b.title ? `<h3>${md(b.title)}</h3>` : ''}${b.items.map(i => `<div class="ck">${icon('FaCircleCheck')}<span>${md(i)}</span></div>`).join('')}</div>`;
B.callout = (b) => `<div class="callout" style="--c:${col(b.color, 'var(--em)')}">${b.icon ? `<div class="coic">${icon(b.icon)}</div>` : ''}<div>${b.title ? `<h3>${md(b.title)}</h3>` : ''}<p>${md(b.text)}</p></div></div>`;
B.flow = (b) => `<div class="flow">${b.items.map((i, k) => `${k ? '<div class="farr">' + icon('FaArrowRight') + '</div>' : ''}<div class="fi">${md(i)}</div>`).join('')}</div>`;
B.table = (b) => `<div class="tblw"><table><thead><tr>${b.head.map(h => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>${b.legend ? `<div class="legend">${md(b.legend)}</div>` : ''}</div>`;
B.image = (b) => `<figure class="fig ${b.side ? 'side' : ''}">${img(b.image, b.image?.shape || 'rounded', 'big')}${b.side ? `<div class="figt">${b.title ? `<h3>${md(b.title)}</h3>` : ''}${(b.bullets || []).map(t => `<p>• ${md(t)}</p>`).join('')}</div>` : ''}${b.caption ? `<figcaption>${md(b.caption)}</figcaption>` : ''}</figure>`;
B.note = (b) => `<div class="note ${b.align || ''}">${esc(b.text)}</div>`;
B.row = (b) => `<div class="row" style="grid-template-columns:${(b.widths || b.cols.map(() => 1)).map(w => `minmax(0,${w}fr)`).join(' ')}">${b.cols.map(c => `<div class="rc">${render(c)}</div>`).join('')}</div>`;
B.footer = (b) => `<footer class="ftr">${b.source ? `<div class="src"><b>Fuente:</b> ${md(b.source)}</div>` : ''}<div class="fgrid">
  ${b.authors ? `<div><h5>Autores</h5>${b.authors.map(a => `<p>${esc(a)}</p>`).join('')}</div>` : ''}
  ${b.references ? `<div class="refs"><h5>Referencias</h5>${b.references.map((r, k) => `<p>${k + 1}. ${esc(r)}</p>`).join('')}</div>` : ''}</div></footer>`;
B.wave = (b) => `<svg class="wave" viewBox="0 0 1080 60" preserveAspectRatio="none"><path d="M0,30 C180,60 360,0 540,30 C720,60 900,0 1080,30 L1080,60 L0,60 Z" style="fill:${col(b.color, 'var(--p)')}" opacity="${b.opacity || .12}"/></svg>`;
function render(b) { if (!B[b.type]) throw new Error('Bloque desconocido: ' + b.type); return B[b.type](b); }

// ---------- Fuentes embebidas ----------
function fontFace(fam, pkg, w, style = 'normal') {
  const f = path.join(CACHE, '@fontsource', pkg, 'files', `${pkg}-latin-${w}-${style}.woff2`);
  if (!fs.existsSync(f)) return '';
  return `@font-face{font-family:'${fam}';font-weight:${w};font-style:${style};src:url(data:font/woff2;base64,${fs.readFileSync(f).toString('base64')}) format('woff2')}`;
}
const FONTS = [fontFace('Bebas Neue', 'bebas-neue', 400), ...[500, 700, 800, 900].map(w => fontFace('Montserrat', 'montserrat', w)), fontFace('Montserrat', 'montserrat', 800, 'italic'),
  ...[400, 600, 700].map(w => fontFace('Poppins', 'poppins', w)), fontFace('DM Serif Display', 'dm-serif-display', 400), fontFace('DM Serif Display', 'dm-serif-display', 400, 'italic'), fontFace('Caveat', 'caveat', 700)].join('\n');

function bgLayers(kind, t) {
  const hex = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='120' height='104' viewBox='0 0 120 104'><g fill='none' stroke='#${t.p}' stroke-opacity='.10' stroke-width='2'><path d='M30 2 L60 2 L75 28 L60 54 L30 54 L15 28 Z'/><path d='M90 54 L120 54 L135 80 L120 106 L90 106 L75 80 Z'/><path d='M-30 54 L0 54 L15 80 L0 106 L-30 106 L-45 80 Z'/></g><g fill='#${t.p}' fill-opacity='.14'><circle cx='30' cy='2' r='3'/><circle cx='75' cy='28' r='3'/><circle cx='0' cy='54' r='3'/><circle cx='90' cy='54' r='3'/></g></svg>`)}")`;
  const dots = `radial-gradient(#${t.ink}14 1.5px, transparent 1.6px) 0 0/22px 22px`;
  const grid = `linear-gradient(#${t.p}10 1px, transparent 1px) 0 0/40px 40px, linear-gradient(90deg, #${t.p}10 1px, transparent 1px) 0 0/40px 40px`;
  const noise = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .05 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`)}")`;
  const blobs = `radial-gradient(520px 420px at 92% 18%, #${t.s}26, transparent 70%), radial-gradient(600px 520px at 4% 46%, #${t.p}22, transparent 70%), radial-gradient(560px 480px at 96% 82%, #${t.a}2e, transparent 70%)`;
  const pat = { hex: hex + ' 0 0/120px 104px', dots, grid, plain: '' }[kind || 'hex'];
  return [noise, pat, blobs, `linear-gradient(180deg, #${t.bg}, #ffffff 55%, #${t.bg})`].filter(Boolean).join(',');
}

function css(t, W) {
  return `${FONTS}
:root{--p:#${t.p};--p2:#${t.p2};--s:#${t.s};--a:#${t.a};--ink:#${t.ink};--bg:#${t.bg};--em:#${t.em};--W:${W}px}
*{box-sizing:border-box;margin:0;padding:0;min-width:0}
body{width:${W}px;font:400 21px/1.42 Poppins,'Liberation Sans',sans-serif;color:var(--ink);background:${bgLayers(t.background, t)};-webkit-font-smoothing:antialiased}
.wrap{padding:0 52px 40px;display:flex;flex-direction:column;gap:34px}
b.em{color:var(--em);font-weight:700} mark{background:linear-gradient(transparent 55%,color-mix(in srgb,var(--a) 75%,transparent) 55%);color:inherit;padding:0 3px}
.ul{text-decoration:underline;text-decoration-color:var(--s);text-decoration-thickness:4px;text-underline-offset:4px}
.ic{width:1em;height:1em;display:block}
h2,h3,h4{font-family:Montserrat,sans-serif;line-height:1.1;letter-spacing:-.01em}
/* Cabecera */
.hdr{position:relative;display:grid;grid-template-columns:1fr 330px;min-height:330px;overflow:hidden;margin:0 -52px;color:#fff}
.hdr .hbg{position:absolute;inset:0;background:linear-gradient(120deg,var(--p) 0%,var(--p2) 100%);clip-path:polygon(0 0,74% 0,64% 100%,0 100%)}
.hdr.banner .hbg{clip-path:none}
.hdr .hbg::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(135deg,#ffffff10 0 14px,transparent 14px 34px)}
.ecg{position:absolute;left:0;right:0;bottom:22px;height:64px;width:100%;z-index:1}.ecg path{fill:none;stroke:#ffffff40;stroke-width:3;stroke-linejoin:round}
.hmain{position:relative;z-index:2;padding:44px 0 60px 52px}
.kicker{font:800 17px/1 Montserrat;letter-spacing:.14em;text-transform:uppercase;opacity:.9;margin-bottom:14px}
.hdr h1{font:400 92px/.92 'Bebas Neue',Montserrat,sans-serif;letter-spacing:.01em;text-shadow:4px 4px 0 #0000002e}
.hpill{display:inline-block;background:#fff;color:var(--em);border-radius:0 40px 40px 0;padding:6px 28px 0 52px;margin-left:-52px;margin-bottom:8px;font-size:1.05em;box-shadow:5px 5px 0 #00000026}
.hdr h1 .hpill{display:table}
.hsub{display:inline-block;margin-top:18px;background:var(--s);color:#fff;font:800 22px/1.25 Montserrat;padding:10px 22px;border-radius:12px;box-shadow:4px 4px 0 #00000026;text-transform:uppercase;letter-spacing:.02em}
.hside{position:relative;z-index:2;display:flex;align-items:center;justify-content:center;padding:30px 40px 30px 0}
.hdr.diagonal .hside{color:var(--p2)}
.himg{width:250px;height:250px;border:8px solid #fff;box-shadow:0 0 0 6px var(--a)}
.hicon{font-size:150px;color:var(--p);filter:drop-shadow(6px 6px 0 color-mix(in srgb,var(--s) 55%,transparent))}
.hdr.banner .hicon{color:#fff}
.bignum{font:400 190px/.8 'Bebas Neue';color:var(--p2);text-align:center;text-shadow:6px 6px 0 color-mix(in srgb,var(--s) 60%,transparent)}.bignum small{display:block;font:800 20px Montserrat;letter-spacing:.2em;color:var(--s)}
.hdr.banner .bignum{color:#fff}
/* Intro (globo) */
.intro{display:flex;gap:18px;align-items:center;background:var(--c);color:#fff;border-radius:42px 42px 42px 8px;padding:24px 34px;font:600 22px/1.35 Poppins;box-shadow:6px 6px 0 color-mix(in srgb,var(--c) 35%,transparent)}
.intro .ic{font-size:54px;flex:none}.intro b.em{color:#fff;text-decoration:underline}
/* Sección */
.sec{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.sec h2{background:var(--c);color:#fff;font:900 30px/1.1 Montserrat;text-transform:uppercase;padding:12px 30px 12px 26px;clip-path:polygon(0 0,100% 0,calc(100% - 22px) 100%,0 100%);padding-right:48px}
.secn{display:grid;place-items:center;width:62px;height:62px;border-radius:50%;background:#fff;color:var(--c);border:5px solid var(--c);font:400 38px/1 'Bebas Neue'}
.sec p{flex-basis:100%;font-size:19px;color:color-mix(in srgb,var(--ink) 75%,transparent)}
/* Cifras */
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:20px}
.stat{display:flex;flex-direction:column;justify-content:center;background:#fff;border:3px solid var(--c);border-radius:24px;padding:20px 22px;box-shadow:7px 7px 0 color-mix(in srgb,var(--c) 30%,transparent);position:relative}
.static{font-size:34px;color:var(--c);margin-bottom:6px}
.statv{font:400 76px/.95 'Bebas Neue';color:var(--c);letter-spacing:.01em}
.statl{font-size:18px;line-height:1.3;margin-top:6px}
/* Pictograma */
.picto{display:flex;flex-direction:column;justify-content:center;gap:16px;background:#fff;border-radius:26px;padding:22px 26px;border:3px dashed color-mix(in srgb,var(--c) 50%,transparent)}
.pgrid{display:grid;grid-template-columns:repeat(5,40px);gap:8px}.pgrid span{color:#c9d1dc;font-size:40px}.pgrid span.on{color:var(--c)}
.pbig{font:400 58px/1 'Bebas Neue';color:var(--c);white-space:nowrap}.ptext p{font-size:19px;line-height:1.3}
/* Donas */
.donuts{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:18px;text-align:center}
.donut svg{width:150px;height:150px}.donut circle{fill:none;stroke-width:16;stroke-linecap:round}.dtrack{stroke:#00000012!important}
.donut text{font:400 38px 'Bebas Neue'}.dl{font-size:17px;line-height:1.25;margin-top:4px}
/* Barras */
.bars{background:#fff;border-radius:24px;padding:22px 26px;box-shadow:0 2px 0 #0000000d}
.bars h3,.chart h3,.check h3{font:800 24px/1.2 Montserrat;margin-bottom:14px;color:var(--p2)}
.bar{display:grid;grid-template-columns:200px 1fr 110px;gap:14px;align-items:center;margin:9px 0}.bl{font-size:18px;font-weight:600}
.bt{height:26px;background:#00000010;border-radius:13px;overflow:hidden}.bf{height:100%;background:linear-gradient(90deg,var(--c),color-mix(in srgb,var(--c) 70%,#fff));border-radius:13px}
.bv{font:400 30px/1 'Bebas Neue';color:var(--ink);white-space:nowrap}
/* Chevrones */
.chev{display:flex}.chv{flex:1;background:var(--c);color:#fff;text-align:center;padding:16px 26px 14px 40px;margin-right:-14px;clip-path:polygon(0 0,calc(100% - 22px) 0,100% 50%,calc(100% - 22px) 100%,0 100%,22px 50%)}
.chv:first-child{clip-path:polygon(0 0,calc(100% - 22px) 0,100% 50%,calc(100% - 22px) 100%,0 100%);padding-left:22px}
.chv b{display:block;font:400 46px/1 'Bebas Neue'}.chv span{font-size:15px;line-height:1.2;display:block}
/* Gráfico */
.chart{background:#fff;border-radius:24px;padding:22px 24px 12px;box-shadow:0 2px 0 #0000000d}
.chart svg{width:100%;height:auto;display:block}.grid{stroke:#0000001a;stroke-dasharray:4 6}.axis{stroke:var(--ink);stroke-width:2.5}
.cl{fill:none;stroke:var(--p);stroke-width:6;stroke-linecap:round}.tk{font:600 15px Poppins;fill:#5b6270}.al{font:700 15px Montserrat;fill:var(--ink)}
.zl{font:800 13px Montserrat;fill:var(--ink);text-transform:uppercase}.cn{font:700 22px Caveat;fill:var(--em)}.cdot{fill:#fff;stroke:var(--em);stroke-width:4}
svg text{paint-order:stroke;stroke:#fff;stroke-width:5px;stroke-linejoin:round}
/* Línea de tiempo horizontal */
.tl{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);position:relative;padding:8px 0}
.tl::before{content:'';position:absolute;left:0;right:0;top:50%;height:6px;background:linear-gradient(90deg,var(--p),var(--s));border-radius:3px}
.tli{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;position:relative}.tli.dn{flex-direction:column-reverse}
.tly{z-index:1;background:var(--p2);color:#fff;font:400 30px/1 'Bebas Neue';padding:8px 14px;border-radius:30px;border:4px solid #fff;box-shadow:0 0 0 3px var(--p)}
.tlt{font-size:16px;line-height:1.25;height:96px;display:flex;align-items:flex-end;padding:0 6px}.tli.dn .tlt{align-items:flex-start}
/* Hitos en zigzag */
.ms{position:relative;display:flex;flex-direction:column;gap:6px}
.ms::before{content:'';position:absolute;left:50%;top:10px;bottom:10px;width:6px;margin-left:-3px;background:repeating-linear-gradient(180deg,var(--p) 0 18px,color-mix(in srgb,var(--p) 50%,#fff) 18px 26px);border-radius:3px}
.msi{display:grid;grid-template-columns:minmax(0,1fr) 110px minmax(0,1fr);align-items:center;position:relative}
.mnum{z-index:1;justify-self:center;width:96px;height:96px;border-radius:50%;background:#fff;border:7px solid var(--c);display:grid;place-items:center;font:400 50px/1 'Bebas Neue';color:var(--c);box-shadow:0 0 0 7px color-mix(in srgb,var(--c) 25%,transparent)}
.mst{background:#ffffffe8;border-radius:22px;padding:0 0 18px;overflow:hidden;box-shadow:0 2px 0 #0000000d}
.mtag{background:var(--c);color:#fff;font:900 25px/1 Montserrat;text-transform:uppercase;text-align:center;padding:12px 16px;letter-spacing:.02em}
.mtitle{font:800 34px/1.1 Montserrat;color:var(--p2);text-align:center;padding:12px 18px 6px}
.mtext{font-size:18.5px;line-height:1.36;padding:0 22px;color:color-mix(in srgb,var(--p2) 85%,var(--ink))}
.mpics{position:relative;display:flex;flex-direction:column;align-items:center;gap:14px;padding:10px}
.mpics .circle{width:170px;height:170px;border:6px solid #fff;box-shadow:0 0 0 5px var(--c)}
.mpics .rounded{width:210px;height:130px;border:5px solid var(--c)}
.marrow{position:absolute;width:110px;height:110px;left:0;top:30px}.msi.r .marrow{left:auto;right:0;transform:scaleX(-1)}
.marrow path{fill:none;stroke:var(--c);stroke-width:6;stroke-linecap:round;stroke-linejoin:round}
/* Antes vs ahora */
.vs{background:#fff;border-radius:26px;overflow:hidden;box-shadow:0 2px 0 #0000000d}
.vsh{display:grid;grid-template-columns:1fr 210px 1fr;background:var(--p2);color:#fff;font:400 64px/1 'Bebas Neue';text-align:center;padding:14px 0 8px}
.vsh div:last-child{color:var(--a)}
.vsr{display:grid;grid-template-columns:1fr 210px 1fr;align-items:center;border-top:2px dashed #00000014}
.vsl,.vsrr{padding:18px 22px;font-size:18px;line-height:1.35}.vsl{color:color-mix(in srgb,var(--ink) 70%,transparent)}
.vsrr{background:color-mix(in srgb,var(--a) 16%,#fff);font-weight:600;align-self:stretch;display:flex;align-items:center}.vsrr.same{background:none;font-weight:400}
.vsm{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:12px}
.vsm span{display:grid;place-items:center;width:58px;height:58px;border-radius:50%;background:var(--s);color:#fff;font:400 36px/1 'Bebas Neue';box-shadow:0 0 0 5px color-mix(in srgb,var(--s) 25%,transparent)}
.vsm b{font:800 16px/1.15 Montserrat;text-transform:uppercase;color:var(--p2)}
/* Tarjetas */
.cards{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:22px}
.card{background:#fff;border-radius:24px;border:3px solid color-mix(in srgb,var(--c) 45%,transparent);overflow:hidden;display:flex;flex-direction:column;box-shadow:7px 7px 0 color-mix(in srgb,var(--c) 22%,transparent)}
.cimg{width:100%;height:190px;border-radius:0!important}
.cbody{padding:18px 22px;flex:1}.cic{font-size:40px;color:var(--c);margin-bottom:8px}
.card h4{font:900 24px/1.15 Montserrat;color:var(--c);text-transform:uppercase;margin-bottom:8px}.card p{font-size:18px;line-height:1.35}
.ctag{background:var(--c);color:#fff;font:800 17px/1.2 Montserrat;text-align:center;padding:10px;text-transform:uppercase;letter-spacing:.03em}
/* Hexágonos */
.hexg{display:flex;justify-content:center;flex-wrap:wrap;gap:0 14px;padding:0 0 40px}
.hex{width:230px;position:relative;filter:drop-shadow(0 0 0 var(--c))}.hex.off{margin-top:120px}
.hexi{width:230px;height:265px;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);border-radius:0!important;background:color-mix(in srgb,var(--c) 30%,#fff)}
.hexl{position:absolute;left:50%;bottom:-10px;transform:translateX(-50%);background:var(--c);color:#fff;font:800 17px/1.1 Montserrat;padding:8px 16px;border-radius:20px;white-space:nowrap;text-transform:uppercase}
/* Checklist, callout, flujo */
.check{background:#fff;border-radius:24px;padding:22px 26px;display:flex;flex-direction:column;justify-content:center}.ck{display:flex;gap:14px;align-items:center;margin:10px 0;font-size:19px;font-weight:600}
.ck .ic{font-size:30px;color:var(--p);flex:none}
.callout{display:flex;gap:22px;align-items:center;background:color-mix(in srgb,var(--c) 10%,#fff);border:3px solid var(--c);border-radius:26px;padding:24px 28px}
.coic{font-size:64px;color:var(--c);flex:none}.callout h3{font:900 28px/1.1 Montserrat;color:var(--c);text-transform:uppercase;margin-bottom:6px}.callout p{font-size:19px}
.flow{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.fi{flex:1;background:var(--p);color:#fff;border-radius:40px;padding:14px 20px;text-align:center;font:700 18px/1.25 Montserrat}
.farr{font-size:28px;color:var(--s)}
/* Tabla */
.tblw{background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 2px 0 #0000000d}table{width:100%;border-collapse:collapse;font-size:17px}
th{background:var(--p2);color:#fff;font:800 17px Montserrat;text-transform:uppercase;padding:14px 12px;text-align:left}td{padding:12px;border-top:1px solid #00000012;vertical-align:top}
tr:nth-child(even) td{background:color-mix(in srgb,var(--p) 6%,#fff)}td:first-child{font-weight:700;color:var(--p2)}.legend{font-size:14px;padding:10px 14px;color:#5b6270}
/* Imagen */
.fig.side{display:grid;grid-template-columns:1.1fr 1fr;gap:26px;align-items:center}.fig .big{width:100%;height:380px}.rc .fig .big{height:100%;min-height:280px;max-height:340px}.rc .fig{display:flex;align-items:center;justify-content:center}
.figt h3{font:900 30px/1.1 Montserrat;color:var(--p2);margin-bottom:10px}.figt p{font-size:19px;margin:6px 0}
figcaption{font-size:14px;color:#5b6270;margin-top:6px;font-style:italic}
.note{font:700 34px/1.1 Caveat;color:var(--em);transform:rotate(-2deg);padding:0 20px}.note.right{text-align:right;transform:rotate(2deg)}
.row{display:grid;gap:26px;align-items:stretch}.rc{display:flex;flex-direction:column;gap:22px}.rc>*{flex:1}
.wave{display:block;width:calc(100% + 104px);margin:-20px -52px;height:60px}
/* Imágenes */
.img{display:block;object-fit:cover;background:#e8edf3}.circle{border-radius:50%;aspect-ratio:1}.rounded{border-radius:20px}
.blob{border-radius:62% 38% 54% 46%/48% 58% 42% 52%}
.ph{display:grid;place-items:center;text-align:center;border:4px dashed color-mix(in srgb,var(--p) 55%,transparent)!important;background:repeating-linear-gradient(45deg,color-mix(in srgb,var(--p) 6%,#fff) 0 12px,#fff 12px 24px)!important;color:var(--p2);padding:10px}
.ph div{display:flex;flex-direction:column;align-items:center;gap:2px}.ph b{font:900 16px Montserrat}.ph span{font-size:12.5px;line-height:1.2;max-width:200px}.phic{width:30px;height:30px}
/* Pie */
.ftr{margin:10px -52px -40px;background:var(--p2);color:#fff;padding:26px 52px 30px;position:relative}
.src{display:inline-block;background:var(--s);color:#fff;border-radius:0 30px 30px 0;margin-left:-52px;padding:10px 26px 10px 52px;font-size:18px;margin-bottom:16px}
.fgrid{display:grid;grid-template-columns:260px 1fr;gap:30px}.ftr h5{font:900 16px Montserrat;text-transform:uppercase;letter-spacing:.12em;color:var(--a);margin-bottom:6px}
.ftr p{font-size:14px;line-height:1.35;opacity:.95}.refs p{font-size:12.5px;margin-bottom:4px}
`;
}

async function main() {
  const [specPath, outBase] = process.argv.slice(2);
  if (!specPath || !outBase) { console.error('Uso: node infografia.js spec.json /ruta/salida/nombre'); process.exit(1); }
  specDir = path.dirname(path.resolve(specPath));
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const t = Object.assign({}, THEMES[spec.theme || 'menta-coral'] || THEMES['menta-coral'], spec.colors || {}, { background: spec.background || 'hex' });
  const W = spec.width || 1080;
  const blocks = spec.blocks.map(render);
  const head = spec.blocks[0]?.type === 'header' ? blocks.shift() : '';
  const foot = spec.blocks[spec.blocks.length - 1]?.type === 'footer' ? blocks.pop() : '';
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(spec.title || 'Infografía')}</title><style>${css(t, W)}</style></head>
<body><div class="wrap">${head}${blocks.join('\n')}${foot}</div></body></html>`;
  fs.mkdirSync(path.dirname(path.resolve(outBase)), { recursive: true });
  fs.writeFileSync(outBase + '.html', html);
  const { chromium } = req('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: 1200 }, deviceScaleFactor: spec.scale || 2 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.screenshot({ path: outBase + '.png', fullPage: true });
  await page.pdf({ path: outBase + '.pdf', width: W + 'px', height: (h + 2) + 'px', printBackground: true, pageRanges: '1' });
  await browser.close();
  console.log(`OK: ${outBase}.png (${W}x${h}px @${spec.scale || 2}x), .pdf, .html`);
  if (pending.length) {
    console.log('\nIMÁGENES PENDIENTES (hay huecos marcados en la infografía):');
    pending.forEach(p => console.log(`  ${p.n}. ${p.need} [forma: ${p.shape}${p.size ? ', ' + p.size : ''}]${p.tip ? ' — ' + p.tip : ''}`));
  }
}
main().catch(e => { console.error(e); process.exit(1); });
