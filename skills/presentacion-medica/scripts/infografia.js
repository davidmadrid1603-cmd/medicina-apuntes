// infografia.js — motor de infografías médicas verticales (HTML -> PNG + PDF)
// Uso: node infografia.js spec.json /ruta/salida/nombre   (genera nombre.html, nombre.png, nombre.pdf)
// El spec es JSON: { theme, style, background, width, blocks: [...] }. Ver references/infografia.md
// Al terminar imprime el CONTROL DE CALIDAD (desbordes, texto chico, contraste WCAG) y las IMÁGENES PENDIENTES.
const fs = require('fs'), path = require('path'), os = require('os'), { createRequire } = require('module');
const CACHE = path.join(os.homedir(), '.cache', 'medslides', 'node_modules');
const creq = createRequire(path.join(CACHE, 'x.js'));
const req = (n) => { try { return require(n); } catch (e) { try { return creq(n); } catch (e2) {
  return createRequire(path.join(process.cwd(), 'x.js'))(n); } } };
const React = req('react'), RDS = req('react-dom/server');

// ---------- Paletas (ver references/colorimetria.md) ----------
const THEMES = {
  'menta-coral':      { p: '0E7C7B', p2: '0A5958', s: 'FF6B4A', a: 'FFC93C', ink: '12263A', bg: 'EEF8F5', em: 'D62839' },
  'oceano-mandarina': { p: '1458A8', p2: '0B3C75', s: 'F28C28', a: '3FC1C9', ink: '0E1F33', bg: 'EAF3FB', em: 'D62839' },
  'cardio-rojo':      { p: 'B5172A', p2: '6E0D19', s: '1F5F8B', a: 'F4B942', ink: '22161A', bg: 'FFF4F2', em: 'C2410C' },
  'neuro-oro':        { p: '2E2A6B', p2: '1C1A45', s: 'F2B705', a: '4CC9F0', ink: '1B1935', bg: 'F6F4FB', em: 'D62839' },
  'endocrino-sol':    { p: 'E09F3E', p2: 'A86B12', s: '2E2A6B', a: '2EC4B6', ink: '1D1B3A', bg: 'FFF8EC', em: 'D62839' },
  'pulmon-cielo':     { p: '1D70A2', p2: '0F4C71', s: 'F28482', a: 'FFD166', ink: '102A3C', bg: 'EDF6FB', em: 'D62839' },
  'nefro-ambar':      { p: '00798C', p2: '004E5A', s: 'E89B2E', a: 'E76F51', ink: '13262B', bg: 'F1F7F6', em: 'D62839' },
  'gastro-bilis':     { p: '2D6A4F', p2: '1B4332', s: 'C8875A', a: 'E9C46A', ink: '17261F', bg: 'F2F7F3', em: 'D62839' },
  'infecto-gram':     { p: '5A2A82', p2: '3A1A57', s: 'E5508A', a: '7BC950', ink: '1E1530', bg: 'F6F1FA', em: 'D62839' },
};

// Paletas categóricas validadas (identidad de cada componente; daltonismo: ΔE ≥ 8 entre vecinos)
const CAT = {"cardio-rojo": ["C8102E", "257de0", "f2a600", "00b894", "6a4ce2"], "neuro-oro": ["4B3FA8", "f2a600", "00b894", "ec4647", "257de0"], "nefro-ambar": ["0089A0", "f47230", "6a4ce2", "f2a600", "ee7fac"], "pulmon-cielo": ["1F78B4", "f47230", "00b894", "6a4ce2", "f2a600"], "gastro-bilis": ["2E8B57", "6a4ce2", "f2a600", "257de0", "f47230"], "infecto-gram": ["7B3FA8", "ee7fac", "f2a600", "00b894", "257de0"]};
const DEFCAT = ['257de0','f47230','00b894','f2a600','6a4ce2'];
THEMES['nefro-lima'] = THEMES['nefro-ambar']; THEMES['neuro-uva'] = THEMES['neuro-oro'];
// Colores con nombre para ítems individuales (pastillas, hitos, barras)
const NAMED = { RED: 'D62839', CORAL: 'FF6B4A', ORANGE: 'F28C28', AMBER: 'F2A541', YELLOW: 'FFC93C', LIME: '7BC950', GREEN: '2A9D8F',
  TEAL: '0E7C7B', CYAN: '3FC1C9', BLUE: '1D70A2', NAVY: '0B3C75', PURPLE: '5B2A86', MAUVE: '8E7DA8', PINK: 'E86A92', OLIVE: '9BAA5A', BROWN: 'A9805B', GRAY: '7A8699' };

// ---------- Utilidades ----------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Marcado ligero: **énfasis** (negrita color de énfasis), ==resaltado== (marcador), __subrayado de color__
const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b class="em">$1</b>').replace(/==(.+?)==/g, '<mark>$1</mark>')
  .replace(/__(.+?)__/g, '<span class="ul">$1</span>').replace(/(^|[^*])\*([^*]+?)\*/g, '$1<i>$2</i>').replace(/\n/g, '<br>')
  .replace(/(\d)\s(%|mm|cm|L|h|mg|años|semanas|HU)(?![\wáéíóú])/g, '$1&nbsp;$2').replace(/\s([×:→])\s/g, '&nbsp;$1 ');
