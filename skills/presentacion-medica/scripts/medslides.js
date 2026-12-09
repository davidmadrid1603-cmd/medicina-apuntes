// medslides.js — librería de láminas médicas (estilo claro, 16:9, 10" x 5.625")
// Uso: const { Deck } = require('<ruta>/medslides.js');
//      const d = new Deck({ title: 'Glomerulopatías', accent: 'TEAL' });
//      await d.titleSlide({...}); await d.compare({...}); ... await d.finish('salida.pptx');
// Ejecutar con: NODE_PATH=$(npm root -g) node mi_deck.js
// Busca dependencias en: node_modules normal, NODE_PATH global, o ~/.cache/medslides (instalado por setup.sh)
const path = require('path'), os = require('os'), { createRequire } = require('module');
const CACHE = path.join(os.homedir(), '.cache', 'medslides', 'node_modules');
function req(name) {
  try { return require(name); } catch (e) {
    try { return createRequire(path.join(CACHE, 'x.js'))(name); } catch (e2) { return null; }
  }
}
const pptxgen = req('pptxgenjs');
if (!pptxgen) throw new Error('Falta pptxgenjs: ejecuta scripts/setup.sh una vez.');
const React = req('react'), RDS = req('react-dom/server'), sharp = req('sharp'), FA = req('react-icons/fa');
if (!(React && RDS && sharp && FA)) console.warn('Aviso: sin íconos (falta react/react-icons/sharp). Ejecuta scripts/setup.sh.');

const C = {
  INK: '1F2430', MUTED: '5B6270', SOFT: '8A94A8', LINE: 'D9DDE5', PANEL: 'F3F5F8', WHITE: 'FFFFFF',
  RED: 'A4161A', AMB: 'B9770E', BLUE: '1D4E89', GREEN: '2D6A4F', TEAL: '0F766E', PURPLE: '5B3A8C', ROSE: 'B83263',
};
const HEAD = 'Cambria', BODY = 'Calibri';
const W = 10, M = 0.5, CW = W - 2 * M;           // ancho útil 9"
const TOP = 1.45, BOTTOM = 4.95;                  // zona de contenido

function hex(c) { return (C[c] || c || C.TEAL).replace('#', '').toUpperCase(); }
function tint(c, f = 0.88) {
  const h = hex(c); const n = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  return n.map(v => Math.round(v + (255 - v) * f).toString(16).padStart(2, '0')).join('').toUpperCase();
}
const T = (o) => Object.assign({ margin: 0, isTextBox: true, fontFace: BODY, color: C.INK }, o);

class Deck {
  constructor({ title = '', footer, accent = 'TEAL', author = '' } = {}) {
    this.pres = new pptxgen();
    this.pres.layout = 'LAYOUT_16x9';
    this.pres.theme = { headFontFace: HEAD, bodyFontFace: BODY };
    this.pres.title = title; this.pres.author = author;
    this.accent = hex(accent);
    this.footer = footer === undefined ? title : footer;
    this.count = 0;
  }
  col(c) { return c ? hex(c) : this.accent; }

