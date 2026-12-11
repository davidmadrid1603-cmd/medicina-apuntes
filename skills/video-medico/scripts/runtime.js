// runtime.js — motor de animación por fotograma de video-medico (corre dentro de Chromium)
// Todo es determinista: window.seek(t) dibuja el estado exacto del fotograma en el segundo t de la escena.
// No hay requestAnimationFrame ni CSS transitions: el render pide t = 0, 1/fps, 2/fps... y captura.
(function () {
  'use strict';
  const SC = window.SCENE;               // { dur, offset, total, cues, stages... }
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const P = (t, t0, d) => (t0 == null ? 1 : clamp((t - t0) / (d || 1e-6)));
  const E = {
    lin: x => x,
    out: x => 1 - Math.pow(1 - x, 3),
    inout: x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    back: x => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  };
  // pseudo-aleatorio estable (misma semilla = mismo dibujo en todos los fotogramas)
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const NS = 'http://www.w3.org/2000/svg';
  const S = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const D = (pts) => 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L');
  const hexLerp = (a, b, k) => '#' + [0, 2, 4].map(i => Math.round(lerp(parseInt(a.slice(i + 1, i + 3), 16), parseInt(b.slice(i + 1, i + 3), 16), k)).toString(16).padStart(2, '0')).join('');

  // ---------------------------------------------------------------- animaciones de entrada / foco / salida
  const anims = [...document.querySelectorAll('[data-in]')].map(el => {
    const a = { el, type: el.dataset.in, t: el.dataset.t === undefined ? null : +el.dataset.t, d: +(el.dataset.d || .8),
      out: el.dataset.out === undefined ? null : +el.dataset.out, e: el.dataset.e || 'out', group: el.dataset.group || null,
      focus: el.dataset.focus ? JSON.parse(el.dataset.focus) : null, float: el.dataset.float ? el.dataset.float.split(',').map(Number) : null,
      count: el.dataset.count !== undefined ? +el.dataset.count : null, countdown: el.dataset.countdown !== undefined ? +el.dataset.countdown : null, dec: +(el.dataset.dec || 0), svg: el instanceof SVGElement };
    if (a.type === 'draw') { el.setAttribute('pathLength', '1'); el.style.strokeDasharray = '1 1'; }
    if (a.type === 'type') a.full = el.textContent;
    return a;
  });
  function hlOf(a, t) { let h = 0; for (const [f0, f1] of a.focus || []) h = Math.max(h, Math.min(P(t, f0, .4), 1 - P(t, f1, .4))); return h; }
  function runAnims(t) {
    const groups = {};
    for (const a of anims) { a.hl = hlOf(a, t); if (a.group) groups[a.group] = Math.max(groups[a.group] || 0, a.hl); }
    for (const a of anims) {
      const k = P(t, a.t, a.d), e = (E[a.e] || E.out)(k);
      let o = 1, tx = 0, ty = 0, s = 1, rx = 0, ry = 0;
      switch (a.type) {
        case 'fade': o = e; break;
        case 'up': o = clamp(k * 1.8); ty = (1 - e) * 70; break;
        case 'down': o = clamp(k * 1.8); ty = -(1 - e) * 70; break;
        case 'left': o = clamp(k * 1.8); tx = -(1 - e) * 110; break;
        case 'right': o = clamp(k * 1.8); tx = (1 - e) * 110; break;
        case 'pop': o = clamp(k * 2.5); s = lerp(.4, 1, E.back(k)); break;
        case 'tilt': o = clamp(k * 1.8); rx = (1 - e) * 55; ty = (1 - e) * 60; break;
        case 'swing': o = clamp(k * 1.8); ry = (1 - e) * -50; tx = (1 - e) * -60; break;
        case 'zoom': o = e; s = lerp(1.25, 1, e); break;
        case 'wipe': a.el.style.clipPath = `inset(-20px ${((1 - e) * 100).toFixed(2)}% -20px -20px)`; break;
        case 'draw': a.el.style.strokeDashoffset = (1 - e).toFixed(4); o = k > 0 ? 1 : 0; break;
        case 'type': { const n = Math.round(a.full.length * clamp(k)); a.el.textContent = a.full.slice(0, n); o = k > 0 ? 1 : 0; break; }
        case 'none': break;
      }
      if (a.count !== null) { const v = a.count * E.out(clamp(k * 1.1)); a.el.textContent = v.toLocaleString('es', { minimumFractionDigits: a.dec, maximumFractionDigits: a.dec }); }
      if (a.countdown !== null) a.el.textContent = String(Math.max(0, Math.ceil(a.countdown * (1 - clamp(k)) - 1e-6)));
      if (a.out !== null) { const ko = E.inout(P(t, a.out, .5)); o *= 1 - ko; ty -= ko * 25; }
      const hl = a.hl, gdim = a.group ? groups[a.group] * (1 - hl) : 0;
      if (a.float) { const [amp, per, ph] = a.float; ty += amp * Math.sin(2 * Math.PI * t / per + (ph || 0)); }
      s *= 1 + .06 * hl;
      a.el.style.opacity = (o * (1 - .45 * gdim)).toFixed(3);
      a.el.style.setProperty('--hl', hl.toFixed(3));
      if (a.type !== 'draw' || tx || ty || s !== 1)
        a.el.style.transform = (a.svg ? '' : 'perspective(1400px) ') + `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)` +
          (a.svg ? '' : ` rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`) + ` scale(${s.toFixed(4)})`;
    }
  }

  // ---------------------------------------------------------------- cámara 2.5D (zoom y paneo con keyframes)
  // data-cam = [[t, x, y, zoom, dur], ...] en coordenadas del mundo (px dentro de la capa de 1920x1080)
  const cams = [...document.querySelectorAll('[data-cam]')].map(el => ({ el, kf: JSON.parse(el.dataset.cam), w: +(el.dataset.w || 1920), h: +(el.dataset.h || 1080),
    labs: [...el.querySelectorAll('.wl')], lines: [...el.querySelectorAll('.wll')], marks: [...el.querySelectorAll('.wm')], layers: [...el.querySelectorAll('[data-depth]')] }));
  function camAt(kf, t) {
    let st = kf[0].slice(1, 4);
    for (let i = 1; i < kf.length; i++) {
      const [ti, x, y, z, d] = kf[i]; const k = E.inout(P(t, ti, d || 2.2));
      if (k <= 0) break;
      st = [lerp(st[0], x, k), lerp(st[1], y, k), lerp(st[2], z, k)];
    }
    return st;
  }
  function runCams(t) {
    for (const c of cams) {
      let [x, y, z] = camAt(c.kf, t);
      z *= 1 + .012 * Math.sin(t / 3.1);                   // respiración: la imagen nunca está muerta
      x += 6 * Math.sin(t / 4.3); y += 4 * Math.cos(t / 5.1);
      c.el.style.transform = `translate(${(c.w / 2 - x * z).toFixed(1)}px,${(c.h / 2 - y * z).toFixed(1)}px) scale(${z.toFixed(4)})`;
      c.el.style.setProperty('--iz', (1 / z).toFixed(4));
      // etiquetas, líneas guía y anillos: siguen al punto del mundo pero conservan su tamaño en pantalla
      const iz = 1 / z;
      for (const l of c.labs) { l.style.left = (+l.dataset.tx + +l.dataset.dx * iz).toFixed(1) + 'px'; l.style.top = (+l.dataset.ty + +l.dataset.dy * iz).toFixed(1) + 'px'; l.style.transform = `translate(-50%,-50%) scale(${iz.toFixed(4)})`; }
      for (const ln of c.lines) { ln.setAttribute('x2', (+ln.dataset.tx + +ln.dataset.dx * iz * .82).toFixed(1)); ln.setAttribute('y2', (+ln.dataset.ty + +ln.dataset.dy * iz * .82).toFixed(1)); ln.style.strokeWidth = (3.5 * iz).toFixed(3); }
      for (const m of c.marks) { m.style.strokeWidth = (7 * iz).toFixed(3); m.setAttribute('r', (+m.dataset.r * (1 + .06 * Math.sin(t * 4))).toFixed(1)); }
      // capas de parallax dentro de la cámara
      for (const l of c.layers) {
        const dp = +l.dataset.depth; l.style.transform = `translate(${((x - c.w / 2) * dp).toFixed(1)}px,${((y - c.h / 2) * dp).toFixed(1)}px)`;
      }
    }
  }

  // ---------------------------------------------------------------- movimiento por keyframes (cursor de línea de tiempo, flechas)
  const movers = [...document.querySelectorAll('[data-move]')].map(el => ({ el, kf: JSON.parse(el.dataset.move) }));
  function runMovers(t) {
    for (const m of movers) {
      let st = m.kf[0].slice(1, 3);
      for (let i = 1; i < m.kf.length; i++) { const k = E.inout(P(t, m.kf[i][0], m.kf[i][3] || 1.2)); if (k <= 0) break; st = [lerp(st[0], m.kf[i][1], k), lerp(st[1], m.kf[i][2], k)]; }
      m.el.style.left = st[0] + 'px'; m.el.style.top = st[1] + 'px';
    }
  }

  // ---------------------------------------------------------------- gusanos (larvas y adultos)
  function guide(d, parent) { const p = S('path', { d, fill: 'none', stroke: 'none' }, parent); p._L = p.getTotalLength(); return p; }
  function along(g, dist) { const L = g._L, d = clamp(dist, 0, L); const p = g.getPointAtLength(d), q = g.getPointAtLength(clamp(d + 1, 0, L)), r = g.getPointAtLength(clamp(d - 1, 0, L));
    let dx = q.x - r.x, dy = q.y - r.y; const n = Math.hypot(dx, dy) || 1; return [p.x, p.y, dx / n, dy / n]; }
  // cuerpo ondulante que sigue una guía: la cabeza va a headDist, el cuerpo queda detrás
  function wavePts(g, headDist, len, amp, waves, phase, n = 34) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1), [x, y, tx, ty] = along(g, headDist - s * len);
      const env = Math.sin(Math.PI * Math.min(1, .15 + s * .95));
      const off = amp * env * Math.sin(2 * Math.PI * waves * s - phase);
      pts.push([x - ty * off, y + tx * off]);
    }
    return pts;
  }
  function spiralPts(cx, cy, r, turns, rot, n = 34) {
    const pts = []; for (let i = 0; i < n; i++) { const s = i / (n - 1), rr = r * (1 - .86 * s), a = rot + turns * 2 * Math.PI * s; pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a) * .82]); } return pts;
  }
  const blend = (A, B, k) => A.map((p, i) => [lerp(p[0], B[i][0], k), lerp(p[1], B[i][1], k)]);
  class Worm {
    constructor(parent, o = {}) {
      this.g = S('g', {}, parent);
      this.sh = S('path', { fill: 'none', stroke: 'rgba(40,10,10,.18)', 'stroke-width': (o.w || 10) + 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, this.g);
      this.ol = S('path', { fill: 'none', stroke: o.line || '#5A2A22', 'stroke-width': (o.w || 10) + 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, this.g);
      this.bd = S('path', { fill: 'none', stroke: o.color || '#F6E7CC', 'stroke-width': o.w || 10, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, this.g);
      this.hi = S('path', { fill: 'none', stroke: 'rgba(255,255,255,.55)', 'stroke-width': Math.max(1.5, (o.w || 10) * .25), 'stroke-linecap': 'round' }, this.g);
      this.w = o.w || 10;
    }
    set(pts, op = 1, w) {
      const d = D(pts); this.ol.setAttribute('d', d); this.bd.setAttribute('d', d); this.sh.setAttribute('d', D(pts.map(p => [p[0] + 6, p[1] + 9])));
      this.hi.setAttribute('d', pts.length < 8 ? 'M0,0' : D(pts.slice(2, -4).map(p => [p[0] - this.w * .18, p[1] - this.w * .22])));
      this.g.style.opacity = op;
      if (w) { this.bd.setAttribute('stroke-width', w); this.ol.setAttribute('stroke-width', w + 4); this.sh.setAttribute('stroke-width', w + 8); this.hi.setAttribute('stroke-width', Math.max(1.5, w * .25)); this.w = w; }
    }
  }

  // ---------------------------------------------------------------- células reutilizables
  function defsCommon(svg) {
    const defs = S('defs', {}, svg);
    const rg = (id, stops, attrs = {}) => { const g = S('radialGradient', Object.assign({ id }, attrs), defs); stops.forEach(([o, c, op]) => S('stop', { offset: o, 'stop-color': c, 'stop-opacity': op ?? 1 }, g)); };
    const lg = (id, stops, attrs = {}) => { const g = S('linearGradient', Object.assign({ id, x1: 0, y1: 0, x2: 0, y2: 1 }, attrs), defs); stops.forEach(([o, c, op]) => S('stop', { offset: o, 'stop-color': c, 'stop-opacity': op ?? 1 }, g)); };
    rg('rbc', [[0, '#9E1B2A'], [.45, '#C8323F'], [.8, '#E04D56'], [1, '#B3202C']]);
    rg('eo', [[0, '#FFE0C4'], [1, '#F2A97A']]);
    rg('soft', [[0, '#fff', .9], [1, '#fff', 0]]);
    rg('nurse', [[0, '#FBEBCB'], [.7, '#F1D29C'], [1, '#E2B26C']]);
    rg('calc', [[0, '#F4F1EA'], [1, '#C9C2B3']]);
    lg('fiber', [[0, '#F2B9BF'], [.35, '#DE8E99'], [1, '#A9505F']]);
    lg('fiberB', [[0, '#E7B2B8'], [1, '#B66C78']]);
    lg('villus', [[0, '#F6C3C3'], [1, '#D98691']], { x1: 0, x2: 1, y1: 0, y2: 0 });
    lg('lumenI', [[0, '#F7EEDF'], [1, '#EFD9BC']]);
    lg('acid', [[0, '#F1F2CF'], [1, '#C9D58F']]);
    lg('skin', [[0, '#F6DCCD'], [1, '#E8BCA5']], { x1: 0, x2: 1, y1: 0, y2: 0 });
    lg('tis', [[0, '#F8DDDE'], [1, '#EFC3C8']]);
    const pat = S('pattern', { id: 'stri', width: 16, height: 10, patternUnits: 'userSpaceOnUse' }, defs);
    S('rect', { width: 16, height: 10, fill: 'rgba(255,255,255,0)' }, pat); S('rect', { width: 6, height: 10, fill: 'rgba(120,30,50,.22)' }, pat);
    const bl = S('filter', { id: 'blur6', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs); S('feGaussianBlur', { stdDeviation: 6 }, bl);
    const bl2 = S('filter', { id: 'blur2' }, defs); S('feGaussianBlur', { stdDeviation: 2 }, bl2);
    return defs;
  }
  function rbc(parent, r = 24) { const g = S('g', {}, parent); S('ellipse', { rx: r, ry: r, fill: 'url(#rbc)' }, g); S('ellipse', { rx: r * .45, ry: r * .45, fill: '#A51E2C', opacity: .55 }, g); S('ellipse', { cx: -r * .3, cy: -r * .35, rx: r * .35, ry: r * .18, fill: '#fff', opacity: .25 }, g); return g; }
  function eosinophil(parent, r = 30, seed = 3) {
    const g = S('g', {}, parent), R = rng(seed);
    S('circle', { r: r + 3, fill: 'rgba(60,20,20,.15)', cx: 4, cy: 6 }, g);
    S('circle', { r, fill: 'url(#eo)', stroke: '#D9895B', 'stroke-width': 2 }, g);
    for (let i = 0; i < 22; i++) { const a = R() * 6.28, rr = R() * r * .85; S('circle', { cx: rr * Math.cos(a), cy: rr * Math.sin(a), r: 2.6, fill: '#E8642A' }, g); }
    S('ellipse', { cx: -r * .3, cy: 0, rx: r * .3, ry: r * .38, fill: '#5B2A86' }, g); S('ellipse', { cx: r * .32, cy: r * .05, rx: r * .28, ry: r * .36, fill: '#5B2A86' }, g);
    S('path', { d: `M${-r * .05},0 L${r * .1},0`, stroke: '#5B2A86', 'stroke-width': 4 }, g);
    return g;
  }
  function mastCell(parent, r = 30, seed = 5) {
    const g = S('g', {}, parent), R = rng(seed);
    S('circle', { r, fill: '#D9C7EC', stroke: '#7D5BA6', 'stroke-width': 2 }, g);
    for (let i = 0; i < 40; i++) { const a = R() * 6.28, rr = R() * r * .9; S('circle', { cx: rr * Math.cos(a), cy: rr * Math.sin(a), r: 2.4, fill: '#4B2C7A' }, g); }
    return g;
  }

  // ---------------------------------------------------------------- BIBLIOTECA DE ESCENARIOS 2.5D
  // Cada escenario recibe (svg, opts) y devuelve update(t). opts.stages = tiempos (s) de cada etapa.
  const ILL = {};
  const stg = (o, k) => (o.stages && o.stages[k] != null ? o.stages[k] : 1e9);

  // Capilar con flujo sanguíneo: larvas migrando, eosinófilos, vasculitis y fuga capilar (edema)
  // etapas: 0 larvas en la sangre · 1 eosinófilos/vasculitis · 2 fuga capilar (edema) · 3 una larva sale hacia el músculo
  ILL.capilar = (svg, o) => {
    defsCommon(svg); const R = rng(11);
    S('rect', { width: 1920, height: 1080, fill: 'url(#tis)' }, svg);
    const tis = S('g', {}, svg);
    for (let i = 0; i < 46; i++) S('ellipse', { cx: R() * 1920, cy: R() * 1080, rx: 40 + R() * 70, ry: 26 + R() * 40, fill: R() > .5 ? '#F3CDD1' : '#F7DADC', opacity: .8 }, tis);
    const edema = S('rect', { width: 1920, height: 1080, fill: '#9FCBEA', opacity: 0 }, svg);
    const cy = x => 560 + 50 * Math.sin(x / 520 + .6);
    let d = ''; for (let x = -120; x <= 2040; x += 30) d += (d ? ' L' : 'M') + x + ',' + cy(x).toFixed(1);
    const glow = S('path', { d, fill: 'none', stroke: '#E53935', 'stroke-width': 420, opacity: 0, filter: 'url(#blur6)' }, svg);
    S('path', { d: d.replace(/,([\d.]+)/g, (m, y) => ',' + (+y + 40)), fill: 'none', stroke: 'rgba(80,10,20,.12)', 'stroke-width': 320 }, svg);
    const wall = S('path', { d, fill: 'none', stroke: '#C65A64', 'stroke-width': 310 }, svg);
    S('path', { d, fill: 'none', stroke: '#F8D8D2', 'stroke-width': 262 }, svg);
    S('path', { d: d.replace(/,([\d.]+)/g, (m, y) => ',' + (+y - 70)), fill: 'none', stroke: '#fff', 'stroke-width': 46, opacity: .22 }, svg);
    for (let x = 30; x < 1920; x += 150) for (const sgn of [-1, 1]) { const y = cy(x) + sgn * 133; S('ellipse', { cx: x, cy: y, rx: 30, ry: 8, fill: '#8E3B4A', opacity: .75, transform: `rotate(${(Math.cos(x / 520 + .6) * 50 / 520 * 57).toFixed(1)} ${x} ${y})` }, svg); }
    const drops = []; const dg = S('g', {}, svg);
    for (let i = 0; i < 46; i++) { const c = S('circle', { r: 5 + R() * 7, fill: '#7FB8E6', stroke: '#fff', 'stroke-width': 1.5, opacity: 0 }, dg); drops.push({ c, x: R() * 1920, sgn: R() > .5 ? 1 : -1, ph: R() * 3, sp: 60 + R() * 70 }); }
    const flow = S('g', {}, svg), cells = [];
    for (let i = 0; i < 34; i++) { const sc = .78 + R() * .38; cells.push({ g: rbc(flow, 24 * sc), lane: (R() * 2 - 1) * 92, sp: 170 + R() * 120, ph: R() * 2200, spin: .6 + R(), sc }); }
    cells.sort((a, b) => a.sc - b.sc).forEach(c => flow.appendChild(c.g));
    const eos = []; for (let i = 0; i < 7; i++) { const wx = 180 + i * 250 + R() * 60, sgn = i % 2 ? 1 : -1; eos.push({ g: eosinophil(svg, 30, 7 + i), wx, sgn, x0: wx - 500 - R() * 300, dl: i * .45 }); }
    const gd = S('g', {}, svg); const worms = [];
    for (let i = 0; i < 3; i++) { const lane = [-40, 35, -5][i]; const g = guide(d.replace(/,([\d.]+)/g, (m, y) => ',' + (+y + lane)), gd); worms.push({ g, w: new Worm(svg, { w: 9 }), x0: 200 + i * 640, sp: 120 + i * 18 }); }
    const ex = guide('M820,' + cy(820) + ' C980,' + (cy(980) + 40) + ' 1080,780 1180,1140', gd); const exw = new Worm(svg, { w: 9 });
    return (t) => {
      for (const c of cells) { const x = ((c.ph + c.sp * t) % 2300) - 180, a = c.spin * t + c.ph; c.g.setAttribute('transform', `translate(${x.toFixed(1)},${(cy(x) + c.lane).toFixed(1)}) rotate(${(a * 20 % 360).toFixed(1)}) scale(${(.35 + .65 * Math.abs(Math.cos(a))).toFixed(3)},1)`); }
      const k0 = P(t, stg(o, 0), 1.2);
      for (const w of worms) { const L = w.g._L, hd = (w.x0 + w.sp * t) % (L + 300); w.w.set(wavePts(w.g, hd, 120, 11, 1.6, t * 9 + w.x0), k0); }
      const k1 = P(t, stg(o, 1), 2.5);
      glow.setAttribute('opacity', (k1 * (.28 + .1 * Math.sin(t * 3))).toFixed(3));
      wall.setAttribute('stroke', hexLerp('#C65A64', '#D7353D', k1));
      for (const e of eos) { const k = E.inout(P(t, stg(o, 1) + e.dl, 3)); const x = lerp(e.x0, e.wx, k), y = cy(x) + e.sgn * lerp(20, 108, k);
        e.g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(t * 15 + e.wx) % 360})`); e.g.style.opacity = P(t, stg(o, 1) + e.dl, .6); }
      const k2 = P(t, stg(o, 2), 2);
      edema.setAttribute('opacity', (k2 * .16).toFixed(3));
      for (const p of drops) { const ph = ((t * .5 + p.ph) % 3) / 3; const y = cy(p.x) + p.sgn * (150 + ph * 230);
        p.c.setAttribute('cx', (p.x + Math.sin(ph * 6 + p.ph) * 10).toFixed(1)); p.c.setAttribute('cy', y.toFixed(1)); p.c.setAttribute('opacity', (k2 * Math.sin(Math.PI * ph) * .85).toFixed(3)); }
      const k3 = P(t, stg(o, 3), 5); exw.set(wavePts(ex, E.inout(k3) * (ex._L + 140), 120, 10, 1.6, t * 9), k3 > 0 && k3 < 1 ? 1 : 0);
    };
  };

  // Fibra muscular estriada: llegada de la larva, invasión, enrollamiento y célula nodriza
  // etapas: 0 la larva sale del capilar · 1 penetra la fibra · 2 se enrolla · 3 célula nodriza (cápsula, capilares, núcleos) · 4 calcificación
  ILL.fibra = (svg, o) => {
    defsCommon(svg); const R = rng(21);
    S('rect', { width: 1920, height: 1080, fill: '#F5DCDD' }, svg);
    const fiber = (y, h, back) => { const g = S('g', { opacity: back ? .55 : 1, filter: back ? 'url(#blur2)' : null }, svg);
      S('rect', { x: -60, y: y + 14, width: 2040, height: h, rx: h / 2, fill: 'rgba(90,20,30,.15)' }, g);
      S('rect', { x: -60, y, width: 2040, height: h, rx: h / 2, fill: back ? 'url(#fiberB)' : 'url(#fiber)' }, g);
      S('rect', { x: -60, y, width: 2040, height: h, rx: h / 2, fill: 'url(#stri)' }, g);
      S('rect', { x: 0, y: y + h * .12, width: 1920, height: h * .1, fill: '#fff', opacity: .18, rx: 8 }, g);
      for (let x = 80; x < 1920; x += 230 + R() * 120) { S('ellipse', { cx: x, cy: y + 12, rx: 26, ry: 7, fill: '#6B2D52', opacity: .7 }, g); S('ellipse', { cx: x + 110, cy: y + h - 12, rx: 26, ry: 7, fill: '#6B2D52', opacity: .7 }, g); }
      return g; };
    fiber(130, 190, true); fiber(860, 200, true);
    // capilar pequeño entre fibras
    const cd = 'M-80,420 C500,380 1300,470 2000,410';
    S('path', { d: cd, fill: 'none', stroke: '#C65A64', 'stroke-width': 86 }, svg); S('path', { d: cd, fill: 'none', stroke: '#F8D8D2', 'stroke-width': 66 }, svg);
    const cg = guide(cd, svg); const flow = S('g', {}, svg), cells = [];
    for (let i = 0; i < 16; i++) cells.push({ g: rbc(flow, 13), ph: R() * 2200, sp: 150 + R() * 80, lane: (R() * 2 - 1) * 16 });
    const main = fiber(500, 330, false);
    const cx = 980, cyy = 665;
    const nurse = S('g', { opacity: 0 }, svg);
    const halo = S('ellipse', { cx, cy: cyy, rx: 262, ry: 178, fill: '#F4E3C3', opacity: .65 }, nurse);
    const cell = S('ellipse', { cx, cy: cyy, rx: 240, ry: 160, fill: 'url(#nurse)' }, nurse);
    const nuclei = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + .2; nuclei.push(S('ellipse', { cx: cx + 205 * Math.cos(a), cy: cyy + 132 * Math.sin(a), rx: 15, ry: 10, fill: '#5B2A86', opacity: 0, transform: `rotate(${a * 57} ${cx + 205 * Math.cos(a)} ${cyy + 132 * Math.sin(a)})` }, nurse)); }
    const caps = S('ellipse', { cx, cy: cyy, rx: 175, ry: 118, fill: 'none', stroke: '#B07F2A', 'stroke-width': 10, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, svg);
    const vessels = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, x1 = cx + 250 * Math.cos(a), y1 = cyy + 170 * Math.sin(a), x2 = cx + (330 + R() * 60) * Math.cos(a + .12), y2 = cyy + (230 + R() * 40) * Math.sin(a + .12);
      vessels.push(S('path', { d: `M${x1},${y1} Q${(x1 + x2) / 2 + 20},${(y1 + y2) / 2 - 15} ${x2},${y2} M${(x1 + x2) / 2},${(y1 + y2) / 2} l${25 * Math.cos(a + 1)},${25 * Math.sin(a + 1)}`, fill: 'none', stroke: '#C9303D', 'stroke-width': 7, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, svg)); }
    const calc = S('ellipse', { cx, cy: cyy, rx: 178, ry: 121, fill: 'url(#calc)', opacity: 0 }, svg);
    const eos = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .5; eos.push({ g: eosinophil(svg, 24, 40 + i), x: cx + 330 * Math.cos(a), y: cyy + 215 * Math.sin(a) }); }
    const gd = S('g', {}, svg);
    const lg = guide(`M560,425 C700,440 760,520 840,600 S${cx - 40},${cyy + 20} ${cx + 60},${cyy - 10}`, gd);
    const worm = new Worm(svg, { w: 11 });
    const dIn = lg._L * .45;     // distancia hasta la superficie de la fibra
    return (t) => {
      for (const c of cells) { const L = cg._L, dd = (c.ph + c.sp * t) % (L + 100); const [x, y] = along(cg, dd); c.g.setAttribute('transform', `translate(${x},${y + c.lane}) scale(${.4 + .6 * Math.abs(Math.cos(t + c.ph))},1)`); }
      const k0 = E.inout(P(t, stg(o, 0), 4)), k1 = E.inout(P(t, stg(o, 1), 4)), k2 = E.inout(P(t, stg(o, 2), 3.5)), k3 = E.out(P(t, stg(o, 3), 3)), k4 = P(t, stg(o, 4), 3);
      const hd = 40 + k0 * (dIn - 40) + k1 * (lg._L - dIn);
      const wv = wavePts(lg, hd, 210, 13 * (1 - k2), 1.7, t * 8);
      const sp = spiralPts(cx, cyy, 108, 2.6, t * .15 + 1.2);
      worm.set(blend(wv, sp, k2), P(t, stg(o, 0), .6) * (1 - .55 * k4), 11 + 3 * k2);
      nurse.setAttribute('opacity', k3.toFixed(3)); cell.setAttribute('rx', (240 * k3).toFixed(1)); cell.setAttribute('ry', (160 * k3).toFixed(1)); halo.setAttribute('rx', (262 * k3).toFixed(1)); halo.setAttribute('ry', (178 * k3).toFixed(1));
      nuclei.forEach((n, i) => n.setAttribute('opacity', P(t, stg(o, 3) + 1 + i * .08, .4)));
      caps.setAttribute('stroke-dashoffset', (1 - E.inout(P(t, stg(o, 3) + .6, 2.2))).toFixed(3));
      vessels.forEach((v, i) => v.setAttribute('stroke-dashoffset', (1 - E.out(P(t, stg(o, 3) + 1.8 + i * .07, 1.4))).toFixed(3)));
      eos.forEach((e, i) => { const k = P(t, stg(o, 3) + 2.5 + i * .2, .8); e.g.style.opacity = k * (1 - k4); e.g.setAttribute('transform', `translate(${e.x + 8 * Math.sin(t + i)},${e.y + 6 * Math.cos(t * 1.3 + i)})`); });
      calc.setAttribute('opacity', (k4 * .85).toFixed(3)); caps.setAttribute('stroke', hexLerp('#B07F2A', '#9C958A', k4));
    };
  };

  // Intestino delgado: llegada de L1, invasión del epitelio, adultos, larvas recién nacidas y expulsión inmune
  // etapas: 0 llegan L1 · 1 invaden el epitelio · 2 maduran a adultos · 3 nacen larvas → vénula/linfático · 4 expulsión (Th2, mastocitos, moco)
  ILL.intestino = (svg, o) => {
    defsCommon(svg); const R = rng(31);
    S('rect', { width: 1920, height: 1080, fill: 'url(#lumenI)' }, svg);
    const chyme = []; for (let i = 0; i < 40; i++) chyme.push({ c: S('circle', { r: 3 + R() * 6, fill: '#D9BF97', opacity: .5 }, svg), x: R() * 1920, y: 120 + R() * 300, sp: 20 + R() * 40 });
    S('rect', { y: 800, width: 1920, height: 280, fill: '#E9B6B8' }, svg);
    const vd = 'M-60,985 C500,965 1300,1005 1990,975', ld = 'M-60,880 C600,900 1300,870 1990,895';
    S('path', { d: ld, fill: 'none', stroke: '#E8D48E', 'stroke-width': 44 }, svg); S('path', { d: ld, fill: 'none', stroke: '#F6EBC1', 'stroke-width': 30 }, svg);
    S('path', { d: vd, fill: 'none', stroke: '#5D5FA0', 'stroke-width': 78 }, svg); S('path', { d: vd, fill: 'none', stroke: '#B96B86', 'stroke-width': 58 }, svg);
    const vgd = guide(vd, svg);
    const villi = [], N = 7;
    for (let i = 0; i < N; i++) {
      const x = 150 + i * 270, top = 330 + R() * 70, w = 170, g = S('g', {}, svg);
      const path = `M${x - w / 2},830 L${x - w / 2},${top + w / 2} A${w / 2},${w / 2} 0 0 1 ${x + w / 2},${top + w / 2} L${x + w / 2},830 Z`;
      S('path', { d: path, fill: 'rgba(80,20,20,.12)', transform: 'translate(10,12)' }, g);
      S('path', { d: path, fill: 'url(#villus)', stroke: '#B8566A', 'stroke-width': 12 }, g);
      S('path', { d: path, fill: 'none', stroke: '#F9D9DA', 'stroke-width': 3, transform: `translate(0,6)`, opacity: .7 }, g);
      S('path', { d: `M${x},820 L${x},${top + 70}`, stroke: '#F3E2A0', 'stroke-width': 14, 'stroke-linecap': 'round' }, g);
      S('path', { d: `M${x - 40},820 C${x - 45},${top + 120} ${x + 45},${top + 120} ${x + 40},820`, fill: 'none', stroke: '#C9303D', 'stroke-width': 5, opacity: .7 }, g);
      for (const yy of [top + 160, top + 300]) for (const sg of [-1, 1]) S('ellipse', { cx: x + sg * (w / 2 - 14), cy: yy, rx: 10, ry: 20, fill: '#fff', opacity: .85 }, g);
      villi.push({ g, x, top, w });
    }
    const mucus = []; for (let i = 0; i < 26; i++) { const v = villi[i % N]; mucus.push({ c: S('circle', { r: 10 + R() * 14, fill: '#fff', opacity: 0 }, svg), x: v.x + (i % 2 ? 1 : -1) * (v.w / 2 + 10), y: v.top + 160 + R() * 200, ph: R() * 4 }); }
    const masts = villi.map((v, i) => ({ g: mastCell(svg, 22, 60 + i), x: v.x + (i % 2 ? 25 : -25), y: v.top + 330 }));
    const gd = S('g', {}, svg);
    const targets = [1, 3, 5].map(i => villi[i]);
    const L1 = targets.map((v, i) => ({ g: guide(`M${-200 - i * 120},${180 + i * 70} C${v.x - 400},${160 + i * 50} ${v.x - 150},${v.top - 60} ${v.x - v.w / 2 + 6},${v.top + 110} L${v.x - v.w / 2 + 6},${v.top + 250}`, gd), w: new Worm(svg, { w: 11, line: '#4A1E18' }), v }));
    const exits = targets.map((v, i) => guide(`M${v.x - v.w / 2 + 6},${v.top + 250} L${v.x - v.w / 2 + 6},${v.top + 110} C${v.x - 60},${v.top - 120} ${v.x + 300},${150 + i * 60} 2200,${140 + i * 60}`, gd));
    const fem = targets[1];
    const nbG = guide(`M${fem.x - fem.w / 2 + 10},${fem.top + 230} C${fem.x - 20},${fem.top + 330} ${fem.x},${780} ${fem.x + 40},985 L2100,975`, gd);
    const nb = []; for (let i = 0; i < 7; i++) nb.push(new Worm(svg, { w: 6, color: '#FFF3DA', line: '#4A1E18' }));
    return (t) => {
      for (const c of chyme) { c.c.setAttribute('cx', ((c.x + c.sp * t) % 2000) - 40); c.c.setAttribute('cy', c.y + 8 * Math.sin(t + c.x)); }
      const k4 = P(t, stg(o, 4), 2);
      villi.forEach((v, i) => v.g.setAttribute('transform', `rotate(${((1.2 + 2.5 * k4) * Math.sin(t * (.7 + k4 * 1.2) + i * .8)).toFixed(2)} ${v.x} 830)`));
      const k0 = E.inout(P(t, stg(o, 0), 4.5)), k1 = E.inout(P(t, stg(o, 1), 3)), k2 = E.inout(P(t, stg(o, 2), 3)), k5 = E.inout(P(t, stg(o, 4) + 2, 6));
      L1.forEach((w, i) => {
        const len = lerp(90, i === 1 ? 210 : 160, k2), wd = lerp(11, i === 1 ? 20 : 16, k2);
        const L = w.g._L, hd = lerp(0, L - 140, k0) + k1 * 140;
        let pts = wavePts(w.g, hd, len, lerp(9, 6, k1), 1.6, t * 7 + i);
        if (k5 > 0) pts = wavePts(exits[i], k5 * (exits[i]._L + 200), len, 8, 1.4, t * 7 + i);
        w.w.set(pts, P(t, stg(o, 0), .6) * (k5 >= 1 ? 0 : 1), wd);
      });
      const k3s = stg(o, 3);
      nb.forEach((w, i) => { const per = 7, tt = t - k3s - i * 1.1; if (tt < 0) { w.set([[0, 0], [0, 0]], 0); return; }
        const ph = (tt % per) / per; w.set(wavePts(nbG, ph * (nbG._L + 50), 55, 6, 1.4, t * 10 + i), Math.sin(Math.PI * Math.min(1, ph * 1.15)) * (1 - k5 * .8), 6); });
      mucus.forEach(m => { const ph = ((t * .4 + m.ph) % 2) / 2; m.c.setAttribute('cx', m.x + (m.x > 960 ? 1 : -1) * ph * 20); m.c.setAttribute('cy', m.y - ph * 150); m.c.setAttribute('opacity', (k4 * .55 * Math.sin(Math.PI * ph)).toFixed(3)); });
      masts.forEach((m, i) => { m.g.style.opacity = P(t, stg(o, 4) + i * .15, .6); m.g.setAttribute('transform', `translate(${m.x},${m.y + 5 * Math.sin(t + i)})`); });
    };
  };

  // Estómago: la carne con quistes se digiere (pepsina + HCl) y libera las larvas L1
  // etapas: 0 llega la carne · 1 digestión ácido-péptica · 2 las larvas se desenrollan y nadan al duodeno
  ILL.estomago = (svg, o) => {
    defsCommon(svg); const R = rng(41);
    S('rect', { width: 1920, height: 1080, fill: 'url(#acid)' }, svg);
    const bub = []; for (let i = 0; i < 40; i++) bub.push({ c: S('circle', { r: 4 + R() * 12, fill: 'none', stroke: '#fff', 'stroke-width': 2, opacity: .6 }, svg), x: R() * 1920, sp: 30 + R() * 50, ph: R() * 1200 });
    for (let k = 0; k < 3; k++) { let d = `M-50,1100 L-50,${880 + k * 50}`; for (let x = -50; x <= 2000; x += 160) d += ` Q${x + 80},${830 + k * 50 - 60} ${x + 160},${880 + k * 50}`; S('path', { d: d + ' L2000,1100 Z', fill: ['#E7A3A6', '#D98591', '#C96B7B'][k] }, svg); }
    S('ellipse', { cx: 1900, cy: 520, rx: 120, ry: 190, fill: '#8C3B4B' }, svg); S('ellipse', { cx: 1915, cy: 520, rx: 70, ry: 130, fill: '#4A1A24' }, svg);
    const chunk = S('g', {}, svg);
    S('path', { d: 'M-230,-60 C-200,-190 80,-200 210,-120 C300,-60 290,90 180,150 C40,220 -190,200 -250,90 C-290,30 -260,-20 -230,-60 Z', fill: '#B5414F' }, chunk);
    for (let i = 0; i < 9; i++) S('path', { d: `M-230,${-110 + i * 30} C-80,${-130 + i * 30} 80,${-90 + i * 30} 250,${-120 + i * 30}`, fill: 'none', stroke: '#9A2F3D', 'stroke-width': 4, opacity: .6 }, chunk);
    const cysts = [[-90, -20], [100, 40]].map(([x, y], i) => { const g = S('g', { transform: `translate(${x},${y})` }, chunk);
      const shell = S('path', { d: 'M-80,0 C-60,-48 60,-48 80,0 C60,48 -60,48 -80,0 Z', fill: '#F5E1B8', stroke: '#B07F2A', 'stroke-width': 6 }, g); return { g, shell, x: 760 + x, y: 520 + y }; });
    const hplus = []; for (let i = 0; i < 18; i++) { const tx = S('text', { 'font-family': 'Montserrat', 'font-weight': 800, 'font-size': 30, fill: '#6E8A1F', opacity: 0 }, svg); tx.textContent = i % 3 ? 'H⁺' : 'pepsina'; if (!(i % 3)) tx.setAttribute('font-size', 24); hplus.push({ tx, a: R() * 6.28, r: 260 + R() * 120, ph: R() * 6 }); }
    const gd = S('g', {}, svg);
    const worms = cysts.map((c, i) => ({ c, w: new Worm(svg, { w: 9 }), g: guide(`M${c.x},${c.y} C${c.x + 200},${c.y - 160 + i * 220} 1500,${470 + i * 80} 2000,${500 + i * 40}`, gd) }));
    return (t) => {
      for (const b of bub) { const y = 1100 - ((b.ph + b.sp * t) % 1200); b.c.setAttribute('cx', b.x + 10 * Math.sin(t + b.ph)); b.c.setAttribute('cy', y); }
      const k0 = E.out(P(t, stg(o, 0), 2.5)), k1 = E.inout(P(t, stg(o, 1), 4)), k2 = E.inout(P(t, stg(o, 2), 3.5));
      chunk.setAttribute('transform', `translate(760,${lerp(-300, 520, k0) + 8 * Math.sin(t * .8)}) rotate(${4 * Math.sin(t * .5)})`);
      chunk.style.opacity = k0;
      chunk.firstChild.style.opacity = 1 - k1; [...chunk.children].slice(1, 10).forEach(c => c.style.opacity = (.6 * (1 - k1)).toFixed(3));
      cysts.forEach(c => { c.shell.style.opacity = (1 - E.inout(P(t, stg(o, 1) + 2, 2.5))).toFixed(3); c.shell.setAttribute('stroke-dasharray', k1 > .3 ? `${lerp(40, 4, k1)} ${lerp(0, 18, k1)}` : 'none'); });
      hplus.forEach(h => { const k = P(t, stg(o, 1), 1) * (1 - k2); const a = h.a + t * .3, r = h.r - 40 * Math.sin(t + h.ph); h.tx.setAttribute('x', 760 + r * Math.cos(a)); h.tx.setAttribute('y', 520 + r * .6 * Math.sin(a)); h.tx.setAttribute('opacity', (k * .85).toFixed(3)); });
      worms.forEach((w, i) => { const sp = spiralPts(w.c.x, w.c.y, 42, 2.4, 1 + t * .2 + i, 34); const wv = wavePts(w.g, 140 + k2 * (w.g._L - 60), 140, 10, 1.6, t * 9 + i);
        w.w.set(blend(sp, wv, E.inout(P(t, stg(o, 2), 1.5))), k0, 9); });
    };
  };

  // Cuerpo humano esquemático: puntos calientes por órgano y ruta de diseminación de las larvas
  // opts.hot = [{organ, t}] (tiempos absolutos) · opts.route = tiempo de inicio de la ruta (o null)
  const ORG = window.ORGANS || {};
  ILL.cuerpo = (svg, o) => {
    defsCommon(svg); const x0 = o.x0 || 620;
    S('rect', { width: 1920, height: 1080, fill: 'rgba(0,0,0,0)' }, svg);
    S('ellipse', { cx: x0, cy: 990, rx: 260, ry: 34, fill: 'rgba(60,20,20,.12)' }, svg);
    const body = S('g', {}, svg), sk = { fill: 'url(#skin)', stroke: '#C98F7A', 'stroke-width': 4 };
    const cap = (x1, y1, x2, y2, w) => S('path', { d: `M${x1},${y1} L${x2},${y2}`, stroke: '#C98F7A', 'stroke-width': w + 8, 'stroke-linecap': 'round' }, body) && S('path', { d: `M${x1},${y1} L${x2},${y2}`, stroke: '#F0CDBB', 'stroke-width': w, 'stroke-linecap': 'round' }, body);
    for (const s of [-1, 1]) { cap(x0 + s * 148, 380, x0 + s * 182, 560, 62); cap(x0 + s * 182, 560, x0 + s * 205, 720, 52); cap(x0 + s * 58, 690, x0 + s * 66, 840, 82); cap(x0 + s * 66, 840, x0 + s * 72, 960, 64); }
    S('path', Object.assign({ d: `M${x0 - 165},390 C${x0 - 170},355 ${x0 - 120},345 ${x0 - 40},340 L${x0 + 40},340 C${x0 + 120},345 ${x0 + 170},355 ${x0 + 165},390 L${x0 + 125},560 C${x0 + 120},640 ${x0 + 130},680 ${x0 + 110},720 L${x0 - 110},720 C${x0 - 130},680 ${x0 - 120},640 ${x0 - 125},560 Z` }, sk), body);
    S('rect', Object.assign({ x: x0 - 32, y: 290, width: 64, height: 70, rx: 20 }, sk), body);
    S('ellipse', Object.assign({ cx: x0, cy: 230, rx: 78, ry: 92 }, sk), body);
    // órganos
    const og = S('g', {}, svg);
    S('path', { d: `M${x0 - 55},205 C${x0 - 60},150 ${x0 + 60},150 ${x0 + 55},205 C${x0 + 40},190 ${x0 - 40},190 ${x0 - 55},205 Z`, fill: '#E7A8C0', opacity: .9 }, og);
    for (const s of [-1, 1]) { S('ellipse', { cx: x0 + s * 28, cy: 232, rx: 14, ry: 9, fill: '#fff', stroke: '#8E5A4A', 'stroke-width': 2 }, og); S('circle', { cx: x0 + s * 28, cy: 232, r: 5, fill: '#3B2A4A' }, og);
      S('path', { d: `M${x0 + s * 42},262 L${x0 + s * 56},298`, stroke: '#D98591', 'stroke-width': 14, 'stroke-linecap': 'round', opacity: .8 }, og);
      S('path', { d: `M${x0 + s * 18},400 C${x0 + s * 95},395 ${x0 + s * 105},470 ${x0 + s * 95},520 L${x0 + s * 22},520 Z`, fill: '#F2B8C0', stroke: '#D98591', 'stroke-width': 3 }, og);
      S('ellipse', { cx: x0 + s * 150, cy: 392, rx: 38, ry: 30, fill: '#D98591', opacity: .55 }, og);
      S('ellipse', { cx: x0 + s * 182, cy: 470, rx: 26, ry: 56, fill: '#D98591', opacity: .45 }, og);
      S('ellipse', { cx: x0 + s * 62, cy: 780, rx: 34, ry: 70, fill: '#D98591', opacity: .45 }, og); }
    S('path', { d: `M${x0 - 125},535 C${x0 - 60},495 ${x0 + 60},495 ${x0 + 125},535`, fill: 'none', stroke: '#B8566A', 'stroke-width': 7 }, og);
    S('path', { d: `M${x0 + 10},455 C${x0 - 25},425 ${x0 - 55},460 ${x0 - 20},500 L${x0 + 20},530 L${x0 + 60},500 C${x0 + 90},460 ${x0 + 55},425 ${x0 + 25},455 Z`, fill: '#C62828', stroke: '#8E1B1B', 'stroke-width': 3 }, og);
    let id = `M${x0 - 70},615`; for (let i = 0; i < 5; i++) id += ` C${x0 - 70 + i * 28},${585 + (i % 2) * 70} ${x0 - 50 + i * 28},${585 + (i % 2) * 70} ${x0 - 42 + i * 28},615`;
    S('path', { d: id, fill: 'none', stroke: '#E9A35B', 'stroke-width': 16, 'stroke-linecap': 'round' }, og);
    S('path', { d: `M${x0 - 85},605 C${x0 - 90},560 ${x0 + 90},560 ${x0 + 85},605 L${x0 + 85},680 C${x0 + 60},700 ${x0 - 60},700 ${x0 - 85},680 Z`, fill: 'none', stroke: '#D98B4A', 'stroke-width': 10, opacity: .7 }, og);
    // puntos calientes
    const hots = (o.hot || []).map(h => { const p = ORG[h.organ]; if (!p) return null; const g = S('g', {}, svg);
      const ring = S('circle', { cx: x0 + p[0], cy: p[1], r: p[2] || 40, fill: 'none', stroke: h.color || '#E53935', 'stroke-width': 6 }, g);
      const fill = S('circle', { cx: x0 + p[0], cy: p[1], r: (p[2] || 40) * .8, fill: h.color || '#E53935', opacity: .25 }, g);
      return { g, ring, fill, t: h.t, r: p[2] || 40 }; }).filter(Boolean);
    // ruta de diseminación: intestino → linfa/venas → corazón derecho → pulmón → corazón izquierdo → arterias → músculos
    let route = null;
    if (o.route != null) {
      const rd = [`M${x0 - 20},620 C${x0 - 30},580 ${x0 - 10},540 ${x0 - 5},500 C${x0 - 60},480 ${x0 - 70},430 ${x0 - 40},430 C${x0 - 10},430 ${x0 + 5},470 ${x0 + 15},490`,
        `M${x0 + 15},490 C${x0 + 60},430 ${x0 + 130},380 ${x0 + 152},395 L${x0 + 185},560 L${x0 + 205},700`,
        `M${x0 + 15},490 C${x0 - 60},430 ${x0 - 130},380 ${x0 - 152},395 L${x0 - 185},560`,
        `M${x0 + 15},490 C${x0 + 30},420 ${x0 + 10},340 ${x0 + 48},280 L${x0 + 28},232`,
        `M${x0 + 15},490 C${x0 + 40},560 ${x0 + 60},650 ${x0 + 62},720 L${x0 + 66},840`,
        `M${x0 + 15},490 C${x0},560 ${x0 - 40},650 ${x0 - 62},720 L${x0 - 66},840`, `M${x0 + 15},490 C${x0 - 60},520 ${x0 - 100},530 ${x0 - 120},535`];
      route = rd.map((d, i) => { const p = S('path', { d, fill: 'none', stroke: '#7A1F2E', 'stroke-width': 5, 'stroke-dasharray': '1 1', pathLength: 1, 'stroke-dashoffset': 1, opacity: .75, 'stroke-linecap': 'round' }, svg); const g = guide(d, svg);
        const dots = [0, 1, 2].map(() => S('circle', { r: 7, fill: '#F6E7CC', stroke: '#5A2A22', 'stroke-width': 2.5, opacity: 0 }, svg)); return { p, g, dots, t0: o.route + (i ? 3 + i * .5 : 0), dur: i ? 3 : 4 }; });
    }
    return (t) => {
      for (const h of hots) { const k = P(t, h.t, .6), pul = (t - h.t) % 1.6 / 1.6;
        h.g.style.opacity = k; h.ring.setAttribute('r', (h.r * (1 + .5 * pul)).toFixed(1)); h.ring.setAttribute('opacity', (1 - pul).toFixed(3)); }
      if (route) for (const r of route) { const k = E.inout(P(t, r.t0, r.dur)); r.p.setAttribute('stroke-dashoffset', (1 - k).toFixed(3));
        r.dots.forEach((d, i) => { if (t < r.t0) { d.setAttribute('opacity', 0); return; } const ph = ((t - r.t0) * .35 + i / 3) % 1; const [x, y] = along(r.g, ph * r.g._L * k); d.setAttribute('cx', x); d.setAttribute('cy', y); d.setAttribute('opacity', k > .05 ? 1 : 0); }); }
    };
  };

  // extensiones (historia.js y otras): reciben las herramientas del motor y registran escenarios nuevos
  for (const ext of window.VM_EXT || []) ext({ ILL, S, D, P, E, clamp, lerp, rng, hexLerp, guide, along, wavePts, spiralPts, blend, Worm, defsCommon, rbc, eosinophil, mastCell, stg });
  const illus = [...document.querySelectorAll('svg[data-illus]')].map(svg => {
    const f = ILL[svg.dataset.illus]; if (!f) { console.error('Escenario desconocido: ' + svg.dataset.illus); return null; }
    return f(svg, JSON.parse(svg.dataset.opts || '{}'));
  }).filter(Boolean);

  // ---------------------------------------------------------------- fondo continuo entre escenas (usa el tiempo global)
  const blobs = [...document.querySelectorAll('#bg .blob')];
  const motifs = [...document.querySelectorAll('#bg .motif')];
  function runBg(t) {
    const g = SC.offset + t;
    blobs.forEach((b, i) => { b.style.transform = `translate(${(140 * Math.sin(g / (9 + i * 2) + i)).toFixed(1)}px,${(90 * Math.cos(g / (11 + i * 3) + i * 2)).toFixed(1)}px)`; });
    motifs.forEach((m, i) => { const sp = 8 + (i % 4) * 4, x = ((+m.dataset.x + g * sp) % 2200) - 140; m.style.transform = `translate(${x.toFixed(1)}px,${(+m.dataset.y + 30 * Math.sin(g / 5 + i)).toFixed(1)}px) rotate(${(g * (i % 2 ? 6 : -6) + i * 40) % 360}deg)`; });
  }

  // ---------------------------------------------------------------- subtítulos y HUD
  const subEl = document.querySelector('#subs'), subTx = subEl && subEl.querySelector('span');
  let lastCue = null;
  function runSubs(t) {
    if (!subEl) return;
    const c = SC.cues.find(c => t >= c.t0 && t < c.t1);
    if (!c) { subEl.style.opacity = 0; return; }
    if (c !== lastCue) { subTx.innerHTML = c.html; lastCue = c; c.ws = [...subTx.querySelectorAll('.w')].map(w => [w, +w.dataset.t]); }
    for (let i = 0; i < c.ws.length; i++) { const [w, wt] = c.ws[i], nx = i + 1 < c.ws.length ? c.ws[i + 1][1] : c.t1;
      w.className = 'w' + (w.classList.contains('k') ? ' k' : '') + (t >= nx ? ' past' : t >= wt - .03 ? ' now' : ''); }
    subEl.style.opacity = Math.min(P(t, c.t0, .12), 1 - P(t, c.t1 - .1, .1)).toFixed(3);
  }
  const prog = document.querySelector('#prog i');
  const stage = document.querySelector('#stage');
  function runHud(t) {
    if (prog) prog.style.width = (100 * (SC.offset + t) / SC.total).toFixed(3) + '%';
    if (SC.trans === 'fade') {
      const fin = P(t, 0, .5), fout = 1 - P(t, SC.dur - .4, .4);
      stage.style.opacity = Math.min(fin, fout).toFixed(3); stage.style.transform = `scale(${(1 + .015 * (1 - E.out(fin))).toFixed(4)})`;
    } else {   // zoom continuo: la escena nace desde un punto y al final la cámara se mete en el detalle elegido
      const ki = E.out(P(t, 0, .8)), ko = P(t, SC.dur - .8, .8), keo = ko * ko * ko;
      const [ix, iy] = SC.enter || [960, 540], [ox, oy] = SC.exit || [960, 540];
      const s = lerp(SC.first ? .92 : .35, 1, ki) * lerp(1, 3.2, keo);
      const fx = ko > 0 ? ox : ix, fy = ko > 0 ? oy : iy;
      stage.style.transformOrigin = `${fx}px ${fy}px`; stage.style.transform = `scale(${s.toFixed(4)})`;
      stage.style.opacity = Math.min(P(t, 0, .35), 1 - P(t, SC.dur - .35, .35)).toFixed(3);
      stage.style.filter = ko > .3 || ki < .5 ? `blur(${(Math.max(0, ko - .3) * 10 + Math.max(0, .5 - ki) * 8).toFixed(1)}px)` : 'none';
    }
  }

  window.seek = (t) => { runBg(t); runCams(t); runMovers(t); runAnims(t); for (const u of illus) u(t); runSubs(t); runHud(t); };
  // control de calidad: elementos fuera de cuadro o que tapan la zona de subtítulos
  window.qa = () => {
    const out = [];
    for (const el of document.querySelectorAll('#stage [data-qa]')) {
      const r = el.getBoundingClientRect(), name = el.dataset.qa;
      if (r.right > 1920 + 2 || r.left < -2 || r.top < -2) out.push(`${name}: se sale del cuadro (${Math.round(r.left)},${Math.round(r.top)} → ${Math.round(r.right)},${Math.round(r.bottom)})`);
      if (r.bottom > (SC.safeBottom || 905) && !el.closest('.full')) out.push(`${name}: invade la zona de subtítulos (bottom=${Math.round(r.bottom)})`);
      if (el.scrollHeight > el.clientHeight + 4 && getComputedStyle(el).overflow === 'hidden') out.push(`${name}: texto cortado`);
    }
    return out;
  };
  window.seek(0);
  window.__ready = true;
})();