const SEM = { P: 'var(--p)', P2: 'var(--p2)', S: 'var(--s)', A: 'var(--a)', EM: 'var(--em)' };
let T = null;
const hexOf = (c) => { const m = String(c).match(/var\(--(\w+)\)/); return m ? T[m[1]] : String(c).replace('#', ''); };
const lum = (h) => { const v = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const onc = (c) => { const L = lum(hexOf(c)), Li = lum(T.ink); return (1.05) / (L + .05) >= (L + .05) / (Li + .05) ? '#fff' : '#' + T.ink; };
const mix = (h, k) => [0, 2, 4].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k) + parseInt(T.ink.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
// Colores claros (ámbar, amarillo, lima) son de relleno, nunca de texto: como texto pasan al tono oscuro del tema
const inkOf = (c) => { const h = hexOf(c); return 1.05 / (lum(h) + .05) >= 3 ? '#' + h : '#' + T.p2; };
const cc = (c, fb) => { const v = col(c, fb); return `--c:${v};--onc:${onc(v)};--ct:${inkOf(v)}`; };
const col = (c, fb) => c && SEM[String(c).toUpperCase()] ? SEM[String(c).toUpperCase()] : c ? '#' + (NAMED[String(c).toUpperCase()] || String(c).replace('#', ''))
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
    <div class="hbg">${HDECO === "marca" ? headerDeco() : ""}</div>${HDECO !== "marca" ? headerDeco() : ""}
    <div class="hmain">${b.kicker ? `<div class="kicker">${esc(b.kicker)}</div>` : ''}
      <h1>${pill}${md(b.title)}</h1>${b.subtitle ? `<div class="hsub">${md(b.subtitle)}</div>` : ''}</div>
    <div class="hside">${side}</div></header>`;
};

// ---------- Trazo de la cabecera según el tema ----------
// ---------- Decoración de cabecera: ECG solo en cardio; en el resto, silueta del órgano o del patógeno ----------
let HDECO = 'trazo', HMOTIFS = [], HMARK = null;
const MARKS = { 'nefro-ambar': 'GiKidneys', 'neuro-oro': 'GiBrain', 'pulmon-cielo': 'GiLungs', 'gastro-bilis': 'GiStomach', 'infecto-gram': 'fasciola', 'cardio-rojo': 'FaHeartPulse', 'endocrino-sol': 'gota' };
function shapeSvg(name, size, attrs = '') {
  if (SHAPES[name]) return `<svg width="${size}" height="${size}" viewBox="0 0 50 50" ${attrs}><path d="${SHAPES[name]}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const m = icon(name, 'x').match(/viewBox="([^"]+)"[^>]*>(.*)<\/svg>/s); return m ? `<svg width="${size}" height="${size}" viewBox="${m[1]}" fill="currentColor" ${attrs}>${m[2]}</svg>` : '';
}
function headerDeco() {
  if (HDECO === 'marca') return `<div class="hmark">${shapeSvg(HMARK, 250)}</div>`;
  if (HDECO === 'cadena') { let h = ''; for (let i = 0; i < 16; i++) h += shapeSvg(HMOTIFS[i % HMOTIFS.length], 34, `style="transform:rotate(${(i * 47) % 60 - 30}deg)"`); return `<div class="hchain">${h}</div>`; }
  return `<svg class="ecg" viewBox="0 0 1080 80" preserveAspectRatio="none"><path d="${ecgPath()}"/></svg>`;
}

function ecgPath() { let d = 'M0,50', x = 0; while (x < 1080) { d += ` L${x + 90},50 L${x + 100},44 L${x + 108},50 L${x + 118},50 L${x + 124},12 L${x + 132},74 L${x + 140},50 L${x + 160},50 L${x + 172},40 L${x + 186},50`; x += 186; } return d; }
B.intro = (b) => `<div class="intro" style="${cc(b.color, 'var(--em)')}">${b.icon ? icon(b.icon) : ''}<p>${md(b.text)}</p></div>`;
B.section = (b) => `<div class="sec" style="${cc(b.color, 'var(--s)')}">${b.num ? `<span class="secn">${esc(b.num)}</span>` : ''}<h2>${md(b.title)}</h2>${b.subtitle ? `<p>${md(b.subtitle)}</p>` : ''}</div>`;
B.stats = (b) => `<div class="stats">${b.items.map(i => `<div class="stat" style="${cc(i.color, 'var(--p)')}">
  ${i.icon ? `<div class="static">${icon(i.icon)}</div>` : ''}<div class="statv">${esc(i.value)}</div><div class="statl">${md(i.label)}</div></div>`).join('')}</div>`;
B.pictogram = (b) => { const c = col(b.color, 'var(--s)'); let h = ''; for (let i = 0; i < b.total; i++) h += `<span class="${i < b.filled ? 'on' : ''}">${icon(b.icon || 'FaUser')}</span>`;
  return `<div class="picto" style="--c:${c};--ct:${inkOf(c)}"><div class="pgrid">${h}</div><div class="ptext"><div class="pbig">${esc(b.big || `${b.filled} de cada ${b.total}`)}</div><p>${md(b.text)}</p></div></div>`; };
B.donuts = (b) => `<div class="donuts">${b.items.map((i, k) => { const c = col(i.color, (T.cat || DEFCAT)[k % 5]), r = 54, L = 2 * Math.PI * r, d = String(i.display || i.value + '%');
  return `<div class="donut" style="--dc:${c}"><svg viewBox="0 0 140 140"><circle cx="70" cy="70" r="${r}" class="dtrack"/><circle cx="70" cy="70" r="${r}" style="stroke:var(--dc)" stroke-dasharray="${L * i.value / 100} ${L}" transform="rotate(-90 70 70)"/>
  <text x="70" y="${d.length > 5 ? 79 : 82}" text-anchor="middle" class="dval" style="font-size:${d.length > 5 ? 29 : 40}px">${esc(d)}</text></svg><div class="dl"><i class="dkey"></i>${md(i.label)}</div></div>`; }).join('')}</div>`;
B.bars = (b) => { const max = b.max || Math.max(...b.items.map(i => i.value));
  return `<div class="bars">${b.title ? `<h3>${md(b.title)}</h3>` : ''}${b.items.map(i => `<div class="bar"><div class="bl">${md(i.label)}</div><div class="bt"><div class="bf" style="width:${(100 * i.value / max).toFixed(1)}%;--c:${col(i.color, 'var(--p)')}"></div></div><div class="bv">${esc(i.display ?? i.value)}</div></div>`).join('')}</div>`; };
B.chevrons = (b) => `<div class="chev">${b.items.map((i, k) => `<div class="chv" style="${cc(i.color, ['var(--p)', 'var(--s)', 'var(--a)', 'var(--p2)'][k % 4])}"><b>${esc(i.value)}</b><span>${md(i.label)}</span></div>`).join('')}</div>`;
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
B.milestones = (b) => `<div class="ms">${b.items.map((i, k) => { const c = col(i.color, ['var(--s)', 'var(--p)', 'var(--p2)', 'var(--a)'][k % 4]);
  const text = `<div class="mst"><div class="mtag">${esc(i.tag)}</div><div class="mtitle">${md(i.title)}</div><div class="mtext">${md(i.text)}</div></div>`;
  const pics = `<div class="mpics">${(i.images || []).map((s, j) => img(s, j === 0 ? 'circle' : 'rounded')).join('')}<svg class="marrow" viewBox="0 0 120 120"><path d="M20,15 C-5,60 15,100 70,105" /><path d="M58,94 L72,105 L56,114"/></svg></div>`;
  return `<div class="msi ${k % 2 ? 'r' : 'l'}" style="--c:${c};--onc:${onc(c)};--ct:${inkOf(c)}">${k % 2 ? pics : text}<div class="mnum">${String(k + 1).padStart(2, '0')}</div>${k % 2 ? text : pics}</div>`; }).join('')}</div>`;
B.versus = (b) => `<div class="vs"><div class="vsh"><div>${esc(b.left)}</div><div></div><div>${esc(b.right)}</div></div>${b.rows.map((r, k) => `
  <div class="vsr"><div class="vsl">${md(r.left)}</div><div class="vsm"><span>${k + 1}</span><b>${md(r.label)}</b></div><div class="vsrr ${r.changed === false ? 'same' : ''}">${md(r.right)}</div></div>`).join('')}</div>`;
B.cards = (b) => `<div class="cards" style="--n:${b.cols || 2}">${b.items.map(i => `<div class="card" style="${cc(i.color, 'var(--p)')}">
  ${i.image ? img(i.image, 'rounded', 'cimg') : ''}<div class="cbody">${i.icon ? `<div class="cic">${icon(i.icon)}</div>` : ''}<h4>${md(i.title)}</h4>
  ${(i.lines || []).map(l => `<p>${md(l)}</p>`).join('')}</div>${i.tag ? `<div class="ctag">${md(i.tag)}</div>` : ''}</div>`).join('')}</div>`;
B.hexgallery = (b) => `<div class="hexg">${b.items.map((i, k) => `<div class="hex ${k % 2 ? 'off' : ''}" style="${cc(i.color, 'var(--p)')}">${img(i.image, 'hexi')}${i.label ? `<div class="hexl">${md(i.label)}</div>` : ''}</div>`).join('')}</div>`;
B.checklist = (b) => `<div class="check">${b.title ? `<h3>${md(b.title)}</h3>` : ''}${b.items.map(i => `<div class="ck">${icon('FaCircleCheck')}<span>${md(i)}</span></div>`).join('')}</div>`;
B.callout = (b) => { const v = b.variant || 'barra', ic = b.icon ? `<div class="coic">${icon(b.icon)}</div>` : '';
  if (v === 'etiqueta') return `<div class="callout cv-etiqueta" style="${cc(b.color, 'var(--em)')}"><div class="cvlab">${icon(b.icon || 'FaTriangleExclamation')}<span>${esc(b.label || 'Alerta')}</span></div><div class="cvbody">${b.title ? `<h3>${md(b.title)}</h3>` : ''}<p>${md(b.text)}</p></div></div>`;
  return `<div class="callout cv-${v}" style="${cc(b.color, 'var(--em)')}">${ic}<div>${b.title ? `<h3>${md(b.title)}</h3>` : ''}<p>${md(b.text)}</p></div></div>`; };
B.flow = (b) => `<div class="flow">${b.items.map((i, k) => `${k ? '<div class="farr">' + icon('FaArrowRight') + '</div>' : ''}<div class="fi">${md(i)}</div>`).join('')}</div>`;
B.table = (b) => `<div class="tblw"><table><thead><tr>${b.head.map(h => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>${b.legend ? `<div class="legend">${md(b.legend)}</div>` : ''}</div>`;
B.image = (b) => `<figure class="fig ${b.side ? 'side' : ''}">${img(b.image, b.image?.shape || 'rounded', 'big')}${b.side ? `<div class="figt">${b.title ? `<h3>${md(b.title)}</h3>` : ''}${(b.bullets || []).map(t => `<p>• ${md(t)}</p>`).join('')}</div>` : ''}${b.caption ? `<figcaption>${md(b.caption)}</figcaption>` : ''}</figure>`;
B.note = (b) => `<div class="note ${b.align || ''}">${esc(b.text)}</div>`;
B.row = (b) => `<div class="row" style="grid-template-columns:${(b.widths || b.cols.map(() => 1)).map(w => `minmax(0,${w}fr)`).join(' ')}">${b.cols.map(c => `<div class="rc">${render(c)}</div>`).join('')}</div>`;
B.footer = (b) => `<footer class="ftr">${b.source ? `<div class="src"><b>Fuente:</b> ${md(b.source)}</div>` : ''}<div class="fgrid">
  ${b.authors ? `<div><h5>Autores</h5>${b.authors.map(a => `<p>${esc(a)}</p>`).join('')}</div>` : ''}
  ${b.references ? `<div class="refs"><h5>Referencias</h5>${b.references.map((r, k) => `<p>${k + 1}. ${esc(r)}</p>`).join('')}</div>` : ''}</div></footer>`;
B.wave = (b) => `<svg class="wave" viewBox="0 0 1080 60" preserveAspectRatio="none"><path d="M0,30 C180,60 360,0 540,30 C720,60 900,0 1080,30 L1080,60 L0,60 Z" style="fill:${col(b.color, 'var(--p)')}" opacity="${b.opacity || .12}"/></svg>`;
B.hero = (b) => `<div class="hero" style="${cc(b.color, 'var(--s)')}"><div class="herov">${esc(b.value)}</div><div class="herot">${b.kicker ? `<div class="herok">${esc(b.kicker)}</div>` : ''}<p>${md(b.text)}</p></div>${b.icon ? `<div class="heroi">${icon(b.icon)}</div>` : ''}</div>`;
// ---------- Bloques dibujados en SVG (rueda, embudo) ----------
// Geometría copiada de las ilustraciones aprobadas de la infografía de triquinosis (dic 2026).
const sx = (s) => esc(String(s ?? ''));
const ST = (x, y, txt, o = {}) => `<text x="${x}" y="${y}" font-family="Inter, Poppins, sans-serif" font-size="${o.s || 24}" font-weight="${o.w || 500}" fill="${o.f || '#' + T.ink}" text-anchor="${o.a || 'start'}">${sx(txt)}</text>`;
const SL = (x, y, arr, o = {}) => [].concat(arr || []).flatMap(t => String(t).split('\n')).map((t, i) => ST(x, y + i * (o.lh || (o.s || 24) * 1.25), t, o)).join('');
const nl = (t) => [].concat(t || []).flatMap(x => String(x).split('\n')).length;
function svgIcon(name, x, y, s, fill) {
  const m = icon(name, 'x'); if (!m) return '';
  const i = m.indexOf('>'), head = m.slice(0, i).replace(/ (fill|stroke|height|width|style|color|stroke-width|class|aria-hidden)="[^"]*"/g, '');
  return (head + m.slice(i)).replace('<svg', `<svg x="${x}" y="${y}" width="${s}" height="${s}" fill="${fill}" color="${fill}"`);
}
const hx = (c) => '#' + hexOf(c);
const toWhite = (h, k) => '#' + [0, 2, 4].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('');
const between = (a, b, k) => '#' + [0, 2, 4].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
// tono legible sobre blanco (≥ 3:1 para títulos grandes): oscurece hacia la tinta si hace falta
const legible = (c, min = 3) => { const h = hexOf(c); let k = 0, x = h; while (1.05 / (lum(x) + .05) < min && k < 1) { k += .1; x = mix(h, k); } return '#' + x; };
const svgBox = (W, H, inner, cls) => `<div class="svgb ${cls}"><svg viewBox="0 0 ${W} ${H}" width="100%" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" rx="28" fill="#FFFDFC"/>${inner}</svg></div>`;

// Rueda: concepto central (círculo oscuro con anillo punteado) y 3-6 círculos grandes de color con ícono; el texto va afuera
const RCOL = ['var(--em)', 'var(--p)', 'var(--s)', 'var(--a)', 'var(--p2)', 'var(--s)'];
B.rueda = (b) => {
  const n = b.items.length, four = n === 4, W = 1100, H = four ? 640 : 800, cx = 550, cy = H / 2, c0 = b.center || {};
  const pos = four ? [[380, 130], [720, 130], [380, 510], [720, 510]]
    : b.items.map((_, k) => { const a = -Math.PI / 2 + k * 2 * Math.PI / n; return [cx + 250 * Math.cos(a), cy + 280 * Math.sin(a)]; });
  const cs = b.items.map((i, k) => hx(col(i.color, RCOL[k % 6]))), ctr = hx(col(c0.color, 'var(--p2)')), soft = toWhite(T.s, .6);
  let s = pos.map(([x, y], k) => `<path d="M${cx},${cy} L${x.toFixed(1)},${y.toFixed(1)}" stroke="${cs[k]}" stroke-width="10" stroke-linecap="round" opacity=".35"/>`).join('');
  s += `<circle cx="${cx}" cy="${cy}" r="150" fill="${toWhite(T.s, .88)}" stroke="#${T.s}" stroke-width="4" stroke-dasharray="12 10"/><circle cx="${cx}" cy="${cy}" r="118" fill="${ctr}"/>`;
  const on = onc(ctr), sub = on === '#fff' || on === '#ffffff' ? soft : '#' + T.ink;
  s += (c0.kicker ? ST(cx, cy - 18, String(c0.kicker).toUpperCase(), { a: 'middle', w: 800, s: 30, f: sub }) : '') + ST(cx, cy + (c0.kicker ? 26 : 12), String(c0.title || '').toUpperCase(), { a: 'middle', w: 900, s: 40, f: on }) + (c0.text ? ST(cx, cy + 60, c0.text, { a: 'middle', w: 600, s: 22, f: sub }) : '');
  b.items.forEach((i, k) => { const [x, y] = pos[k], c = cs[k], right = x >= cx - 5, tx = right ? x + 115 : x - 115, lines = nl(i.text);
    s += `<circle cx="${x}" cy="${y}" r="92" fill="#fff"/><circle cx="${x}" cy="${y}" r="80" fill="${c}"/>` + svgIcon(i.icon, x - 40, y - 40, 80, onc(c));
    const y0 = y - 14 - (lines - 1) * 14 + 14;
    s += ST(tx, y0 - 14, String(i.title).toUpperCase(), { a: right ? 'start' : 'end', w: 900, s: 30, f: legible(c) }) + SL(tx, y0 + 18, i.text, { a: right ? 'start' : 'end', s: 22, lh: 28 }); });
  return svgBox(W, H, s, 'rueda');
};

// Embudo: niveles que se estrechan y se oscurecen (de la sospecha a la confirmación) con llaves laterales opcionales
B.embudo = (b) => {
  const n = b.items.length, groups = b.groups || [], W = 1100, cx = groups.length ? 450 : 550, top = 40, Hl = 104, G = 10, W0 = 860, W1 = 290;
  const Hd = top + n * (Hl + G) - G + (b.footer ? 76 : 40);
  const stops = [toWhite(T.s, .75), toWhite(T.s, .5), toWhite(T.s, .2), '#' + T.s, '#' + T.p, '#' + T.p2];
  const ramp = (t) => { const u = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(u)); return between(stops[i].slice(1), stops[i + 1].slice(1), u - i); };
  const w = (k) => W0 - (W0 - W1) * k / n;
  let s = b.items.map((it, i) => { const y = top + i * (Hl + G), a = w(i) / 2, c = w(i + 1) / 2, fill = ramp(n > 1 ? i / (n - 1) : 0), tc = onc(fill);
    return `<path d="M${cx - a},${y} L${cx + a},${y} L${cx + c},${y + Hl} L${cx - c},${y + Hl} Z" fill="${fill}"/>` +
      ST(cx, y + (it.text ? 46 : 62), String(it.label).toUpperCase() + (it.tag ? ' · ' + String(it.tag).toUpperCase() : ''), { a: 'middle', w: 900, s: 26, f: tc }) +
      (it.text ? ST(cx, y + 78, it.text, { a: 'middle', w: 500, s: 21, f: tc }) : ''); }).join('');
  groups.forEach((g, k) => { const y1 = top + g.from * (Hl + G), y2 = top + (g.to + 1) * (Hl + G) - G, x = 900, c = legible(col(g.color, k % 2 ? 'var(--p2)' : 'var(--s)')), lab = nl(g.label);
    s += `<path d="M${x},${y1} L${x + 16},${y1} L${x + 16},${y2} L${x},${y2}" fill="none" stroke="${c}" stroke-width="4"/>` +
      SL(x + 32, (y1 + y2) / 2 - 30 - (lab - 2) * 15, g.label, { w: 900, s: 26, f: c, lh: 30 }) + SL(x + 32, (y1 + y2) / 2 + 40 - (lab < 2 ? 30 : 0), g.text, { s: 20, f: '#5C4448', lh: 25 }); });
  if (b.footer) s += ST(cx, Hd - 24, b.footer, { a: 'middle', s: 20, w: 600, f: '#5C4448' });
  return svgBox(W, Hd, s, 'embudo');
};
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
  const pat = { motif: '', hex: hex + ' 0 0/120px 104px', dots, grid, plain: '' }[kind || 'hex'];
  return [noise, pat, blobs, `linear-gradient(180deg, #${t.bg}, #ffffff 55%, #${t.bg})`].filter(Boolean).join(',');
}

