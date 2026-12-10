// diagnostico.js — escenarios 2.5D de diagnóstico y tratamiento para video-medico.
//   frotis   · campo de microscopio de un frotis de sangre: los eosinófilos aumentan (contador de %)
//   elisa    · placa de ELISA que vira a amarillo + tira de Western blot con bandas de 45, 49 y 55 kDa
//   farmaco  · mucosa intestinal con adultos: el albendazol se une al parásito, lo inmoviliza y corta la producción de larvas
// Todo es función de t (determinista), igual que el resto del motor.
(window.VM_EXT = window.VM_EXT || []).push(function (V) {
  'use strict';
  const { ILL, S, P, E, clamp, lerp, rng, guide, wavePts, Worm, defsCommon, rbc, eosinophil, hexLerp, stg } = V;
  const T = (g, x, y, txt, size, fill, w = 800, anchor = 'middle') => { const e = S('text', { x, y, 'text-anchor': anchor, 'font-family': 'Montserrat', 'font-weight': w, 'font-size': size, fill }, g); e.textContent = txt; return e; };

  // ------------------------------------------------------------------ frotis de sangre
  // etapas: 0 campo normal · 1 aumentan los eosinófilos (contador) · 2 foco en un eosinófilo (gránulos naranjas, núcleo bilobulado)
  ILL.frotis = (svg, o) => {
    const defs = defsCommon(svg), R = rng(33);
    const cl = S('clipPath', { id: 'fcl' }, defs); S('circle', { cx: 860, cy: 540, r: 470 }, cl);
    const rg = S('radialGradient', { id: 'fbg' }, defs); [[0, '#FBF1EE'], [.8, '#F4E0DC'], [1, '#E9C9C4']].forEach(([a, c]) => S('stop', { offset: a, 'stop-color': c }, rg));
    S('rect', { width: 1920, height: 1080, fill: '#1B1013' }, svg);
    const ring = S('circle', { cx: 860, cy: 540, r: 492, fill: 'none', stroke: '#3A2A2E', 'stroke-width': 40 }, svg);
    const field = S('g', { 'clip-path': 'url(#fcl)' }, svg), world = S('g', {}, field);
    S('rect', { width: 1920, height: 1080, fill: 'url(#fbg)' }, world);
    for (let i = 0; i < 150; i++) { const g = rbc(world, 22 + R() * 6); g.setAttribute('transform', `translate(${(380 + R() * 960).toFixed(0)},${(70 + R() * 940).toFixed(0)}) scale(1,${(.85 + R() * .3).toFixed(2)})`); g.setAttribute('opacity', .55); }
    const neut = (x, y) => { const g = S('g', { transform: `translate(${x},${y})` }, world); S('circle', { r: 34, fill: '#EBD9E6', stroke: '#B79BB4', 'stroke-width': 2 }, g);
      [[-14, -8], [2, -14], [14, 2], [-4, 12]].forEach(([a, b]) => S('circle', { cx: a, cy: b, r: 10, fill: '#6A3D8F' }, g)); };
    const lymph = (x, y) => { const g = S('g', { transform: `translate(${x},${y})` }, world); S('circle', { r: 26, fill: '#BFD3EE' }, g); S('circle', { r: 21, fill: '#3E3A8F' }, g); };
    neut(560, 380); neut(1120, 760); lymph(980, 300); lymph(640, 820);
    const spots = [[720, 560], [990, 520], [860, 300], [600, 620], [1150, 420], [820, 800], [1060, 650], [700, 410], [930, 700], [520, 480], [1180, 560], [780, 660]];
    const eos = spots.map((p, i) => { const g = eosinophil(world, 34, 50 + i); g.setAttribute('transform', `translate(${p[0]},${p[1]})`); g.style.opacity = i ? 0 : 1; return { g, i }; });
    const gl = S('g', {}, svg);
    S('rect', { x: 1400, y: 360, width: 420, height: 300, rx: 28, fill: 'rgba(255,255,255,.94)' }, gl);
    T(gl, 1610, 430, 'EOSINÓFILOS', 32, '#7A4B2E', 800);
    const pct = T(gl, 1610, 560, '3 %', 120, '#E8642A', 900); const ref = T(gl, 1610, 620, 'normal: < 5 %', 28, '#7A6A66', 600);
    return (t) => {
      const k1 = E.inout(P(t, stg(o, 1), 4)), n = Math.round(lerp(1, eos.length, k1));
      eos.forEach(e => { const on = e.i < n ? 1 : 0, kk = e.i === 0 ? 1 : clamp((k1 * eos.length - e.i) * 1.5); e.g.style.opacity = (on ? kk : 0).toFixed(2); });
      const v = Math.round(lerp(3, 35, k1)); pct.textContent = v + ' %'; pct.setAttribute('fill', v > 5 ? '#D84315' : '#E8642A');
      ref.textContent = v > 5 ? 'normal: < 5 %  ·  aquí: ' + (v >= 20 ? '> 20 %' : 'en ascenso') : 'normal: < 5 %';
      const k2 = E.inout(P(t, stg(o, 2), 1.6)), z = lerp(1, 2.3, k2), [fx, fy] = spots[0];
      world.setAttribute('transform', `translate(${lerp(0, 860 - fx * z, k2).toFixed(1)},${lerp(0, 540 - fy * z, k2).toFixed(1)}) scale(${z.toFixed(3)})`);
      field.setAttribute('transform', `translate(${(3 * Math.sin(t * .7)).toFixed(1)},${(2 * Math.cos(t * .5)).toFixed(1)})`);
      ring.setAttribute('stroke-width', 40 + 2 * Math.sin(t));
    };
  };

  // ------------------------------------------------------------------ ELISA + Western blot
  // etapas: 0 placa con sueros · 1 se agrega el sustrato: los pozos positivos viran a amarillo · 2 tira de Western blot · 3 bandas de 45, 49 y 55 kDa
  ILL.elisa = (svg, o) => {
    defsCommon(svg); const R = rng(44);
    S('rect', { width: 1920, height: 1080, fill: '#E7EEF3' }, svg);
    S('rect', { y: 760, width: 1920, height: 320, fill: '#C9D6DF' }, svg);
    const plate = S('g', { transform: 'translate(170,190)' }, svg);
    S('rect', { x: 18, y: 26, width: 1000, height: 640, rx: 34, fill: 'rgba(30,50,70,.18)' }, plate);
    S('rect', { width: 1000, height: 640, rx: 34, fill: '#F7FAFC', stroke: '#9FB3C2', 'stroke-width': 4 }, plate);
    const rows = 'ABCDEFGH', wells = [];
    for (let r = 0; r < 8; r++) { T(plate, 46, 104 + r * 72, rows[r], 26, '#7B8C99', 700);
      for (let c = 0; c < 12; c++) { const x = 100 + c * 74, y = 96 + r * 72, pos = (c < 2 && r < 4) ? 1 : (c >= 2 && R() < .38) ? .4 + R() * .6 : 0;
        S('circle', { cx: x + 2, cy: y + 4, r: 28, fill: '#C7D3DC' }, plate); const w = S('circle', { cx: x, cy: y, r: 27, fill: '#FFFFFF', stroke: '#B6C5D1', 'stroke-width': 2 }, plate);
        wells.push({ w, pos, d: (c + r) * .06 }); } }
    for (let c = 0; c < 12; c++) T(plate, 100 + c * 74, 60, String(c + 1), 22, '#7B8C99', 700);
    const pip = S('g', {}, svg); S('rect', { x: -16, y: -260, width: 32, height: 200, rx: 10, fill: '#5C7C99' }, pip); S('path', { d: 'M-12,-60 L12,-60 L3,30 L-3,30 Z', fill: '#E9EEF2', stroke: '#9FB3C2', 'stroke-width': 2 }, pip);
    const drop = S('circle', { r: 6, fill: '#F3D44B', opacity: 0 }, pip); drop.setAttribute('cy', 40);
    // Western blot
    const wb = S('g', {}, svg), strip = S('g', {}, wb);
    S('rect', { x: 1400, y: 140, width: 150, height: 780, rx: 14, fill: '#FBFBF6', stroke: '#B9B9A8', 'stroke-width': 3 }, strip);
    S('rect', { x: 1640, y: 140, width: 150, height: 780, rx: 14, fill: '#FBFBF6', stroke: '#B9B9A8', 'stroke-width': 3 }, strip);
    T(strip, 1475, 120, 'Paciente', 28, '#3B4A55', 800); T(strip, 1715, 120, 'Control −', 28, '#3B4A55', 800);
    const kda = [[55, 430], [49, 500], [45, 560]], bands = kda.map(([k, y], i) => { const b = S('rect', { x: 1415, y: y - 12, width: 120, height: 24, rx: 10, fill: '#3B2A5A', opacity: 0 }, strip);
      const l = T(strip, 1384, y + 10, k + ' kDa', 30, '#5B2A86', 800, 'end'); l.setAttribute('opacity', 0); return { b, l, i }; });
    return (t) => {
      const k1 = P(t, stg(o, 1), 3.2), sweep = k1 * 13;
      pip.setAttribute('transform', `translate(${(270 + Math.min(11, sweep) * 74).toFixed(1)},${(k1 > 0 && k1 < 1 ? 230 + 10 * Math.abs(Math.sin(t * 8)) : 120).toFixed(1)})`);
      pip.setAttribute('opacity', (k1 > 0 && k1 < 1) ? 1 : P(t, stg(o, 0), .6) * (k1 >= 1 ? 1 - P(t, stg(o, 1) + 3.2, .6) : 1));
      drop.setAttribute('opacity', k1 > 0 && k1 < 1 ? .9 : 0);
      wells.forEach((e, i) => { const c = i % 12, kc = clamp((sweep - c) * .8) * P(t, stg(o, 1) + 1 + e.d, 1.6);
        e.w.setAttribute('fill', kc > 0 ? hexLerp('#FFFFFF', hexLerp('#FFF7D6', '#F2B90F', e.pos), kc) : '#FFFFFF'); });
      const k2 = E.out(P(t, stg(o, 2), 1)); wb.setAttribute('transform', `translate(${lerp(500, 0, k2).toFixed(1)},0)`); wb.setAttribute('opacity', k2.toFixed(2));
      plate.setAttribute('transform', `translate(${lerp(170, 120, k2).toFixed(1)},190) scale(${lerp(1, .92, k2).toFixed(3)})`);
      bands.forEach(b => { const kb = P(t, stg(o, 3) + b.i * .5, .9); b.b.setAttribute('opacity', (kb * .9).toFixed(2)); b.l.setAttribute('opacity', kb.toFixed(2)); });
    };
  };

  // ------------------------------------------------------------------ albendazol sobre los adultos intestinales
  // etapas: 0 adultos activos que liberan larvas · 1 llega el albendazol (partículas) · 2 se une a la β-tubulina: el gusano se paraliza y palidece · 3 expulsión: ya no nacen larvas
  ILL.farmaco = (svg, o) => {
    defsCommon(svg); const R = rng(55);
    S('rect', { width: 1920, height: 1080, fill: 'url(#lumenI)' }, svg);
    const base = 780; S('rect', { y: base, width: 1920, height: 300, fill: '#E7A9AF' }, svg);
    for (let x = -40; x < 1980; x += 150) { S('path', { d: `M${x},${base + 10} C${x},${base - 300} ${x + 120},${base - 300} ${x + 120},${base + 10} Z`, fill: 'url(#villus)', stroke: '#C46E7B', 'stroke-width': 3 }, svg);
      for (let k = 0; k < 4; k++) S('ellipse', { cx: x + 22 + k * 25, cy: base - 210 + (k % 2) * 30, rx: 9, ry: 12, fill: '#B5566A', opacity: .55 }, svg); }
    const gd = S('g', {}, svg), adults = [[310, 610], [960, 590], [1560, 620]].map(([x, y], i) => ({ g: guide(`M${x - 260},${y + 40} C${x - 120},${y - 80} ${x + 120},${y + 120} ${x + 260},${y - 20}`, gd), w: new Worm(svg, { w: 15 }), x, y, i }));
    const babies = []; for (let i = 0; i < 9; i++) babies.push({ w: new Worm(svg, { w: 5 }), a: adults[i % 3], ph: R() * 3, dx: R() * 120 - 60 });
    const pills = []; for (let i = 0; i < 70; i++) pills.push({ c: S('circle', { r: 5 + R() * 5, fill: '#3E7CC7', stroke: '#fff', 'stroke-width': 2, opacity: 0 }, svg), x: R() * 1920, y0: -40 - R() * 300, sp: 80 + R() * 80, tgt: adults[i % 3], off: R() * 220 - 110, dl: R() * 1.5 });
    const tab = S('g', { opacity: 0 }, svg); S('rect', { x: -90, y: -40, width: 180, height: 80, rx: 40, fill: '#fff', stroke: '#3E7CC7', 'stroke-width': 6 }, tab); S('path', { d: 'M0,-40 L0,40', stroke: '#3E7CC7', 'stroke-width': 5 }, tab);
    T(tab, 0, 82, 'ALBENDAZOL', 34, '#1F4E8C', 900);
    return (t) => {
      const k1 = P(t, stg(o, 1), 2.5), k2 = E.inout(P(t, stg(o, 2), 2.5)), k3 = E.inout(P(t, stg(o, 3), 3));
      tab.setAttribute('opacity', (P(t, stg(o, 1), .5) * (1 - P(t, stg(o, 1) + 2, .8))).toFixed(2)); tab.setAttribute('transform', `translate(960,${lerp(120, 260, k1).toFixed(1)}) rotate(${(8 * Math.sin(t * 2)).toFixed(1)})`);
      for (const a of adults) { const L = a.g._L, act = 1 - .92 * k2, head = L * (.92 + .04 * Math.sin(t * 1.3 * act + a.i)), amp = lerp(26, 6, k2);
        const pts = wavePts(a.g, head, L * .86, amp, 2.2, t * 4 * act + a.i).map(p => [p[0], p[1] - k3 * 900]);
        a.w.set(pts, 1 - k3 * .9); a.w.bd.setAttribute('stroke', hexLerp('#F6E7CC', '#CFC7BC', k2)); }
      babies.forEach((b, i) => { const per = 3, ph = ((t + b.ph) % per) / per, born = 1 - clamp(k2 * 1.4);
        const x = b.a.x + 120 + b.dx * .3, y = b.a.y + 60 + ph * 260; const pts = []; for (let k = 0; k < 14; k++) pts.push([x + 8 * Math.sin(k * .8 - t * 8) + b.dx * ph, y - k * 4]);
        b.w.set(pts, born * Math.sin(Math.PI * ph)); });
      pills.forEach(p => { const kk = P(t, stg(o, 1) + p.dl, 2.2), [tx, ty] = [p.tgt.x + p.off, p.tgt.y + p.off * .2];
        const x = lerp(p.x, tx, E.inout(kk)), y = lerp(p.y0, ty, E.inout(kk)) - k3 * 900; p.c.setAttribute('cx', x.toFixed(1)); p.c.setAttribute('cy', (y + 6 * Math.sin(t * 3 + p.x)).toFixed(1));
        p.c.setAttribute('opacity', (kk > 0 ? .9 * (1 - k3) : 0).toFixed(2)); });
    };
  };
});