  async icon(name, color, px = 256) {
    if (!name || !FA || !sharp || !FA[name]) return null;
    const svg = RDS.renderToStaticMarkup(React.createElement(FA[name], { color: '#' + hex(color), size: px }));
    const buf = await sharp(Buffer.from(svg)).resize(px, px).png().toBuffer();
    return 'image/png;base64,' + buf.toString('base64');
  }
  async iconCircle(s, name, x, y, d, color, fg = C.WHITE) {
    s.addShape(this.pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: hex(color) }, line: { type: 'none' } });
    const data = await this.icon(name, fg);
    if (data) s.addImage({ data, x: x + d * 0.25, y: y + d * 0.25, w: d * 0.5, h: d * 0.5 });
  }

  _slide({ notes, footer = true, bg = C.WHITE } = {}) {
    const s = this.pres.addSlide(); this.count++;
    s.background = { color: bg };
    if (footer) {
      if (this.footer) s.addText(this.footer, T({ x: M, y: 5.22, w: 6, h: 0.25, fontSize: 9, color: C.SOFT }));
      s.slideNumber = { x: 9.0, y: 5.22, w: 0.5, h: 0.25, fontSize: 9, color: C.SOFT, align: 'right', fontFace: BODY };
    }
    if (notes) s.addNotes(notes);
    return s;
  }
  _title(s, title, subtitle) {
    s.addText(title, T({ x: M, y: 0.32, w: CW, h: 0.62, fontFace: HEAD, fontSize: 28, bold: true, valign: 'middle' }));
    if (subtitle) s.addText(subtitle, T({ x: M, y: 0.94, w: CW, h: 0.35, fontSize: 14, italic: true, color: C.MUTED }));
  }
  _card(s, x, y, w, h, fill) {
    s.addShape(this.pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { type: 'none' },
      shadow: { type: 'outer', color: '000000', opacity: 0.12, blur: 6, offset: 2, angle: 90 } });
  }
  _bullets(items, size = 14) {
    return items.map((t, i) => ({ text: t, options: { bullet: { indent: 14 }, breakLine: i < items.length - 1, paraSpaceAfter: 6, fontSize: size } }));
  }
  _takeaway(s, text, y = 4.9) {
    if (text) s.addText(text, T({ x: M, y, w: CW, h: 0.3, fontSize: 12, italic: true, color: C.MUTED }));
  }

  // 1. Portada
  async titleSlide({ kicker = '', title, subtitle = '', author = '', date = '', icon = 'FaStethoscope', notes }) {
    const s = this._slide({ notes, footer: false });
    if (kicker) s.addText(kicker.toUpperCase(), T({ x: M, y: 1.2, w: 6, h: 0.35, fontSize: 13, bold: true, color: this.accent, charSpacing: 2 }));
    s.addText(title, T({ x: M, y: 1.6, w: 6.1, h: 1.55, fontFace: HEAD, fontSize: 38, bold: true, valign: 'top' }));
    if (subtitle) s.addText(subtitle, T({ x: M, y: 3.2, w: 6.1, h: 0.7, fontSize: 18, color: C.MUTED, valign: 'top' }));
    const meta = [author, date].filter(Boolean).join('  ·  ');
    if (meta) s.addText(meta, T({ x: M, y: 4.55, w: 6, h: 0.35, fontSize: 13, color: C.SOFT }));
    s.addShape(this.pres.shapes.OVAL, { x: 6.95, y: 1.25, w: 2.6, h: 2.6, fill: { color: tint(this.accent, 0.85) }, line: { type: 'none' } });
    await this.iconCircle(s, icon, 7.6, 1.9, 1.3, this.accent);
    return s;
  }

  // 2. Separador de sección
  async section({ num = '', title, subtitle = '', notes }) {
    const s = this._slide({ notes, bg: tint(this.accent, 0.9) });
    if (num) s.addText(String(num).padStart(2, '0'), T({ x: M, y: 1.35, w: 3, h: 1.1, fontFace: HEAD, fontSize: 66, bold: true, color: this.accent }));
    s.addText(title, T({ x: M, y: 2.5, w: CW, h: 0.9, fontFace: HEAD, fontSize: 36, bold: true, valign: 'top' }));
    if (subtitle) s.addText(subtitle, T({ x: M, y: 3.4, w: 7.5, h: 0.7, fontSize: 16, color: C.MUTED, valign: 'top' }));
    return s;
  }

  // 3. Caso clínico: viñeta + signos vitales / datos clave
  async caseSlide({ title = 'Caso clínico', subtitle, story, data = [], notes }) {
    const s = this._slide({ notes }); this._title(s, title, subtitle);
    this._card(s, M, TOP, 5.7, 3.35, C.PANEL);
    await this.iconCircle(s, 'FaUserInjured', M + 0.3, TOP + 0.25, 0.55, this.accent);
    const lines = Array.isArray(story) ? story : [story];
    s.addText(lines.map((t, i) => ({ text: t, options: { breakLine: i < lines.length - 1, paraSpaceAfter: 8 } })),
      T({ x: M + 0.3, y: TOP + 0.95, w: 5.1, h: 2.25, fontSize: 15, valign: 'top' }));
    const n = Math.min(data.length, 5), gap = 0.12, h = n ? (3.35 - gap * (n - 1)) / n : 0;
    data.slice(0, 5).forEach((d, i) => {
      const y = TOP + i * (h + gap), col = d.alert ? C.RED : C.INK;
      s.addShape(this.pres.shapes.ROUNDED_RECTANGLE, { x: 6.5, y, w: 3.0, h, rectRadius: 0.08, fill: { color: d.alert ? tint(C.RED, 0.9) : C.WHITE }, line: { color: d.alert ? tint(C.RED, 0.6) : C.LINE, width: 1 } });
      s.addText(d.value, T({ x: 6.7, y, w: 1.55, h, fontFace: HEAD, fontSize: 18, bold: true, color: col, valign: 'middle' }));
      s.addText(d.label, T({ x: 8.25, y, w: 1.15, h, fontSize: 11, color: C.MUTED, valign: 'middle' }));
    });
    return s;
  }

  // 4. Representación del problema (one-liner) con calificadores semánticos
  async oneLiner({ title = 'Representación del problema', text, qualifiers = [], notes }) {
    const s = this._slide({ notes }); this._title(s, title);
    this._card(s, M, TOP + 0.1, CW, 2.0, tint(this.accent, 0.9));
    s.addText('“' + text + '”', T({ x: M + 0.4, y: TOP + 0.25, w: CW - 0.8, h: 1.7, fontFace: HEAD, fontSize: 22, italic: true, valign: 'middle' }));
    let x = M; const y = TOP + 2.45;
    qualifiers.slice(0, 5).forEach(q => {
      const w = Math.min(0.25 + 0.085 * (q.label.length + q.value.length + 2), 3.0);
      s.addShape(this.pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.5, rectRadius: 0.25, fill: { color: C.WHITE }, line: { color: this.accent, width: 1.25 } });
      s.addText([{ text: q.label + ': ', options: { bold: true, color: this.accent } }, { text: q.value, options: { color: C.INK } }],
        T({ x, y, w, h: 0.5, fontSize: 12, align: 'center', valign: 'middle' }));
      x += w + 0.15;
    });
    return s;
  }

  // 5. Comparación 2-3 entidades (tarjetas)
  async compare({ title, subtitle, columns, takeaway, notes }) {
    const s = this._slide({ notes }); this._title(s, title, subtitle);
    const n = columns.length, gap = 0.3, w = (CW - gap * (n - 1)) / n, h = takeaway ? 3.3 : 3.45;
    for (let i = 0; i < n; i++) {
      const c = columns[i], x = M + i * (w + gap), col = this.col(c.color);
      this._card(s, x, TOP, w, h, tint(col, 0.9));
      let tx = x + 0.3;
      if (c.icon) { await this.iconCircle(s, c.icon, x + 0.3, TOP + 0.22, 0.6, col); tx = x + 1.05; }
      s.addText(c.name, T({ x: tx, y: TOP + 0.2, w: x + w - tx - 0.2, h: 0.38, fontFace: HEAD, fontSize: n === 2 ? 20 : 17, bold: true, color: col }));
      if (c.where) s.addText(c.where, T({ x: tx, y: TOP + 0.56, w: x + w - tx - 0.2, h: 0.3, fontSize: 12, color: C.MUTED }));
      let y = TOP + 1.0;
      if (c.stat) {
        s.addText(c.stat, T({ x: x + 0.3, y, w: w - 0.5, h: 0.55, fontFace: HEAD, fontSize: n === 2 ? 26 : 21, bold: true }));
        if (c.statLabel) s.addText(c.statLabel, T({ x: x + 0.3, y: y + 0.53, w: w - 0.5, h: 0.3, fontSize: 12, color: C.MUTED }));
        y += 0.95;
      }
      if (c.bullets) s.addText(this._bullets(c.bullets, 14), T({ x: x + 0.3, y, w: w - 0.5, h: TOP + h - y - 0.15, valign: 'top' }));
    }
    this._takeaway(s, takeaway);
    return s;
  }

  // 6. Cifras grandes (2-4)
  async stats({ title, subtitle, items, takeaway, notes }) {
    const s = this._slide({ notes }); this._title(s, title, subtitle);
    const n = items.length, gap = 0.3, w = (CW - gap * (n - 1)) / n;
    items.forEach((it, i) => {
      const x = M + i * (w + gap), col = this.col(it.color);
      this._card(s, x, TOP + 0.2, w, 2.9, C.PANEL);
      // tamaño adaptativo: la cifra debe caber en UNA línea
      const fit = Math.floor(((w - 0.5) * 72) / (0.55 * it.value.length));
      s.addText(it.value, T({ x: x + 0.25, y: TOP + 0.45, w: w - 0.5, h: 1.0, fontFace: HEAD, fontSize: Math.max(20, Math.min(n <= 3 ? 40 : 32, fit)), bold: true, color: col, valign: 'middle' }));
      s.addText(it.label, T({ x: x + 0.25, y: TOP + 1.5, w: w - 0.5, h: 0.6, fontSize: 15, bold: true, valign: 'top' }));
      if (it.detail) s.addText(it.detail, T({ x: x + 0.25, y: TOP + 2.1, w: w - 0.5, h: 0.9, fontSize: 12, color: C.MUTED, valign: 'top' }));
    });
    this._takeaway(s, takeaway);
    return s;
  }

  // 7. Flujo / pasos secuenciales (3-5)
  async flow({ title, subtitle, steps, takeaway, notes }) {
    const s = this._slide({ notes }); this._title(s, title, subtitle);
    const n = steps.length, gap = 0.35, w = (CW - gap * (n - 1)) / n, y = TOP + 0.25, h = 2.85;
    steps.forEach((st, i) => {
      const x = M + i * (w + gap), col = this.col(st.color);
      this._card(s, x, y, w, h, tint(col, 0.9));
      s.addShape(this.pres.shapes.OVAL, { x: x + 0.25, y: y + 0.25, w: 0.5, h: 0.5, fill: { color: col }, line: { type: 'none' } });
      s.addText(String(i + 1), T({ x: x + 0.25, y: y + 0.25, w: 0.5, h: 0.5, fontSize: 16, bold: true, color: C.WHITE, align: 'center', valign: 'middle' }));
      s.addText(st.title, T({ x: x + 0.25, y: y + 0.9, w: w - 0.45, h: 0.6, fontSize: 15, bold: true, color: col, valign: 'top' }));
      if (st.text) s.addText(st.text, T({ x: x + 0.25, y: y + 1.5, w: w - 0.45, h: h - 1.65, fontSize: 12.5, valign: 'top' }));
      if (i < n - 1) s.addShape(this.pres.shapes.LINE, { x: x + w + 0.05, y: y + h / 2, w: gap - 0.1, h: 0, line: { color: C.SOFT, width: 2, endArrowType: 'triangle' } });
    });
    this._takeaway(s, takeaway);
    return s;
  }

  // 8. Decisión diagnóstica (pregunta -> sí / no) + "¿Qué NO se esperaría?"
  async decision({ title, subtitle, question, yes, no, unexpected, notes }) {
    const s = this._slide({ notes }); this._title(s, title, subtitle);
    const qw = 5.2, qx = (W - qw) / 2;
    s.addShape(this.pres.shapes.ROUNDED_RECTANGLE, { x: qx, y: TOP, w: qw, h: 0.75, rectRadius: 0.1, fill: { color: this.accent }, line: { type: 'none' } });
    s.addText(question, T({ x: qx + 0.2, y: TOP, w: qw - 0.4, h: 0.75, fontSize: 15, bold: true, color: C.WHITE, align: 'center', valign: 'middle' }));
    const bw = 4.2, by = TOP + 1.25, bh = unexpected ? 1.55 : 2.2;
    [[yes, M, C.GREEN, 'SÍ'], [no, W - M - bw, C.RED, 'NO']].forEach(([b, x, col, lab]) => {
      if (!b) return; col = this.col(b.color || col);
      s.addShape(this.pres.shapes.LINE, { x: x + bw / 2, y: TOP + 0.75, w: 0, h: 0.5, line: { color: col, width: 2, endArrowType: 'triangle' } });
      this._card(s, x, by, bw, bh, tint(col, 0.9));
      s.addText([{ text: (b.label || lab) + '  ', options: { bold: true, color: col } }, { text: b.title || '', options: { bold: true } }],
        T({ x: x + 0.25, y: by + 0.15, w: bw - 0.5, h: 0.4, fontSize: 15 }));
      if (b.text) s.addText(b.text, T({ x: x + 0.25, y: by + 0.55, w: bw - 0.5, h: bh - 0.65, fontSize: 13, valign: 'top' }));
    });
    s.addShape(this.pres.shapes.LINE, { x: M + bw / 2, y: TOP + 0.75, w: W - 2 * M - bw, h: 0, line: { color: C.SOFT, width: 1.5 } });
    if (unexpected) {
      const y = by + bh + 0.2;
      s.addShape(this.pres.shapes.ROUNDED_RECTANGLE, { x: M, y, w: CW, h: 0.6, rectRadius: 0.08, fill: { color: tint(C.AMB, 0.88) }, line: { type: 'none' } });
      s.addText([{ text: '¿Qué NO se esperaría?  ', options: { bold: true, color: C.AMB } }, { text: unexpected }],
        T({ x: M + 0.25, y, w: CW - 0.5, h: 0.6, fontSize: 13, valign: 'middle' }));
    }
    return s;
  }

  // 9. Lista con íconos (2-4 ítems; 4 => grilla 2x2)
  async iconList({ title, subtitle, items, takeaway, notes }) {
    const s = this._slide({ notes }); this._title(s, title, subtitle);
    const grid = items.length === 4, cols = grid ? 2 : 1, rows = grid ? 2 : items.length;
    const gap = 0.25, w = (CW - gap * (cols - 1)) / cols, h = (3.4 - gap * (rows - 1)) / rows;
    for (let i = 0; i < items.length; i++) {
      const it = items[i], x = M + (i % cols) * (w + gap), y = TOP + Math.floor(i / cols) * (h + gap), col = this.col(it.color);
      this._card(s, x, y, w, h, C.PANEL);
      const d = Math.min(0.6, h - 0.3);
      await this.iconCircle(s, it.icon || 'FaCircle', x + 0.25, y + (h - d) / 2, d, col);
      const tx = x + 0.4 + d;
      s.addText(it.title, T({ x: tx, y: y + 0.12, w: x + w - tx - 0.2, h: 0.35, fontSize: 16, bold: true, color: col }));
      if (it.text) s.addText(it.text, T({ x: tx, y: y + 0.47, w: x + w - tx - 0.2, h: h - 0.55, fontSize: 13, valign: 'top' }));
    }
    this._takeaway(s, takeaway);
    return s;
  }

  // 10. Tabla (valores normales vs hallazgo, criterios, etc.) — máx ~6 filas
  async table({ title, subtitle, head, rows, colW, legend, notes }) {
    const s = this._slide({ notes }); this._title(s, title, subtitle);
    const cw = colW || head.map(() => CW / head.length);
    const hdr = head.map(h => ({ text: h, options: { bold: true, color: C.WHITE, fill: { color: this.accent }, fontSize: 14 } }));
    const body = rows.map((r, i) => r.map((c, j) => {
      const o = typeof c === 'object' ? c : { text: String(c) };
      return { text: o.text, options: Object.assign({ fontSize: 14, color: o.alert ? C.RED : C.INK, bold: !!o.bold || j === 0 || !!o.alert, fill: { color: i % 2 ? C.PANEL : C.WHITE } }, o.options || {}) };
    }));
    s.addTable([hdr, ...body], { x: M, y: TOP, w: CW, colW: cw, rowH: Math.min(0.55, 3.2 / (rows.length + 1)), fontFace: BODY, border: { type: 'solid', pt: 0.75, color: C.LINE }, margin: [4, 6, 4, 6], valign: 'middle' });
    if (legend) s.addText(legend, T({ x: M, y: 4.85, w: CW, h: 0.3, fontSize: 10, color: C.MUTED }));
    return s;
  }

  // 11. Alerta de urgencia
  async alert({ title = 'Alerta', text, action, notes }) {
    const s = this._slide({ notes });
    this._card(s, M, 0.9, CW, 3.7, tint(C.RED, 0.9));
    await this.iconCircle(s, 'FaExclamationTriangle', M + 0.45, 1.3, 0.9, C.RED);
    s.addText(title, T({ x: M + 1.6, y: 1.3, w: CW - 2.0, h: 0.9, fontFace: HEAD, fontSize: 28, bold: true, color: C.RED, valign: 'middle' }));
    s.addText(text, T({ x: M + 1.6, y: 2.3, w: CW - 2.0, h: 1.3, fontSize: 18, valign: 'top' }));
    if (action) s.addText([{ text: 'Conducta: ', options: { bold: true, color: C.RED } }, { text: action }], T({ x: M + 1.6, y: 3.65, w: CW - 2.0, h: 0.7, fontSize: 15, valign: 'top' }));
    return s;
  }

  // 12. Imagen (radiografía, TC, esquema) + puntos clave
  async image({ title, subtitle, path, data, caption, bullets = [], notes }) {
    const s = this._slide({ notes }); this._title(s, title, subtitle);
    const img = { x: M, y: TOP, w: 5.0, h: 3.3, sizing: { type: 'contain', w: 5.0, h: 3.3 } };
    if (path) s.addImage(Object.assign({ path }, img)); else if (data) s.addImage(Object.assign({ data }, img));
    else { s.addShape(this.pres.shapes.RECTANGLE, Object.assign({ fill: { color: C.PANEL }, line: { color: C.LINE } }, img)); }
    if (caption) s.addText(caption, T({ x: M, y: TOP + 3.35, w: 5.0, h: 0.3, fontSize: 10, italic: true, color: C.MUTED }));
    s.addText(this._bullets(bullets, 15), T({ x: 5.85, y: TOP + 0.1, w: 3.65, h: 3.2, valign: 'top' }));
    return s;
  }

  // 13. Mensajes para llevar / perlas
  async takeaways({ title = 'Para llevar', items, notes }) {
    const s = this._slide({ notes }); this._title(s, title);
    const n = items.length, gap = 0.15, h = Math.min(0.85, (3.4 - gap * (n - 1)) / n);
    items.forEach((t, i) => {
      const y = TOP + i * (h + gap);
      s.addShape(this.pres.shapes.OVAL, { x: M, y: y + (h - 0.5) / 2, w: 0.5, h: 0.5, fill: { color: this.accent }, line: { type: 'none' } });
      s.addText(String(i + 1), T({ x: M, y: y + (h - 0.5) / 2, w: 0.5, h: 0.5, fontSize: 15, bold: true, color: C.WHITE, align: 'center', valign: 'middle' }));
      s.addText(t, T({ x: M + 0.75, y, w: CW - 0.75, h, fontSize: 16, valign: 'middle' }));
    });
    return s;
  }

  // 14. Fuentes
  async sources({ title = 'Fuentes', items, notes }) {
    const s = this._slide({ notes }); this._title(s, title);
    s.addText(items.map((t, i) => ({ text: t, options: { breakLine: i < items.length - 1, paraSpaceAfter: 8 } })),
      T({ x: M, y: TOP, w: CW, h: 3.4, fontSize: 12, color: C.MUTED, valign: 'top' }));
    return s;
  }

  async finish(fileName) { await this.pres.writeFile({ fileName }); return fileName; }
}

module.exports = { Deck, C, tint };