function css(t, W) {
  return `${FONTS}
:root{--s-t:${inkOf('var(--s)')};--s-l:color-mix(in srgb,var(--s) 55%,#fff);--a-l:color-mix(in srgb,var(--a) 55%,#fff);--mk:#${lum(t.s) > lum(t.a) ? t.s : t.a};--on-s:${onc(t.s)};--on-p:${onc(t.p)};--p:#${t.p};--p2:#${t.p2};--s:#${t.s};--a:#${t.a};--ink:#${t.ink};--bg:#${t.bg};--em:#${t.em};--W:${W}px}
*{box-sizing:border-box;margin:0;padding:0;min-width:0}
body{width:${W}px;font:400 21px/1.42 Poppins,'Liberation Sans',sans-serif;color:var(--ink);background:${bgLayers(t.background, t)};-webkit-font-smoothing:antialiased}
.wrap{padding:0 52px 40px;display:flex;flex-direction:column;gap:34px}
b.em{color:var(--em);font-weight:700} mark{background:linear-gradient(transparent 36%,color-mix(in srgb,var(--mk) 55%,transparent) 36% 86%,transparent 86%);color:inherit;padding:0 .15em;box-decoration-break:clone;-webkit-box-decoration-break:clone}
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
.hsub{display:inline-block;margin-top:18px;background:var(--s);color:var(--on-s);font:800 22px/1.25 Montserrat;padding:10px 22px;border-radius:12px;box-shadow:4px 4px 0 #00000026;text-transform:uppercase;letter-spacing:.02em}
.hside{position:relative;z-index:2;display:flex;align-items:center;justify-content:center;padding:30px 40px 30px 0}
.hdr.diagonal .hside{color:var(--p2)}
.himg{width:250px;height:250px;border:8px solid #fff;box-shadow:0 0 0 6px var(--a)}
.hicon{font-size:150px;color:var(--p);filter:drop-shadow(6px 6px 0 color-mix(in srgb,var(--s) 55%,transparent))}
.hdr.banner .hicon{color:#fff}
.bignum{font:400 190px/.8 'Bebas Neue';color:var(--p2);text-align:center;text-shadow:6px 6px 0 color-mix(in srgb,var(--s) 60%,transparent)}.bignum small{display:block;font:800 20px Montserrat;letter-spacing:.2em;color:var(--s-t)}
.hdr.banner .bignum{color:#fff}
/* Intro (globo) */
.intro{display:flex;gap:18px;align-items:center;background:var(--c);color:var(--onc,#fff);border-radius:42px 42px 42px 8px;padding:24px 34px;font:600 22px/1.35 Poppins;box-shadow:6px 6px 0 color-mix(in srgb,var(--c) 35%,transparent)}
.intro .ic{font-size:54px;flex:none}.intro b.em{color:inherit;text-decoration:underline}
/* Sección */
.sec{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.sec h2{background:var(--c);color:var(--onc,#fff);font:900 30px/1.1 Montserrat;text-transform:uppercase;padding:12px 30px 12px 26px;clip-path:polygon(0 0,100% 0,calc(100% - 22px) 100%,0 100%);padding-right:48px}
.secn{display:grid;place-items:center;width:62px;height:62px;border-radius:50%;background:#fff;color:var(--ct,var(--c));border:5px solid var(--c);font:400 38px/1 'Bebas Neue'}
.sec p{flex-basis:100%;font-size:19px;color:color-mix(in srgb,var(--ink) 75%,transparent)}
/* Cifras */
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:20px}
.stat{display:flex;flex-direction:column;justify-content:center;background:#fff;border:3px solid var(--c);border-radius:24px;padding:20px 22px;box-shadow:7px 7px 0 color-mix(in srgb,var(--c) 30%,transparent);position:relative}
.static{font-size:34px;color:var(--ct,var(--c));margin-bottom:6px}
.statv{font:400 76px/.95 'Bebas Neue';color:var(--ct,var(--c));letter-spacing:.01em}
.statl{font-size:18px;line-height:1.3;margin-top:6px}
/* Pictograma */
.picto{display:flex;flex-direction:column;justify-content:center;gap:16px;background:#fff;border-radius:26px;padding:22px 26px;border:3px dashed color-mix(in srgb,var(--c) 50%,transparent)}
.pgrid{display:grid;grid-template-columns:repeat(5,40px);gap:8px}.pgrid span{color:#c9d1dc;font-size:40px}.pgrid span.on{color:var(--ct,var(--c))}
.pbig{font:400 58px/1 'Bebas Neue';color:var(--ct,var(--c));white-space:nowrap}.ptext p{font-size:19px;line-height:1.3}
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
.chev{display:flex}.chv{flex:1;background:var(--c);color:var(--onc,#fff);text-align:center;padding:16px 26px 14px 40px;margin-right:-14px;clip-path:polygon(0 0,calc(100% - 22px) 0,100% 50%,calc(100% - 22px) 100%,0 100%,22px 50%)}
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
.tli::after{content:'';height:96px;flex:none}
/* Hitos en zigzag */
.ms{position:relative;display:flex;flex-direction:column;gap:6px}
.ms::before{content:'';position:absolute;left:50%;top:10px;bottom:10px;width:6px;margin-left:-3px;background:repeating-linear-gradient(180deg,var(--p) 0 18px,color-mix(in srgb,var(--p) 50%,#fff) 18px 26px);border-radius:3px}
.msi{display:grid;grid-template-columns:minmax(0,1fr) 110px minmax(0,1fr);align-items:center;position:relative}
.mnum{z-index:1;justify-self:center;width:96px;height:96px;border-radius:50%;background:#fff;border:7px solid var(--c);display:grid;place-items:center;font:400 50px/1 'Bebas Neue';color:var(--ct,var(--c));box-shadow:0 0 0 7px color-mix(in srgb,var(--c) 25%,transparent)}
.mst{background:#ffffffe8;border-radius:22px;padding:0 0 18px;overflow:hidden;box-shadow:0 2px 0 #0000000d}
.mtag{background:var(--c);color:var(--onc,#fff);font:900 25px/1 Montserrat;text-transform:uppercase;text-align:center;padding:12px 16px;letter-spacing:.02em}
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
.vsm span{display:grid;place-items:center;width:58px;height:58px;border-radius:50%;background:var(--s);color:var(--on-s);font:400 36px/1 'Bebas Neue';box-shadow:0 0 0 5px color-mix(in srgb,var(--s) 25%,transparent)}
.vsm b{font:800 16px/1.15 Montserrat;text-transform:uppercase;color:var(--p2)}
/* Tarjetas */
.cards{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:22px}
.card{background:#fff;border-radius:24px;border:3px solid color-mix(in srgb,var(--c) 45%,transparent);overflow:hidden;display:flex;flex-direction:column;box-shadow:7px 7px 0 color-mix(in srgb,var(--c) 22%,transparent)}
.cimg{width:100%;height:190px;border-radius:0!important}
.cbody{padding:18px 22px;flex:1}.cic{font-size:40px;color:var(--ct,var(--c));margin-bottom:8px}
.card h4{font:900 24px/1.15 Montserrat;color:var(--ct,var(--c));text-transform:uppercase;margin-bottom:8px}.card p{font-size:18px;line-height:1.35}
.ctag{background:var(--c);color:var(--onc,#fff);font:800 17px/1.2 Montserrat;text-align:center;padding:10px;text-transform:uppercase;letter-spacing:.03em}
/* Hexágonos */
.hexg{display:flex;justify-content:center;flex-wrap:wrap;gap:0 14px;padding:0 0 40px}
.hex{width:230px;position:relative;filter:drop-shadow(0 0 0 var(--c))}.hex.off{margin-top:120px}
.hexi{width:230px;height:265px;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);border-radius:0!important;background:color-mix(in srgb,var(--c) 30%,#fff)}
.hexl{position:absolute;left:50%;bottom:-10px;transform:translateX(-50%);background:var(--c);color:var(--onc,#fff);font:800 17px/1.1 Montserrat;padding:8px 16px;border-radius:20px;white-space:nowrap;text-transform:uppercase}
/* Checklist, callout, flujo */
.check{background:#fff;border-radius:24px;padding:22px 26px;display:flex;flex-direction:column;justify-content:center}.ck{display:flex;gap:14px;align-items:center;margin:10px 0;font-size:19px;font-weight:600}
.ck .ic{font-size:30px;color:var(--p);flex:none}
.callout{display:flex;gap:22px;align-items:center;background:color-mix(in srgb,var(--c) 10%,#fff);border:3px solid var(--c);border-radius:26px;padding:24px 28px}
.coic{font-size:64px;color:var(--ct,var(--c));flex:none}.callout h3{font:900 28px/1.1 Montserrat;color:var(--ct,var(--c));text-transform:uppercase;margin-bottom:6px}.callout p{font-size:19px}
.flow{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.fi{flex:1;background:var(--p);color:#fff;border-radius:40px;padding:14px 20px;text-align:center;font:700 18px/1.25 Montserrat}
.farr{font-size:28px;color:var(--s-t)}
/* Tabla */
.tblw{background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 2px 0 #0000000d}table{width:100%;border-collapse:collapse;font-size:17px}
th{background:var(--p2);color:#fff;font:800 17px Montserrat;text-transform:uppercase;padding:14px 12px;text-align:left}td{padding:12px;border-top:1px solid #00000012;vertical-align:top}
tr:nth-child(even) td{background:color-mix(in srgb,var(--p) 6%,#fff)}td:first-child{font-weight:700;color:var(--p2)}.legend{font-size:14px;padding:10px 14px;color:#5b6270}
/* Imagen */
.fig.side{display:grid;grid-template-columns:1.1fr 1fr;gap:26px;align-items:center}.fig .big{width:100%;height:380px}.rc .fig .big{height:100%;min-height:280px;max-height:340px}.rc .fig{display:flex;align-items:center;justify-content:center}
.figt h3{font:900 30px/1.1 Montserrat;color:var(--p2);margin-bottom:10px}.figt p{font-size:19px;margin:6px 0}
figcaption{font-size:14px;color:#5b6270;margin-top:6px;font-style:italic}
.note{font:700 32px/1.15 Caveat;color:var(--p2);padding:0 4px}.note.right{text-align:right}
.row{display:grid;gap:26px;align-items:stretch}.rc{display:flex;flex-direction:column;gap:22px}.rc>*{flex:1}
.wave{display:block;width:calc(100% + 104px);margin:-20px -52px;height:60px}
/* Imágenes */
.img.full{height:auto!important;max-height:none!important;object-fit:contain;background:none;border-radius:20px;box-shadow:0 6px 0 rgba(0,0,0,.06)}
.svgb{margin:var(--sp2) 0;border-radius:28px;box-shadow:0 6px 0 rgba(0,0,0,.06);line-height:0}.svgb svg{display:block}.svgb text{stroke:none!important;paint-order:normal!important}
.img{display:block;object-fit:cover;background:#e8edf3}.circle{border-radius:50%;aspect-ratio:1}.rounded{border-radius:20px}
.blob{border-radius:62% 38% 54% 46%/48% 58% 42% 52%}
.ph{display:grid;place-items:center;text-align:center;border:4px dashed color-mix(in srgb,var(--p) 55%,transparent)!important;background:repeating-linear-gradient(45deg,color-mix(in srgb,var(--p) 6%,#fff) 0 12px,#fff 12px 24px)!important;color:var(--p2);padding:10px}
.ph div{display:flex;flex-direction:column;align-items:center;gap:2px}.ph b{font:900 16px Montserrat}.ph span{font-size:12.5px;line-height:1.2;max-width:200px}.phic{width:30px;height:30px}
/* Pie */
.ftr{margin:10px -52px -40px;background:var(--p2);color:#fff;padding:26px 52px 30px;position:relative}
.src{display:inline-block;background:var(--s);color:var(--on-s);border-radius:0 30px 30px 0;margin-left:-52px;padding:10px 26px 10px 52px;font-size:18px;margin-bottom:16px}
.fgrid{display:grid;grid-template-columns:260px 1fr;gap:30px}.ftr h5{font:900 16px Montserrat;text-transform:uppercase;letter-spacing:.12em;color:var(--a-l);margin-bottom:6px}
.ftr p{font-size:14px;line-height:1.35;opacity:.95}.refs p{font-size:12.5px;margin-bottom:4px}
`;
}


// ---------- Tokens de diseño + estilos completos (pop, editorial) ----------

// ---------- Fondo temático (motivos del tema, muy tenues) ----------
// Formas propias en línea (stroke) + íconos de las librerías. Se dibujan en un mosaico y se difuminan hacia el centro.
const SHAPES = {
  calculo: 'M20,8 L34,4 L46,14 L44,30 L30,38 L14,34 L6,20 Z M18,16 L24,14 M30,22 L36,26',
  gota: 'M25,4 C25,4 8,24 8,33 A17,17 0 0 0 42,33 C42,24 25,4 25,4 Z',
  rinon: 'M30,4 C14,4 6,16 6,26 C6,38 14,46 26,46 C34,46 38,40 34,34 C30,28 30,22 34,16 C38,10 38,4 30,4 Z',
  fasciola: 'M25,2 C36,10 40,24 34,40 C31,46 27,49 25,49 C23,49 19,46 16,40 C10,24 14,10 25,2 Z M25,10 L25,42 M25,18 L31,14 M25,26 L32,22 M25,18 L19,14 M25,26 L18,22',
  huevo: 'M25,6 C37,6 44,18 44,28 C44,40 36,46 25,46 C14,46 6,40 6,28 C6,18 13,6 25,6 Z M15,13 C20,10 30,10 35,13',
  lombriz: 'M4,30 C12,10 22,10 26,24 C30,38 40,38 46,18',
  neurona: 'M25,25 m-7,0 a7,7 0 1,0 14,0 a7,7 0 1,0 -14,0 M18,22 L6,10 M10,14 L4,16 M32,22 L44,8 M31,30 L46,42 M40,37 L46,34 M20,31 L10,46',
  eritrocito: 'M25,25 m-19,0 a19,15 0 1,0 38,0 a19,15 0 1,0 -38,0 M25,25 m-8,0 a8,5 0 1,0 16,0 a8,5 0 1,0 -16,0',
  alveolo: 'M18,20 m-10,0 a10,10 0 1,0 20,0 a10,10 0 1,0 -20,0 M34,26 m-9,0 a9,9 0 1,0 18,0 a9,9 0 1,0 -18,0 M22,38 m-8,0 a8,8 0 1,0 16,0 a8,8 0 1,0 -16,0 M25,2 L25,12',
};

Object.assign(SHAPES, {
  giardia: 'M25,4 C35,4 40,14 40,24 C40,34 33,42 25,46 C17,42 10,34 10,24 C10,14 15,4 25,4 Z M16,18 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0 M26,18 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0 M21,31 L29,31 M22,45 C20,48 16,49 12,48 M28,45 C30,48 34,49 38,48 M11,28 C6,30 4,34 3,39 M39,28 C44,30 46,34 47,39',
  trichinella: 'M27.0,25.8 L27.0,26.2 L26.8,26.6 L26.5,27.0 L26.0,27.3 L25.5,27.6 L24.8,27.8 L24.0,27.9 L23.1,27.9 L22.3,27.8 L21.4,27.5 L20.7,27.0 L20.0,26.5 L19.4,25.8 L19.1,25.0 L18.9,24.2 L19.0,23.3 L19.3,22.4 L19.9,21.5 L20.7,20.7 L21.8,20.0 L23.1,19.5 L24.5,19.1 L26.0,18.9 L27.6,19.0 L29.2,19.3 L30.7,19.8 L32.1,20.6 L33.4,21.6 L34.3,22.7 L35.0,24.0 L35.3,25.5 L35.3,26.9 L34.8,28.4 L34.0,29.8 L32.8,31.1 L31.2,32.2 L29.4,33.2 L27.3,33.8 L25.0,34.2 L22.7,34.2 L20.3,33.9 L18.0,33.2 L15.8,32.3 L13.9,31.0 L12.4,29.4 L11.3,27.6 L10.6,25.7 L10.4,23.7 L10.7,21.6 L11.6,19.6 L13.0,17.7 L14.9,16.0 L17.2,14.6 L19.9,13.6 L22.9,12.9 L26.0,12.6 L29.2,12.8 L32.3,13.4 L35.3,14.5 L38.0,16.0 L40.2,17.8 L42.0,20.0 L43.3,22.4 L43.9,25.0 L43.8,27.6 L43.0,30.2 L41.6,32.7 L39.5,35.0 L36.9,37.0 L33.7,38.6 L30.2,39.8 L26.4,40.4 L22.4,40.5 L18.4,40.1 L14.6,39.1 L11.0,37.5 L7.9,35.5 L5.3,33.0 L3.4,30.2 L2.2,27.2',
  trichinella_adulto: 'M5,42 C8,28 16,26 20,32 C24,38 30,38 32,28 C34,18 40,12 46,10 M44,8 a2.5,2.5 0 1,1 3,4',
  taenia: 'M25,4 C33,4 37,10 37,16 C37,22 33,26 25,26 C17,26 13,22 13,16 C13,10 17,4 25,4 Z M16,15 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0 M28,15 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0 M20,6 L18,2 M25,4 L25,0 M30,6 L32,2 M22,26 L22,30 M28,26 L28,30 M19,30 L31,30 L32,36 L18,36 Z M17,36 L33,36 L34,43 L16,43 Z M15,43 L35,43 L36,50 L14,50 Z',
  plasmodio: 'M5,25 a20,17 0 1,0 40,0 a20,17 0 1,0 -40,0 M21,24 a6,6 0 1,0 12,0 a6,6 0 1,0 -12,0 M31,17 a2,2 0 1,0 4,0 a2,2 0 1,0 -4,0',
  ameba: 'M14,10 C20,4 26,10 30,8 C38,4 46,12 42,20 C40,24 46,28 42,34 C38,42 28,38 24,44 C18,48 8,42 10,34 C11,28 4,26 6,20 C8,14 10,12 14,10 Z M20,25 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0 M30,18 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0',
  bacilo: 'M6,14 a3,3 0 0,1 3,-3 L21,7 a3,3 0 0,1 2,6 L11,17 a3,3 0 0,1 -5,-3 Z M24,22 a3,3 0 0,1 3,-3 L40,17 a3,3 0 0,1 1,6 L28,25 a3,3 0 0,1 -4,-3 Z M8,32 a3,3 0 0,1 4,-2 L23,35 a3,3 0 0,1 -2,6 L10,37 a3,3 0 0,1 -2,-5 Z M28,36 a3,3 0 0,1 4,-3 L44,37 a3,3 0 0,1 -1,6 L31,41 a3,3 0 0,1 -3,-5 Z',
  virus: 'M13,25 a12,12 0 1,0 24,0 a12,12 0 1,0 -24,0 M25,13 L25,6 M25,37 L25,44 M13,25 L6,25 M37,25 L44,25 M16.5,16.5 L11.5,11.5 M33.5,33.5 L38.5,38.5 M33.5,16.5 L38.5,11.5 M16.5,33.5 L11.5,38.5 M23,4 L27,4 M23,46 L27,46 M4,23 L4,27 M46,23 L46,27',
  mosquito: 'M22,12 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0 M25,15 L25,42 M25,9 L25,2 M25,20 C16,10 8,12 10,18 C12,22 20,22 25,22 M25,20 C34,10 42,12 40,18 C38,22 30,22 25,22 M25,27 L14,34 L10,45 M25,27 L36,34 L40,45 M25,24 L12,27 L4,25 M25,24 L38,27 L46,25',
  ascaris: 'M8,42 C4,26 14,10 28,12 C40,14 44,26 36,32 C28,38 18,30 24,24 C28,20 34,24 32,28 M11,42 C7,27 16,13 28,15 C38,17 41,26 35,30',
  quiste: 'M7,25 a18,18 0 1,0 36,0 a18,18 0 1,0 -36,0 M11,25 a14,14 0 1,0 28,0 a14,14 0 1,0 -28,0 M17,22 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0 M27,22 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0 M22,30 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0',
});
// Patología -> silueta de cabecera + motivos de fondo (se detecta por palabras del título; se puede forzar en el spec)
const PATHO = [
  [/fasciol/i, 'fasciola', ['fasciola', 'huevo', 'GiSnail']], [/triquin|trichin/i, 'trichinella', ['trichinella', 'trichinella_adulto', 'trichinella']],
  [/tenia|taenia|cisticerc/i, 'taenia', ['taenia', 'quiste', 'huevo']], [/giardi/i, 'giardia', ['giardia', 'quiste']],
  [/malaria|paludismo|plasmod/i, 'plasmodio', ['plasmodio', 'eritrocito', 'mosquito']], [/ameb/i, 'ameba', ['ameba', 'quiste']],
  [/tubercul|\btb\b|micobact/i, 'bacilo', ['bacilo', 'alveolo']], [/dengue|zika|chikung/i, 'mosquito', ['mosquito', 'virus', 'gota']],
  [/ascari|toxocar/i, 'ascaris', ['ascaris', 'huevo', 'lombriz']], [/vih|virus|covid|influenza|hepatitis/i, 'virus', ['virus', 'gota']],
];
const pathoOf = (spec) => { const txt = (spec.title || '') + ' ' + (spec.blocks?.[0]?.title || '') + ' ' + (spec.blocks?.[0]?.pill || ''); return PATHO.find(([re]) => re.test(txt)); };

const MOTIFS = {
  'nefro-ambar': ['rinon', 'calculo', 'gota', 'GiKidneys'], 'cardio-rojo': ['eritrocito', 'FaHeartPulse', 'gota'],
  'neuro-oro': ['neurona', 'GiBrain', 'PiLightning'], 'pulmon-cielo': ['alveolo', 'GiLungs'], 'gastro-bilis': ['GiStomach', 'GiLiver', 'gota'],
  'infecto-gram': ['fasciola', 'huevo', 'lombriz', 'FaVirus', 'FaMosquito', 'GiSnail'],
};
function motifLayer(list, t) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const S = 560, cols = 3, rows = 3, parts = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const name = list[(r * cols + c + r) % list.length], size = 54 + rnd() * 30;
    const x = (c + .2 + rnd() * .6) * S / cols - size / 2, y = (r + .2 + rnd() * .6) * S / rows - size / 2, rot = Math.round(rnd() * 360);
    let inner;
    if (SHAPES[name]) inner = `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 50 50" overflow="visible"><path d="${SHAPES[name]}" fill="none" stroke="#${t.p}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${rot} 25 25)"/></svg>`;
    else { const m = icon(name, 'x').match(/viewBox="([^"]+)"[^>]*>(.*)<\/svg>/s); if (!m) continue;
      const vb = m[1].split(' ').map(Number);
      inner = `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${m[1]}"><g fill="#${t.p}" transform="rotate(${rot} ${vb[2] / 2} ${vb[3] / 2})">${m[2].replace(/fill="currentColor"/g, '')}</g></svg>`; }
    parts.push(inner);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" opacity="${t.motifOpacity || .09}">${parts.join('')}</svg>`;
  return `url('data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}')`;
}

const TOKENS = `
:root{--sp1:8px;--sp2:16px;--sp3:24px;--sp4:32px;--sp6:48px;--r1:12px;--r2:22px;--card:#fff;--line:#00000014;
  --sh:6px 6px 0 color-mix(in srgb,var(--c,var(--p)) 24%,transparent);--fs-body:21px;--fs-min:16px}
h1,h2,h3,h4,.mtitle,.statl,.dl,.herot p{text-wrap:balance} p,.mtext{text-wrap:pretty} *{hyphens:none}
.stat,.picto,.bars,.check,.chart,.mst,.vs,.card,.tblw{background:var(--card);border-radius:var(--r2)}
.stat,.picto,.card{border:3px solid var(--c,var(--p));box-shadow:var(--sh)}
.picto{border-style:solid;--c:var(--s)}
.wrap{gap:var(--sp4)}
/* Bandas de sección (a sangre) */
.band{margin:0 -52px;padding:var(--sp6) 52px;}
.band-none{padding:0 52px}
.band{display:flex;flex-direction:column;gap:var(--sp4)}
.band-tint{--bt:color-mix(in srgb,var(--p) 8%,transparent);background:linear-gradient(180deg,transparent 0,var(--bt) 140px,var(--bt) calc(100% - 140px),transparent 100%)}
.motif{position:absolute;inset:0;z-index:0;pointer-events:none;background-size:560px 560px;
  -webkit-mask-image:linear-gradient(90deg,#000 0,#0006 16%,#0000 34%,#0000 66%,#0006 84%,#000 100%);mask-image:linear-gradient(90deg,#000 0,#0006 16%,#0000 34%,#0000 66%,#0006 84%,#000 100%)}
body{position:relative} .wrap{position:relative;z-index:1}
.band-dark{background:var(--p2);color:#EAF4F4;--card:#ffffff10;--line:#ffffff22}
.band-dark .dtrack{stroke:#ffffff26!important} .band-dark svg text{stroke:none}

.band-dark .dl b.em{color:var(--s-l)} .band-dark .callout{color:var(--ink)} .band-dark .dl{color:#ffffffd9}
.band-dark .sec h2{background:#fff;color:var(--p2)} .band-dark .secn{background:var(--p2);color:#fff;border-color:#fff}
.band-dark .note{color:#fff}
.dval{fill:var(--ink)} .donut circle:not(.dtrack){stroke-width:18} .dkey{display:inline-block;width:14px;height:14px;border-radius:4px;background:var(--dc);margin-right:7px;vertical-align:-1px}
/* Alertas: variantes */
.cv-barra{background:var(--card);border:none;border-left:14px solid var(--c);border-radius:var(--r1);box-shadow:var(--sh)}
.cv-barra .coic{width:84px;height:84px;border-radius:50%;background:color-mix(in srgb,var(--c) 12%,#fff);display:grid;place-items:center;font-size:44px}
.cv-solido{background:var(--c);border:none;color:var(--onc);box-shadow:7px 7px 0 color-mix(in srgb,var(--c) 30%,transparent)}
.cv-solido h3,.cv-solido .coic{color:var(--onc)!important} .cv-solido b.em{color:var(--onc);text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:4px}
.cv-solido .coic{width:90px;height:90px;border-radius:50%;background:#ffffff26;display:grid;place-items:center;font-size:60px}
.cv-etiqueta{align-items:stretch;display:grid;grid-template-columns:170px 1fr;padding:0;gap:0;overflow:hidden;background:var(--card);border:4px solid var(--c);box-shadow:7px 7px 0 color-mix(in srgb,var(--c) 28%,transparent)}
.cvlab{background:var(--c);color:var(--onc);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font:900 18px/1 Montserrat;text-transform:uppercase;letter-spacing:.12em;padding:18px}
.cvlab .ic{font-size:52px} .cvbody{padding:22px 28px}
.cv-franjas{background:var(--card);border:none;position:relative;padding:30px 32px;box-shadow:var(--sh);
  outline:12px solid transparent;border-image:repeating-linear-gradient(135deg,var(--c) 0 16px,#fff 16px 30px) 14;border-style:solid;border-width:14px}
.hmark{position:absolute;right:31%;top:50%;margin-top:-125px;color:#fff;opacity:.16;transform:rotate(-10deg);z-index:0}
.hchain{position:absolute;left:52px;right:48%;bottom:20px;display:flex;justify-content:space-between;color:#ffffff45;z-index:1}
/* Héroe */
.hero{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:var(--sp3);padding:var(--sp2) 0}
.herov{font:400 230px/.78 'Bebas Neue';color:var(--ct,var(--c));letter-spacing:-.01em;text-shadow:8px 8px 0 color-mix(in srgb,var(--c) 22%,transparent)}
.herok{font:900 18px/1 Montserrat;letter-spacing:.16em;text-transform:uppercase;color:var(--ct,var(--c));margin-bottom:10px}
.herot p{font:600 30px/1.2 Poppins} .heroi{font-size:120px;color:color-mix(in srgb,var(--c) 30%,transparent)}
`;
const STYLES = {
pop: `.hpill{color:var(--p2)}`,
editorial: `
:root{--card:#fff;--sh:none}
body{background:#FBF9F5!important;font-family:Poppins}
.stat,.picto,.card{border:1px solid #1a1a1a22!important;box-shadow:none} .bars,.chart,.check,.tblw,.mst,.vs{box-shadow:none;border:1px solid #1a1a1a1a}
.hdr{color:var(--ink);min-height:0;border-bottom:3px solid var(--ink);margin-bottom:8px}.hdr .hbg,.ecg{display:none}
.hdr .hmain{padding:64px 0 40px 52px}.kicker{color:var(--p);opacity:1}
.hdr h1{font:400 96px/.98 'DM Serif Display';text-shadow:none;letter-spacing:-.02em}
.hpill{background:none;box-shadow:none;color:var(--p);padding:0;margin:0;font-style:italic;font-size:1em}
.hsub{background:none;box-shadow:none;color:var(--ink);text-transform:none;font:400 26px/1.3 Poppins;padding:0;letter-spacing:0;opacity:.75}
.himg{border:none;box-shadow:none}
.intro{background:none;color:var(--ink);box-shadow:none;border-left:6px solid var(--p);border-radius:0;padding:4px 0 4px 28px;font:400 30px/1.35 'DM Serif Display'}
.intro b.em{color:var(--p);text-decoration:none}.intro .ic{color:var(--p);font-size:44px}
.sec{border-top:1.5px solid var(--ink);padding-top:22px;gap:22px}
.sec h2{background:none;color:var(--ink);clip-path:none;padding:0;font:400 46px/1.05 'DM Serif Display';text-transform:none;letter-spacing:-.01em}
.secn{width:auto;height:auto;border:none;background:none;color:var(--ct,var(--c));font:400 64px/1 'DM Serif Display';border-radius:0}
.statv,.pbig,.herov,.bv,.chv b,.mnum,.tly{font-family:'DM Serif Display'!important}
.statv{font-size:72px}.herov{font-size:200px;text-shadow:none}
.mtag,.ctag{text-transform:none;font:700 18px Poppins;letter-spacing:.02em} .mtitle{font:400 34px/1.1 'DM Serif Display'}
.mnum{box-shadow:none;border-width:3px}
.chv{clip-path:none!important;margin-right:4px;padding:18px 20px!important;border-radius:0}
.callout{border-radius:0;border-width:0 0 0 8px;background:color-mix(in srgb,var(--c) 7%,#fff)}
.callout h3{text-transform:none;font:400 32px/1.1 'DM Serif Display'}
.note{font:italic 400 26px/1.2 'DM Serif Display';transform:none;color:var(--p)}
.ftr{background:#1D1F21}.src{background:none;color:#fff;padding-left:52px;border-bottom:1px solid #ffffff33;border-radius:0}
.band-tint{--bt:#F1EDE4} .band-tint b.em{color:#B81F30}.band-dark{background:#1D1F21}
.band-dark .sec h2{background:none;color:#fff}.band-dark .secn{background:none;color:var(--a)}.band-dark .sec{border-color:#ffffff55}
.ph{border-width:2px!important;border-style:solid!important;background:#EFECE6!important;border-color:#00000018!important}`
};

// Ritmo visual: cada sección necesita un ancla (ilustración, gráfico, cifra o banda de color) y no más de 2 bloques planos seguidos
const ANCLA = ['image', 'hero', 'stats', 'donuts', 'bars', 'chart', 'pictogram', 'rueda', 'embudo', 'hexgallery', 'milestones', 'chevrons'];
const PLANO = ['cards', 'checklist', 'table', 'flow', 'note', 'versus', 'timeline'];
function ritmo(blocks) {
  const out = [], conImg = (b) => b.type === 'cards' && b.items.some(i => i.image);
  let sec = null, own = [], run = [];
  const cierra = () => { if (sec && own.length && !sec.band && !own.some(x => ANCLA.includes(x.type) || conImg(x))) out.push(`Ritmo: la sección "${sec.title}" no tiene ancla visual (ilustración, gráfico, cifra o banda de color)`); };
  for (const b of blocks.flatMap(x => x.type === 'row' ? x.cols : [x])) {
    if (b.type === 'section') { cierra(); sec = b; own = []; run = []; continue; }
    if (['header', 'footer', 'wave'].includes(b.type)) continue;
    own.push(b); run = PLANO.includes(b.type) && !conImg(b) ? run.concat(b.type) : [];
    if (run.length === 3) out.push(`Ritmo: 3 bloques planos seguidos en "${sec?.title || 'inicio'}" (${run.join(' → ')}); intercala una imagen, una cifra o un bloque de color`);
  }
  cierra(); return out;
}
async function main() {
  const [specPath, outBase] = process.argv.slice(2);
  if (!specPath || !outBase) { console.error('Uso: node infografia.js spec.json /ruta/salida/nombre'); process.exit(1); }
  specDir = path.dirname(path.resolve(specPath));
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const t = T = Object.assign({ cat: CAT[spec.theme] }, {}, THEMES[spec.theme || 'menta-coral'] || THEMES['menta-coral'], spec.colors || {}, { background: spec.background || 'motif' });
  const W = spec.width || 1080;
  const style = spec.style || 'pop'; HDECO = spec.headerDeco || (spec.theme === 'cardio-rojo' ? 'trazo' : 'marca'); const PT = pathoOf(spec); HMOTIFS = spec.motifs || PT?.[2] || MOTIFS[spec.theme] || ['gota']; HMARK = spec.headerMark || PT?.[1] || MARKS[spec.theme] || 'gota';
  const bl = spec.blocks.slice();
  const head = bl[0]?.type === 'header' ? render(bl.shift()) : '';
  const foot = bl[bl.length - 1]?.type === 'footer' ? render(bl.pop()) : '';
  // Bandas: una sección con "band" envuelve sus bloques hasta la siguiente sección
  let body = '', open = false;
  for (const b of bl) {
    if (b.type === 'section') {
      let band = b.band; const idx = bl.indexOf(b), next = bl.findIndex((x, j) => j > idx && x.type === 'section');
      const own = bl.slice(idx + 1, next < 0 ? bl.length : next).flatMap(x => x.type === 'row' ? x.cols : [x]);
      if (band === 'dark' && own.some(x => ['donuts', 'bars', 'chart', 'pictogram'].includes(x.type))) { console.log(`Aviso: la sección "${b.title}" tiene datos por color; banda oscura → tintada`); band = 'tint'; }
      if (open) body += '</div>'; body += `<div class="band ${band ? 'band-' + band : 'band-none'}" data-sec>`; open = true; }
    body += render(b) + '\n';
  }
  if (open) body += '</div>';
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(spec.title || 'Infografía')}</title><style>${css(t, W)}${TOKENS}${STYLES[style] || ''}</style></head>
<body class="st-${style}">${t.background === 'motif' ? `<div class="motif" style="background-image:${motifLayer(HMOTIFS, t)}"></div>` : ''}<div class="wrap">${head}${body}${foot}</div></body></html>`;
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
  // Control de calidad automático
  const qa = await page.evaluate(() => {
    const out = []; const W = document.body.clientWidth;
    for (const el of document.querySelectorAll('.wrap *')) {
      const cs = getComputedStyle(el); if (!el.childNodes.length || cs.display === 'none') continue;
      const hasText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (hasText && parseFloat(cs.fontSize) < 14 && !el.closest('.ftr,.ph')) out.push(`Texto chico (${cs.fontSize}): "${el.textContent.trim().slice(0, 40)}"`);
      if (hasText && el.scrollWidth > el.clientWidth + 2 && cs.overflow !== 'visible') out.push(`Desborde: "${el.textContent.trim().slice(0, 40)}"`);
      const r = el.getBoundingClientRect(); if (hasText && (r.right > W + 1 || r.left < -1)) out.push(`Fuera del borde: "${el.textContent.trim().slice(0, 40)}"`);
    }
    const rgb = (c) => { const v = (c.match(/[\d.]+/g) || []).map(Number); return c.startsWith('color(') ? v.slice(0, 3).map(x => x * 255).concat(v.slice(3)) : v; };
    const L = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
    const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || (c[3] ?? 1) > .6) return c.slice(0, 3); } return [255, 255, 255]; };
    for (const el of document.querySelectorAll('.wrap *')) {
      const cs = getComputedStyle(el); const isSvgText = el.tagName === 'text';
      const hasText = isSvgText || [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (!hasText || el.closest('.ph,.hdr,.svgb') || cs.display === 'none') continue;
      const fg = rgb(isSvgText ? cs.fill : cs.color); if (fg.length < 3 || (fg[3] ?? 1) < .5) continue;
      const bg = bgOf(isSvgText ? el.closest('div') : el); const a = L(fg.slice(0, 3)), b = L(bg);
      const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.6 && +cs.fontWeight >= 700);
      if (ratio < (big ? 3 : 4.5)) out.push(`Contraste ${ratio.toFixed(1)}:1 (mín. ${big ? 3 : 4.5}): "${el.textContent.trim().slice(0, 40)}"`);
    }
    return [...new Set(out)];
  });
  qa.push(...ritmo(spec.blocks));
  console.log(qa.length ? 'CONTROL DE CALIDAD:\n  ' + qa.join('\n  ') : 'CONTROL DE CALIDAD: sin desbordes ni textos bajo el mínimo');
  await browser.close();
  console.log(`OK: ${outBase}.png (${W}x${h}px @${spec.scale || 2}x), .pdf, .html`);
  if (pending.length) {
    console.log('\nIMÁGENES PENDIENTES (hay huecos marcados en la infografía):');
    pending.forEach(p => console.log(`  ${p.n}. ${p.need} [forma: ${p.shape}${p.size ? ', ' + p.size : ''}]${p.tip ? ' — ' + p.tip : ''}`));
  }
}
main().catch(e => { console.error(e); process.exit(1); });
