// historia.js — escenario "historia" de video-medico: mini película animada del caso clínico.
// Planos (shots) con fondo, personajes articulados, utilería y rótulos; corte con zoom de impacto.
// Todo es función del tiempo t (determinista), igual que el resto del motor.
(window.VM_EXT = window.VM_EXT || []).push(function (V) {
  'use strict';
  const { ILL, S, P, E, clamp, lerp, rng, Worm, spiralPts } = V;
  const GY = 930;                                   // línea del suelo
  let UID = 0;
  const grad = (defs, type, stops, attrs = {}) => { const id = 'h' + (UID++); const g = S(type, Object.assign({ id }, type === 'linearGradient' ? { x1: 0, y1: 0, x2: 0, y2: 1 } : {}, attrs), defs);
    stops.forEach(([o, c, op]) => S('stop', { offset: o, 'stop-color': c, 'stop-opacity': op ?? 1 }, g)); return `url(#${id})`; };

  // ------------------------------------------------------------------ fondos
  const BG = {};
  BG.bosque = (g, d, R) => {
    S('rect', { width: 1920, height: 1080, fill: grad(d, 'linearGradient', [[0, '#F4B98A'], [.55, '#F9E2C2'], [1, '#FBEFDD']]) }, g);
    S('circle', { cx: 1380, cy: 330, r: 110, fill: '#FFF3D6', opacity: .9 }, g);
    const mt = (y, c, amp, seed) => { const r = rng(seed); let p = `M-20,${y}`; for (let x = 0; x <= 1960; x += 120) p += ` L${x},${y - r() * amp}`; S('path', { d: p + ' L1960,1100 L-20,1100 Z', fill: c }, g); };
    mt(560, '#C9A58B', 140, 3); mt(640, '#9C8A72', 110, 5);
    const tree = (x, y, h, c) => { for (let k = 0; k < 3; k++) S('path', { d: `M${x},${y - h + k * h * .25} L${x - h * .28 + k * 6},${y - h * .45 + k * h * .25} L${x + h * .28 - k * 6},${y - h * .45 + k * h * .25} Z`, fill: c }, g); S('rect', { x: x - 8, y: y - h * .22, width: 16, height: h * .22, fill: '#4A3426' }, g); };
    for (let i = 0; i < 16; i++) tree(R() * 1920, 760, 260 + R() * 120, '#5E7451');
    S('rect', { y: 760, width: 1920, height: 320, fill: grad(d, 'linearGradient', [[0, '#6F8A4C'], [1, '#4E6636']]) }, g);
    for (let i = 0; i < 7; i++) tree(i * 300 + R() * 100, 1000, 520 + R() * 120, '#3E5636');
    const mist = S('rect', { y: 600, width: 1920, height: 260, fill: '#fff', opacity: .25 }, g);
    return (t) => mist.setAttribute('opacity', (.2 + .08 * Math.sin(t * .4)).toFixed(3));
  };
  BG.patio = (g, d, R) => {
    S('rect', { width: 1920, height: 1080, fill: grad(d, 'linearGradient', [[0, '#8CCBEB'], [1, '#E3F2F8']]) }, g);
    const clouds = []; for (let i = 0; i < 5; i++) { const c = S('g', { opacity: .9 }, g); [[0, 0, 70], [60, 10, 55], [-60, 12, 50], [25, -30, 50]].forEach(([x, y, r]) => S('circle', { cx: x, cy: y, r, fill: '#fff' }, c)); clouds.push({ c, x: R() * 2000, y: 120 + R() * 200, sp: 6 + R() * 8, s: .7 + R() * .6 }); }
    S('path', { d: 'M-20,700 C300,580 600,640 900,610 C1200,580 1500,660 1960,600 L1960,1100 L-20,1100 Z', fill: '#9CC775' }, g);
    for (let x = -20; x < 1960; x += 70) S('rect', { x, y: 600, width: 58, height: 230, rx: 8, fill: x % 140 ? '#C99B6A' : '#BB8D5E' }, g);
    S('rect', { x: -20, y: 650, width: 2000, height: 18, fill: '#A87C50' }, g); S('rect', { x: -20, y: 760, width: 2000, height: 18, fill: '#A87C50' }, g);
    S('rect', { y: 830, width: 1920, height: 250, fill: grad(d, 'linearGradient', [[0, '#8DBF63'], [1, '#6E9E4A']]) }, g);
    const bulbs = []; let p = 'M0,140'; for (let x = 0; x <= 1920; x += 240) p += ` Q${x + 120},230 ${x + 240},140`; S('path', { d: p, fill: 'none', stroke: '#3A3A3A', 'stroke-width': 3 }, g);
    for (let x = 60; x < 1920; x += 80) { const y = 140 + 90 * Math.sin(Math.PI * ((x % 240) / 240)) * .95; bulbs.push(S('circle', { cx: x, cy: y + 14, r: 10, fill: '#FFE08A' }, g)); }
    return (t) => { clouds.forEach(c => c.c.setAttribute('transform', `translate(${((c.x + c.sp * t) % 2200) - 140},${c.y}) scale(${c.s})`)); bulbs.forEach((b, i) => b.setAttribute('opacity', (.75 + .25 * Math.sin(t * 3 + i)).toFixed(2))); };
  };
  BG.cuarto = (g, d) => {
    S('rect', { width: 1920, height: 1080, fill: '#E9DDD0' }, g);
    for (let x = 0; x < 1920; x += 90) S('rect', { x, width: 44, height: 820, fill: '#E2D3C3' }, g);
    S('rect', { x: 1240, y: 180, width: 440, height: 360, rx: 10, fill: grad(d, 'linearGradient', [[0, '#1E2B52'], [1, '#3A4F84']]), stroke: '#8B6A4E', 'stroke-width': 18 }, g);
    S('circle', { cx: 1560, cy: 270, r: 46, fill: '#F3EFD8' }, g); S('path', { d: 'M1460,180 L1460,540 M1240,360 L1680,360', stroke: '#8B6A4E', 'stroke-width': 12 }, g);
    S('rect', { y: 820, width: 1920, height: 260, fill: grad(d, 'linearGradient', [[0, '#B88A5E'], [1, '#8E6542']]) }, g);
    S('rect', { x: 1200, y: 600, width: 680, height: 250, rx: 26, fill: '#7C5A3E' }, g); S('rect', { x: 1220, y: 690, width: 660, height: 150, rx: 30, fill: '#F2EEE6' }, g);
    S('rect', { x: 1220, y: 720, width: 660, height: 140, rx: 30, fill: '#6F8FC9' }, g); S('ellipse', { cx: 1330, cy: 690, rx: 90, ry: 40, fill: '#fff' }, g);
    const lamp = S('circle', { cx: 300, cy: 300, r: 260, fill: grad(d, 'radialGradient', [[0, '#FFE7A8', .55], [1, '#FFE7A8', 0]]) }, g);
    return (t) => lamp.setAttribute('opacity', (.85 + .1 * Math.sin(t * 1.3)).toFixed(2));
  };
  BG.espejo = (g, d) => {   // primer plano frente al espejo del baño
    S('rect', { width: 1920, height: 1080, fill: '#D7E4E6' }, g);
    for (let x = 0; x < 1920; x += 120) for (let y = 0; y < 1080; y += 120) S('rect', { x: x + 3, y: y + 3, width: 114, height: 114, fill: (x + y) % 240 ? '#E1ECEE' : '#D3E2E5' }, g);
    S('ellipse', { cx: 960, cy: 520, rx: 520, ry: 460, fill: '#9C7A55' }, g);
    S('ellipse', { cx: 960, cy: 520, rx: 490, ry: 430, fill: grad(d, 'linearGradient', [[0, '#EAF4F7'], [1, '#BFD3DA']], { x1: 0, y1: 0, x2: 1, y2: 1 }) }, g);
    S('path', { d: 'M620,260 L760,160 M600,360 L820,200', stroke: '#fff', 'stroke-width': 14, opacity: .5, 'stroke-linecap': 'round' }, g);
  };
  BG.consultorio = (g, d) => {
    S('rect', { width: 1920, height: 1080, fill: '#DDEBF1' }, g);
    S('rect', { y: 820, width: 1920, height: 260, fill: '#C3D3DA' }, g);
    S('rect', { x: 120, y: 200, width: 150, height: 150, rx: 20, fill: '#fff' }, g); S('path', { d: 'M195,225 L195,325 M145,275 L245,275', stroke: '#E05555', 'stroke-width': 26 }, g);
    S('rect', { x: 1300, y: 620, width: 520, height: 70, rx: 14, fill: '#8FB3C4' }, g); S('rect', { x: 1340, y: 690, width: 20, height: 140, fill: '#6F8E9C' }, g); S('rect', { x: 1760, y: 690, width: 20, height: 140, fill: '#6F8E9C' }, g);
  };
  BG.laboratorio = (g, d) => {   // laboratorio clínico: mesón, microscopio, gradilla con tubos, estante con frascos
    S('rect', { width: 1920, height: 1080, fill: '#E4EEF2' }, g);
    for (let x = 0; x < 1920; x += 160) S('rect', { x, y: 0, width: 156, height: 600, fill: '#DCE8ED' }, g);
    S('rect', { x: 1240, y: 150, width: 560, height: 16, fill: '#9FB3BF' }, g); S('rect', { x: 1240, y: 300, width: 560, height: 16, fill: '#9FB3BF' }, g);
    [['#7FB8E6', 1270], ['#F2B90F', 1350], ['#9CCB8A', 1430], ['#E57373', 1520], ['#B39DDB', 1610], ['#7FB8E6', 1700]].forEach(([c, x], i) => {
      const y = i % 2 ? 300 : 150; S('path', { d: `M${x},${y} L${x + 14},${y - 70} L${x + 46},${y - 70} L${x + 60},${y} Z`, fill: c, opacity: .8, stroke: '#7B8C99', 'stroke-width': 2 }, g); S('rect', { x: x + 18, y: y - 96, width: 24, height: 28, fill: '#E9EEF2', stroke: '#7B8C99', 'stroke-width': 2 }, g); });
    S('rect', { y: 600, width: 1920, height: 60, fill: '#F5F8FA' }, g); S('rect', { y: 660, width: 1920, height: 420, fill: grad(d, 'linearGradient', [[0, '#8FA6B3'], [1, '#6E8796']]) }, g);
    const m = S('g', { transform: 'translate(1420,600)' }, g);   // microscopio
    S('rect', { x: -110, y: -24, width: 220, height: 24, rx: 8, fill: '#33424D' }, m); S('path', { d: 'M40,-24 C70,-120 60,-220 10,-280', fill: 'none', stroke: '#33424D', 'stroke-width': 34, 'stroke-linecap': 'round' }, m);
    S('rect', { x: -60, y: -150, width: 120, height: 16, rx: 4, fill: '#5C6F7C' }, m); S('rect', { x: -30, y: -300, width: 44, height: 140, rx: 10, fill: '#E9EEF2', stroke: '#33424D', 'stroke-width': 6, transform: 'rotate(-20 -8 -230)' }, m);
    S('rect', { x: -50, y: -340, width: 26, height: 70, rx: 6, fill: '#33424D', transform: 'rotate(-20 -37 -305)' }, m);
    const rk = S('g', { transform: 'translate(560,600)' }, g); S('rect', { x: -130, y: -60, width: 260, height: 60, rx: 8, fill: '#C9D6DF', stroke: '#8FA6B3', 'stroke-width': 3 }, rk);
    ['#E57373', '#7B1FA2', '#F2B90F', '#E57373', '#81C784', '#7B1FA2'].forEach((c, i) => { S('rect', { x: -112 + i * 40, y: -150, width: 24, height: 130, rx: 12, fill: '#F2F6F9', stroke: '#8FA6B3', 'stroke-width': 2 }, rk); S('rect', { x: -112 + i * 40, y: -168, width: 24, height: 26, rx: 5, fill: c }, rk); S('rect', { x: -108 + i * 40, y: -80, width: 16, height: 56, rx: 8, fill: '#B71C1C', opacity: .75 }, rk); });
    const scr = S('rect', { x: 820, y: 420, width: 300, height: 180, rx: 12, fill: '#22313B', stroke: '#5C6F7C', 'stroke-width': 8 }, g);
    const bars = [0, 1, 2, 3].map(i => S('rect', { x: 850 + i * 66, width: 40, fill: i === 2 ? '#F2B90F' : '#7FB8E6' }, g));
    return (t) => bars.forEach((b, i) => { const h = [60, 80, 135, 50][i] * (.85 + .15 * Math.sin(t * 2 + i)); b.setAttribute('y', 580 - h); b.setAttribute('height', h); });
  };
  BG.oscuro = (g, d, R) => {
    S('rect', { width: 1920, height: 1080, fill: grad(d, 'radialGradient', [[0, '#4A1620'], [1, '#0E0306']]) }, g);
    const dust = []; for (let i = 0; i < 60; i++) dust.push({ c: S('circle', { r: 1 + R() * 3, fill: '#F5C9A8', opacity: .3 }, g), x: R() * 1920, y: R() * 1080, sp: 5 + R() * 20 });
    return (t) => dust.forEach(p => { p.c.setAttribute('cx', p.x + 20 * Math.sin(t * .3 + p.y)); p.c.setAttribute('cy', ((p.y - p.sp * t) % 1080 + 1080) % 1080); });
  };

  // ------------------------------------------------------------------ personaje articulado
  // Personaje 2.5D: piernas con rodilla (camina solo cuando cambia de x), cabeza que gira (look), parpadeo con párpado,
  // respiración visible (más rápida con fiebre o dolor), ropa con cuello, botones, pliegues, mangas y sombras suaves.
  const MOODS = {   // sonrisa, boca abierta, cejas (preocupación), rubor (fiebre), sudor, edema palpebral, ojos entrecerrados, temblor, palidez
    neutro: [0, 0, 0, .1, 0, 0, 0, 0, 0], feliz: [1, .15, -.3, .2, 0, 0, .15, 0, 0], risa: [1, .6, -.4, .3, 0, 0, .5, 0, 0],
    preocupado: [-.3, 0, .8, .1, 0, 0, 0, 0, .1], enfermo: [-.6, 0, 1, .7, 1, 0, .25, 0, .25], fiebre: [-.5, .15, 1, 1, 1, 0, .35, .5, 0],
    dolor: [-.9, .25, 1.3, .4, .5, 0, .7, .2, .15], edema: [-.5, 0, 1, .5, .4, 1, .55, 0, .1], sorpresa: [0, .8, -1, .2, 0, 0, 0, 0, 0],
    triste: [-.7, 0, .9, 0, 0, 0, .3, 0, .15], cansado: [-.2, 0, .4, .1, 0, 0, .55, 0, .2], alivio: [.7, 0, -.2, .15, 0, 0, .35, 0, 0],
    atento: [.2, 0, -.5, .1, 0, 0, 0, 0, 0], serio: [-.15, 0, .35, .05, 0, 0, .1, 0, 0] };
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), m = v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f);
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => clamp(m(v), 0, 255).toString(16).padStart(2, '0')).join(''); };
  function ik(S0, T, L1, L2, side) {      // brazo de 2 segmentos: el codo se abre hacia afuera
    let dx = T[0] - S0[0], dy = T[1] - S0[1], d = Math.hypot(dx, dy); const dm = Math.min(d, L1 + L2 - 1); if (d > dm) { dx *= dm / d; dy *= dm / d; d = dm; }
    const a = Math.atan2(dy, dx), c = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), al = Math.acos(c) * side;
    const Ea = [S0[0] + L1 * Math.cos(a - al), S0[1] + L1 * Math.sin(a - al)], Eb = [S0[0] + L1 * Math.cos(a + al), S0[1] + L1 * Math.sin(a + al)];
    const ok = (P) => (P[0] - S0[0] * .55) * side > 0, lo = Ea[1] > Eb[1] ? Ea : Eb, hi = lo === Ea ? Eb : Ea;
    const E1 = ok(lo) ? lo : ok(hi) ? hi : ((Eb[0] - Ea[0]) * side > 0 ? Eb : Ea);   // codo abajo y hacia afuera, nunca cruzando el pecho
    return [E1, [S0[0] + dx, S0[1] + dy]];
  }
  function item(g, name) {
    const it = S('g', {}, g), inner = S('g', {}, it); it._in = inner;
    if (name === 'chorizo') { S('rect', { x: -14, y: -66, width: 28, height: 90, rx: 14, fill: '#A0343F' }, inner); S('rect', { x: -9, y: -60, width: 7, height: 76, rx: 4, fill: '#C95562', opacity: .8 }, inner);
      for (let k = 0; k < 4; k++) S('circle', { cx: 2 + (k % 2) * 6, cy: -48 + k * 18, r: 3.5, fill: '#E8C3A0', opacity: .8 }, inner); S('path', { d: 'M0,24 L0,36', stroke: '#6B4B2B', 'stroke-width': 4 }, inner); }
    if (name === 'termometro') { S('rect', { x: -6, y: -80, width: 12, height: 80, rx: 6, fill: '#fff', stroke: '#9AA7B0', 'stroke-width': 2 }, inner); S('circle', { cy: 0, r: 10, fill: '#E53935' }, inner); S('rect', { x: -2.5, y: -60, width: 5, height: 60, fill: '#E53935' }, inner); }
    if (name === 'pinza') S('path', { d: 'M0,0 L-8,-110 M0,0 L8,-110', stroke: '#8A8F96', 'stroke-width': 6, 'stroke-linecap': 'round' }, inner);
    if (name === 'plato') { S('ellipse', { cx: 0, cy: -10, rx: 60, ry: 16, fill: '#fff', stroke: '#C9C9C9', 'stroke-width': 3 }, inner); S('rect', { x: -36, y: -30, width: 72, height: 20, rx: 10, fill: '#A0343F' }, inner); }
    if (name === 'carpeta') { S('rect', { x: -48, y: -130, width: 96, height: 130, rx: 8, fill: '#C9A06A' }, inner); S('rect', { x: -40, y: -118, width: 80, height: 110, fill: '#fff' }, inner); for (let k = 0; k < 5; k++) S('rect', { x: -32, y: -104 + k * 18, width: k % 2 ? 44 : 62, height: 6, rx: 3, fill: '#9AA7B0' }, inner); S('rect', { x: -16, y: -136, width: 32, height: 14, rx: 4, fill: '#8A8F96' }, inner); }
    if (name === 'pastillas') { S('rect', { x: -22, y: -70, width: 44, height: 70, rx: 8, fill: '#F2F2F2', stroke: '#B0B8C0', 'stroke-width': 3 }, inner); S('rect', { x: -24, y: -84, width: 48, height: 18, rx: 5, fill: '#2E7D5B' }, inner); S('rect', { x: -22, y: -50, width: 44, height: 24, fill: '#7FB8E6' }, inner); }
    if (name === 'jeringa') { S('rect', { x: -9, y: -96, width: 18, height: 74, rx: 4, fill: '#EAF4FB', stroke: '#8FA8BA', 'stroke-width': 3 }, inner); S('rect', { x: -7, y: -60, width: 14, height: 36, fill: '#E57373' }, inner); S('path', { d: 'M0,-96 L0,-124', stroke: '#8A8F96', 'stroke-width': 3 }, inner); S('rect', { x: -14, y: -22, width: 28, height: 8, rx: 3, fill: '#8FA8BA' }, inner); }
    return it;
  }
  let DEFS = null;
  function person(parent, o) {
    const g = S('g', {}, parent), body = S('g', {}, g);
    const skin = o.skin || '#E8B48F', shirt = o.shirt || '#2F6FA8', pants = o.pants || '#3B3F55', hair = o.hair || '#3A2418', fem = o.sex === 'f', kid = o.kid;
    const coat = !!o.bata, top = coat ? '#F7F9FB' : shirt, longSl = o.mangas ? o.mangas === 'largas' : !!coat;
    const skinD = shade(skin, -.18), topD = shade(top, coat ? -.12 : -.25), topL = shade(top, .12), shoe = o.shoes || '#2B2B2B';
    S('ellipse', { cx: 0, cy: 0, rx: 120, ry: 20, fill: grad(DEFS, 'radialGradient', [[0, '#000', .28], [.7, '#000', .12], [1, '#000', 0]]) }, g);
    // piernas: muslo + pierna + zapato (rodilla articulada)
    const legs = [-1, 1].map(sd => { const lg = S('g', {}, body);
      return { sd, th: S('path', { fill: 'none', stroke: pants, 'stroke-width': 44, 'stroke-linecap': 'round' }, lg), sh: S('path', { fill: 'none', stroke: shade(pants, -.08), 'stroke-width': 40, 'stroke-linecap': 'round' }, lg),
        crease: S('path', { fill: 'none', stroke: shade(pants, -.3), 'stroke-width': 3, opacity: .5 }, lg),
        foot: S('path', { fill: shoe }, lg), sole: S('path', { fill: 'none', stroke: '#111', 'stroke-width': 5, 'stroke-linecap': 'round' }, lg) }; });
    const upper = S('g', {}, body);              // todo lo que respira: torso, brazos, cabeza
    const torso = S('g', {}, upper);
    const tFill = grad(DEFS, 'linearGradient', [[0, topL], [.55, top], [1, topD]], { x1: 0, y1: 0, x2: 1, y2: 0 });
    const hem = fem && !coat ? -200 : coat ? -150 : -228;
    S('path', { d: fem ? `M-86,-450 Q-96,-472 -66,-480 L66,-480 Q96,-472 86,-450 L104,${hem} Q0,${hem + 14} -104,${hem} Z` : `M-92,-450 Q-100,-472 -70,-480 L70,-480 Q100,-472 92,-450 L${coat ? 100 : 80},${hem} L${coat ? -100 : -80},${hem} Z`, fill: tFill, stroke: topD, 'stroke-width': 3 }, torso);
    // sombra del cuello sobre el pecho y pliegues
    S('ellipse', { cx: 0, cy: -472, rx: 34, ry: 12, fill: '#000', opacity: .12 }, torso);
    for (const [x0, y0, x1, y1] of [[-60, -300, -20, -290], [30, -330, 66, -318], [-50, -380, -18, -372]]) S('path', { d: `M${x0},${y0} Q${(x0 + x1) / 2},${y0 + 10} ${x1},${y1}`, fill: 'none', stroke: topD, 'stroke-width': 3, opacity: .45, 'stroke-linecap': 'round' }, torso);
    if (coat) {   // bata de médico: solapas, bolsillos, camisa y corbata debajo
      S('path', { d: 'M-34,-480 L0,-380 L34,-480 Z', fill: '#7FA7C9' }, torso); S('path', { d: 'M-8,-470 L8,-470 L12,-400 L0,-386 L-12,-400 Z', fill: '#3E5C8A' }, torso);
      S('path', { d: 'M-34,-480 L-4,-372 L-40,-410 Z M34,-480 L4,-372 L40,-410 Z', fill: '#E3E8EE', stroke: '#C5CED8', 'stroke-width': 2 }, torso);
      S('path', { d: 'M0,-372 L0,' + hem, stroke: '#C5CED8', 'stroke-width': 3 }, torso);
      S('rect', { x: -78, y: -300, width: 50, height: 46, rx: 6, fill: 'none', stroke: '#C5CED8', 'stroke-width': 3 }, torso); S('rect', { x: 30, y: -430, width: 40, height: 34, rx: 5, fill: 'none', stroke: '#C5CED8', 'stroke-width': 3 }, torso);
      S('path', { d: 'M42,-430 L42,-444 M54,-430 L54,-448', stroke: '#3E6FB0', 'stroke-width': 4 }, torso);
    } else if (fem) { S('path', { d: 'M-34,-480 Q0,-440 34,-480', fill: 'none', stroke: topD, 'stroke-width': 6 }, torso); S('path', { d: `M-96,${hem + 30} Q0,${hem + 42} 96,${hem + 30}`, fill: 'none', stroke: topD, 'stroke-width': 3, opacity: .5 }, torso); }
    else {        // cuello de camisa, botonera y cinturón
      S('path', { d: 'M-36,-482 L-6,-448 L-40,-440 Z M36,-482 L6,-448 L40,-440 Z', fill: topL, stroke: topD, 'stroke-width': 3, 'stroke-linejoin': 'round' }, torso);
      S('path', { d: `M0,-450 L0,${hem}`, stroke: topD, 'stroke-width': 3, opacity: .55 }, torso);
      for (let k = 0; k < (kid ? 2 : 4); k++) S('circle', { cx: 5, cy: -430 + k * 52, r: 4.5, fill: topL, stroke: topD, 'stroke-width': 2 }, torso);
      if (!kid) { S('rect', { x: -82, y: hem - 4, width: 164, height: 22, rx: 4, fill: '#3A2A20' }, torso); S('rect', { x: -14, y: hem - 6, width: 28, height: 26, rx: 4, fill: 'none', stroke: '#C9A24A', 'stroke-width': 4 }, torso); }
    }
    const neck = S('g', {}, upper); S('rect', { x: -20, y: -510, width: 40, height: 40, fill: skin }, neck); S('path', { d: 'M-20,-506 Q0,-490 20,-506 L20,-492 Q0,-478 -20,-492 Z', fill: skinD, opacity: .6 }, neck);
    const arms = {}; for (const side of [1, -1]) { const a = S('g', {}, upper);
      arms[side] = { skinUp: S('path', { fill: 'none', stroke: skin, 'stroke-width': 32, 'stroke-linecap': 'round' }, a), fo: S('path', { fill: 'none', stroke: longSl ? top : skin, 'stroke-width': longSl ? 36 : 31, 'stroke-linecap': 'round' }, a),
        up: S('path', { fill: 'none', stroke: top, 'stroke-width': 42, 'stroke-linecap': 'round' }, a), upSh: S('path', { fill: 'none', stroke: topD, 'stroke-width': 10, 'stroke-linecap': 'round', opacity: .35 }, a),
        cuff: S('path', { fill: 'none', stroke: topD, 'stroke-width': longSl ? 38 : 44, 'stroke-linecap': 'butt' }, a),
        thumb: S('ellipse', { rx: 7, ry: 11, fill: skinD }, a), finger: S('path', { fill: 'none', stroke: skin, 'stroke-width': 11, 'stroke-linecap': 'round', opacity: 0 }, a), hand: S('circle', { r: 21, fill: skin }, a), it: null, g: a }; }
    const head = S('g', {}, upper);
    const ears = [-1, 1].map(sd => { const e = S('g', {}, head); S('circle', { cx: sd * 78, cy: -578, r: 17, fill: skin }, e); S('circle', { cx: sd * 80, cy: -578, r: 8, fill: skinD, opacity: .5 }, e); return e; });
    S('circle', { cx: 0, cy: -582, r: 82, fill: grad(DEFS, 'radialGradient', [[0, shade(skin, .08)], [.75, skin], [1, skinD]], { cx: .42, cy: .4, r: .65 }) }, head);
    const hairG = S('g', {}, head);
    S('path', { d: fem ? 'M-86,-570 C-100,-700 100,-700 86,-570 L92,-470 L60,-470 L62,-600 C30,-628 -30,-628 -62,-600 L-60,-470 L-92,-470 Z' : 'M-84,-592 C-90,-688 90,-688 84,-592 C76,-636 -70,-648 -84,-592 Z', fill: hair }, hairG);
    S('path', { d: fem ? 'M-40,-650 Q0,-672 50,-648' : 'M-50,-640 Q0,-664 54,-640', fill: 'none', stroke: shade(hair, .3), 'stroke-width': 6, opacity: .6, 'stroke-linecap': 'round' }, hairG);
    const face = S('g', {}, head);           // rasgos: se desplazan al girar la cabeza
    const pal = S('circle', { cx: 0, cy: -582, r: 82, fill: '#B9D3C2', opacity: 0 }, head);
    const cheeks = [-1, 1].map(sd => S('circle', { cx: sd * 48, cy: -552, r: 17, fill: '#F0605E', opacity: 0 }, face));
    const eyeW = [-1, 1].map(sd => S('ellipse', { cx: sd * 30, cy: -590, rx: 14, ry: 16, fill: '#fff' }, face));
    const eyes = [-1, 1].map(sd => S('circle', { cx: sd * 30, cy: -588, r: 10, fill: '#2A1A14' }, face));
    const glint = [-1, 1].map(sd => S('circle', { cx: sd * 30 + 4, cy: -593, r: 3.5, fill: '#fff' }, face));
    const lids = [-1, 1].map(() => S('path', { fill: shade(skin, -.04) }, face)), lash = [-1, 1].map(() => S('path', { fill: 'none', stroke: '#3A2418', 'stroke-width': 4, 'stroke-linecap': 'round' }, face));
    const puff = [-1, 1].map(sd => S('ellipse', { cx: sd * 30, cy: -600, rx: 25, ry: 13, fill: '#E9908F', opacity: 0 }, face));
    const bags = [-1, 1].map(sd => S('ellipse', { cx: sd * 30, cy: -572, rx: 22, ry: 9, fill: '#E39A95', opacity: 0 }, face));
    const brows = [-1, 1].map(() => S('path', { fill: 'none', stroke: shade(hair, -.2), 'stroke-width': 10, 'stroke-linecap': 'round' }, face));
    S('path', { d: 'M2,-586 Q12,-560 -4,-554', fill: 'none', stroke: skinD, 'stroke-width': 5, 'stroke-linecap': 'round' }, face);
    const mouth = S('path', { fill: '#6E2128', stroke: '#4A1418', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, face);
    const teeth = S('path', { fill: '#fff', opacity: 0 }, face), tongue = S('ellipse', { rx: 13, ry: 6, fill: '#E2747A', opacity: 0 }, face);
    const sweat = [[-62, -640], [70, -612]].map(([x, y]) => S('path', { d: `M${x},${y} q-9,16 0,22 q9,-6 0,-22 Z`, fill: '#8FD0F2', stroke: '#4FA6D6', 'stroke-width': 2, opacity: 0 }, head));
    const sc = (o.scale || 1), TH = 120, SH = 118, HIP = -236;
    let moodV = MOODS.neutro.slice(), lastMood = 'neutro', moodT = -9, fromV = moodV;
    return {
      g, update(t, st) {
        if (st.mood !== lastMood) { fromV = moodV.slice(); lastMood = st.mood; moodT = st.moodT; }
        const k = E.inout(clamp((t - moodT) / .6)); moodV = fromV.map((v, i) => lerp(v, (MOODS[st.mood] || MOODS.neutro)[i], k));
        const [sm, op, br, bl, sw, ed, sq, sh, pa] = moodV;
        const W = st.walk || 0, dir = st.dir || 1, ph = st.phase || 0;
        const per = lerp(3.8, 1.9, clamp(Math.max(sw, bl * .8, sh))), breath = Math.sin(2 * Math.PI * t / per), bLift = 5 * breath;
        const jit = sh * 3.5 * Math.sin(t * 47), bob = -W * 9 * Math.abs(Math.cos(ph)) + (1 - W) * 1.5 * Math.sin(t * 2.2);
        let look = clamp(lerp(st.look || 0, dir * .75, W), -1, 1), lean = W * 3 * dir, tilt = 0, hands, hold = st.hold;
        const SR = [92, -455], SL = [-92, -455], at0 = t - (st.actT ?? 0);
        const mouthP = [look * 24, -536];
        const cyc = (per) => (1 - Math.cos(2 * Math.PI * t / per)) / 2;
        const swing = W * 46 * Math.sin(ph), rest = (sd) => [sd * (112 + 4 * Math.sin(t * 1.3 + (sd < 0))) - sd * swing, -245 - W * 10 * Math.abs(Math.sin(ph))];   // brazos opuestos a las piernas
        let eatC = 0, bites = 0, elb = null;   // elb: codo forzado [x, y, peso] (brazo en escorzo hacia la cámara)
        switch (st.action) {
          case 'comer': { eatC = E.inout(cyc(3.4)); bites = Math.floor((at0 + 1.7) / 3.4);
            hands = [[lerp(128, mouthP[0] + 70, eatC), lerp(-300, mouthP[1] + 6, eatC)], [-112, -245]]; hold = hold || 'chorizo'; tilt = -3 * eatC; elb = [126, -392, eatC]; break; }
          case 'cocinar': hands = [[200 + 25 * Math.sin(t * 2.6), -350 + 12 * Math.sin(t * 5.2)], [-118, -250]]; hold = hold || 'pinza'; look = Math.max(look, .35); tilt = 4; break;
          case 'saludar': hands = [[175 + 22 * Math.sin(t * 8), -650], [-112, -245]]; tilt = 3 * Math.sin(t * 4); break;
          case 'reir': hands = [[70, -300], [-70, -300]]; lean = 3 * Math.sin(t * 7); tilt = -6 + 3 * Math.sin(t * 7); break;
          case 'abdomen': hands = [[50, -290], [-40, -320]]; lean = 7; tilt = 6; break;
          case 'ojos': hands = [[74, -566], [-112, -245]]; tilt = 5; break;                 // toca el párpado hinchado sin taparlo
          case 'mandibula': hands = [[64, -528], [-112, -245]]; tilt = 6; elb = [124, -396, 1]; break;
          case 'mialgia': hands = [[118, -240], [80, -405]]; lean = 4; tilt = 5; break;
          case 'termometro': hands = [[46, -532], [-112, -245]]; hold = 'termometro'; break;
          case 'escalofrio': hands = [[-60, -400], [60, -400]]; tilt = -2; break;
          case 'caderas': hands = [[82, -268], [-82, -268]]; tilt = -3; break;                 // manos en la cintura, codos afuera
          case 'mostrar': hands = [[200, -470], [-112, -245]]; break;
          case 'senalar': case 'señalar': hands = [[236, -470], [-112, -245]]; look = Math.max(look, .45); break;
          case 'asentir': hands = [rest(1), rest(-1)]; tilt = 0; break;
          case 'explicar': hands = [[150 + 22 * Math.sin(t * 2.4), -350 + 18 * Math.sin(t * 3.1)], [-104, -300]]; tilt = 3 * Math.sin(t * 1.6); break;   // mano abierta que acompaña la explicación
          case 'tomar': hands = [[60, -520], [-112, -245]]; hold = hold || 'pastillas'; tilt = -6; elb = [122, -398, 1]; break;   // lleva algo a la boca (pastilla, vaso)
          case 'abrazar': hands = [[-40, -380], [40, -360]]; tilt = 5; break;
          case 'estirarse': hands = [[150, -720], [-150, -720]]; tilt = -4 * Math.sin(t * 1.5); lean = 0; break;
          default: hands = [rest(1), rest(-1)];
        }
        const nod = st.action === 'asentir' ? 7 * Math.sin(t * 6) : 0;
        // piernas
        for (const L of legs) { const s2 = L.sd * dir, a1 = W * 26 * Math.sin(ph) * s2 * (Math.PI / 180), knee = W * 50 * Math.max(0, Math.cos(ph) * L.sd) * (Math.PI / 180);
          const hx = L.sd * 27, H0 = [hx, HIP], K = [hx + TH * Math.sin(a1) * dir, HIP + TH * Math.cos(a1)], a2 = a1 - knee, A = [K[0] + SH * Math.sin(a2) * dir, K[1] + SH * Math.cos(a2)];
          L.th.setAttribute('d', `M${H0[0]},${H0[1]} L${K[0].toFixed(1)},${K[1].toFixed(1)}`); L.sh.setAttribute('d', `M${K[0].toFixed(1)},${K[1].toFixed(1)} L${A[0].toFixed(1)},${A[1].toFixed(1)}`);
          L.crease.setAttribute('d', `M${(K[0] - 8).toFixed(1)},${(K[1] - 6).toFixed(1)} q8,8 16,0`);
          const fd = lerp(L.sd, dir, W), fx = A[0], fy = A[1] + 4;    // el zapato apunta hacia afuera de pie, hacia adelante al caminar
          L.foot.setAttribute('d', `M${(fx - 24 * Math.sign(fd || 1)).toFixed(1)},${fy} Q${fx},${fy - 26} ${(fx + 44 * fd).toFixed(1)},${(fy - 6).toFixed(1)} Q${(fx + 50 * fd).toFixed(1)},${fy + 6} ${(fx + 30 * fd).toFixed(1)},${fy + 8} L${(fx - 24 * Math.sign(fd || 1)).toFixed(1)},${fy + 8} Z`);
          L.sole.setAttribute('d', `M${(fx - 24 * Math.sign(fd || 1)).toFixed(1)},${fy + 8} L${(fx + 34 * fd).toFixed(1)},${fy + 8}`); }
        // brazos (los hombros suben con la respiración)
        for (const [side, Sx0, T] of [[1, SR, hands[0]], [-1, SL, hands[1]]]) {
          const Sx = [Sx0[0], Sx0[1] - bLift * .6]; let [E1, H] = ik(Sx, [T[0], T[1] - (st.action ? 0 : bLift * .3)], 128, 120, side === 1 ? 1 : -1), A = arms[side];
          if (side === 1 && elb) E1 = [lerp(E1[0], elb[0], elb[2]), lerp(E1[1], elb[1] - bLift * .5, elb[2])];
          const f = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`, mid = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
          A.skinUp.setAttribute('d', `M${f(Sx)} L${f(E1)}`); A.fo.setAttribute('d', `M${f(E1)} L${f(H)}`);
          const sl = longSl ? E1 : mid(Sx, E1, .62); A.up.setAttribute('d', `M${f(Sx)} L${f(sl)}`); A.upSh.setAttribute('d', `M${f(mid(Sx, sl, .3))} L${f(sl)}`);
          const c0 = longSl ? mid(E1, H, .78) : mid(Sx, E1, .55), c1 = longSl ? mid(E1, H, .86) : sl; A.cuff.setAttribute('d', `M${f(c0)} L${f(c1)}`);
          A.hand.setAttribute('cx', H[0].toFixed(1)); A.hand.setAttribute('cy', H[1].toFixed(1));
          const pointing = side === 1 && (st.action === 'senalar' || st.action === 'señalar'), fa0 = Math.atan2(H[1] - E1[1], H[0] - E1[0]);
          A.finger.setAttribute('opacity', pointing ? 1 : 0); if (pointing) A.finger.setAttribute('d', `M${f(H)} L${(H[0] + 42 * Math.cos(fa0)).toFixed(1)},${(H[1] + 42 * Math.sin(fa0)).toFixed(1)}`);
          const fa = Math.atan2(H[1] - E1[1], H[0] - E1[0]); A.thumb.setAttribute('cx', (H[0] + 14 * Math.cos(fa - side * 1.4)).toFixed(1)); A.thumb.setAttribute('cy', (H[1] + 14 * Math.sin(fa - side * 1.4)).toFixed(1));
          A.thumb.setAttribute('transform', `rotate(${(fa * 57.3).toFixed(1)} ${A.thumb.getAttribute('cx')} ${A.thumb.getAttribute('cy')})`);
          const front = H[1] < -470;                            // mano en la cara: el brazo pasa delante de la cabeza
          if (front !== A.front) { if (front) upper.appendChild(A.g); else upper.insertBefore(A.g, head); A.front = front; }
          const want = side === 1 ? hold : st.holdL;
          if (A.itName !== want) { if (A.it) A.it.remove(); A.it = want ? item(A.g, want) : null; A.itName = want; }
          if (A.it) { let ang = fa * 57.3 + 90;
            if (side === 1 && st.action === 'comer') { const d = ((-90 - ang) % 360 + 540) % 360 - 180; ang += d * eatC; }          // el chorizo apunta a la boca
            if (side === 1 && st.action === 'tomar') ang = lerp(ang, -60, 1);
            A.it.setAttribute('transform', `translate(${H[0].toFixed(1)},${H[1].toFixed(1)}) rotate(${ang.toFixed(1)})`);
            A.it._in.setAttribute('transform', want === 'chorizo' && st.action === 'comer' ? `scale(1,${Math.max(.45, 1 - .14 * bites).toFixed(3)})` : ''); }
        }
        // cara: giro, parpadeo con párpado, cejas, boca con dientes/lengua
        const lx = look * 24; face.setAttribute('transform', `translate(${lx.toFixed(1)},0)`); hairG.setAttribute('transform', `translate(${(look * 7).toFixed(1)},0)`);
        ears[0].setAttribute('opacity', (1 - clamp(-look * 1.2)).toFixed(2)); ears[1].setAttribute('opacity', (1 - clamp(look * 1.2)).toFixed(2));
        ears[0].setAttribute('transform', `translate(${(look * 10).toFixed(1)},0)`); ears[1].setAttribute('transform', `translate(${(look * 10).toFixed(1)},0)`);
        const bp = (t + (o.x || 0) * .0013) % 4.1, blink = bp < .07 ? bp / .07 : bp < .16 ? 1 : bp < .24 ? 1 - (bp - .16) / .08 : 0;
        const close = clamp(Math.max(blink, .55 * sq + .4 * ed, eatC > .85 ? .35 : 0));
        lids.forEach((l, i) => { const sd = i ? 1 : -1, cx = sd * 30, yb = lerp(-607, -574, close), sag = lerp(-4, 6, close);   // párpado que baja (parpadeo, ojos entrecerrados)
          l.setAttribute('d', `M${cx - 16},${yb.toFixed(1)} Q${cx},${(yb + sag).toFixed(1)} ${cx + 16},${yb.toFixed(1)} L${cx + 16},-606 Q${cx},-618 ${cx - 16},-606 Z`);
          lash[i].setAttribute('d', `M${cx - 16},${yb.toFixed(1)} Q${cx},${(yb + sag).toFixed(1)} ${cx + 16},${yb.toFixed(1)}`); lash[i].setAttribute('opacity', clamp((close - .12) * 4).toFixed(2)); });
        eyes.forEach(e => e.setAttribute('cx', (+e.getAttribute('cx') > 0 ? 30 : -30) + look * 5)); glint.forEach((gl, i) => gl.setAttribute('cx', (i ? 34 : -26) + look * 5));
        puff.forEach(b => b.setAttribute('opacity', (ed * .95).toFixed(2))); bags.forEach(b => b.setAttribute('opacity', (ed * .85).toFixed(2)));
        cheeks.forEach(c => c.setAttribute('opacity', (bl * .55).toFixed(2)));
        sweat.forEach((s, i) => s.setAttribute('opacity', (sw * (.5 + .5 * Math.sin(t * 2 + i))).toFixed(2)));
        pal.setAttribute('opacity', (pa * .5).toFixed(2));
        brows.forEach((b, i) => { const sd = i ? 1 : -1, x0 = sd * 12, x1 = sd * 50, up = Math.max(0, -br) * 14, wo = Math.max(0, br), yi = -618 - up - 14 * wo, yo = -620 - up + 7 * wo;
          b.setAttribute('d', `M${x0},${yi.toFixed(1)} Q${sd * 31},${(Math.min(yi, yo) - 9).toFixed(1)} ${x1},${yo.toFixed(1)}`); });
        const chew = st.action === 'comer' ? (.6 * clamp((eatC - .8) / .2)) + (eatC < .6 && at0 > 1 ? .35 * Math.max(0, Math.sin(t * 13)) : 0) : 0, O = clamp(op + chew), smile = sm;
        const y0 = -534, w = 30 - 6 * O * (smile < .3);
        mouth.setAttribute('d', `M${-w},${y0 - 7 * smile} Q0,${y0 + 28 * smile + 24 * O} ${w},${y0 - 7 * smile} Q0,${y0 + 26 * smile + 4 * O - 6} ${-w},${y0 - 7 * smile} Z`);
        teeth.setAttribute('d', `M${-w + 6},${y0 - 6 * smile + 1} Q0,${y0 + 8 * smile + 4} ${w - 6},${y0 - 6 * smile + 1} L${w - 8},${y0 - 6 * smile + 6} Q0,${y0 + 8 * smile + 10} ${-w + 8},${y0 - 6 * smile + 6} Z`);
        teeth.setAttribute('opacity', clamp((O - .1) * 4) * clamp(smile * 1.5 + .2)); tongue.setAttribute('cx', 0); tongue.setAttribute('cy', (y0 + 10.5 * smile + 12 * O - 5).toFixed(1)); tongue.setAttribute('opacity', clamp((O - .35) * 3).toFixed(2));
        // cuerpo
        torso.setAttribute('transform', `translate(0,${(-HIP).toFixed(0)}) scale(${(1 + .012 * breath).toFixed(4)},${(1 + .02 * breath).toFixed(4)}) translate(0,${HIP})`);
        head.setAttribute('transform', `translate(0,${(-bLift * .7).toFixed(1)}) rotate(${(tilt + nod).toFixed(2)} 0 -500)`);
        neck.setAttribute('transform', `translate(0,${(-bLift * .5).toFixed(1)})`);
        upper.setAttribute('transform', `rotate(${lean.toFixed(2)} 0 ${HIP})`);
        body.setAttribute('transform', `translate(${jit.toFixed(1)},${bob.toFixed(1)})${kid ? ' scale(.72)' : ''}`);
        g.setAttribute('transform', `translate(${st.x.toFixed(1)},${(st.y || GY).toFixed(1)}) scale(${(st.flip ? -sc : sc).toFixed(3)},${sc.toFixed(3)})`);
      }
    };
  }

  // ------------------------------------------------------------------ utilería
  const PROP = {};
  PROP.parrilla = (g, p, d, R) => {
    const x = p.x || 1300, y = GY;
    S('rect', { x: x - 170, y: y - 260, width: 16, height: 260, fill: '#444' }, g); S('rect', { x: x + 154, y: y - 260, width: 16, height: 260, fill: '#444' }, g);
    S('path', { d: `M${x - 210},${y - 300} L${x + 210},${y - 300} L${x + 180},${y - 220} L${x - 180},${y - 220} Z`, fill: '#2F2F33' }, g);
    const coal = S('rect', { x: x - 180, y: y - 300, width: 360, height: 30, rx: 10, fill: grad(d, 'linearGradient', [[0, '#FFB347'], [1, '#E2471F']]) }, g);
    for (let k = 0; k < 9; k++) S('path', { d: `M${x - 190 + k * 47},${y - 305} L${x - 190 + k * 47},${y - 300}`, stroke: '#777', 'stroke-width': 4 }, g);
    S('path', { d: `M${x - 200},${y - 306} L${x + 200},${y - 306}`, stroke: '#888', 'stroke-width': 6 }, g);
    const saus = []; for (let k = 0; k < 4; k++) { const sg = S('g', {}, g); S('rect', { x: -55, y: -16, width: 110, height: 32, rx: 16, fill: '#A6343F' }, sg); S('rect', { x: -45, y: -12, width: 90, height: 8, rx: 4, fill: '#C9545E', opacity: .7 }, sg); saus.push({ sg, x: x - 135 + k * 90, y: y - 324 }); }
    const smoke = []; for (let i = 0; i < 14; i++) smoke.push({ c: S('circle', { fill: '#E9E6E3' }, g), ph: R(), dx: R() * 300 - 150 });
    return (t) => { coal.setAttribute('opacity', (.8 + .2 * Math.sin(t * 9) * Math.sin(t * 5.3)).toFixed(2));
      saus.forEach((s, i) => s.sg.setAttribute('transform', `translate(${s.x},${s.y + 2 * Math.sin(t * 14 + i)})`));
      smoke.forEach(s => { const ph = (t * .25 + s.ph) % 1; s.c.setAttribute('cx', x + s.dx * .4 + s.dx * ph * .6 + 30 * Math.sin(t + s.ph * 6)); s.c.setAttribute('cy', y - 330 - ph * 520); s.c.setAttribute('r', 18 + ph * 60); s.c.setAttribute('opacity', (.55 * (1 - ph)).toFixed(2)); }); };
  };
  PROP.mesa = (g, p) => { const x = p.x || 500, y = GY - 250, w = p.w || 520;
    S('rect', { x: x - w / 2 + 30, y, width: 20, height: 250, fill: '#8B6A4E' }, g); S('rect', { x: x + w / 2 - 50, y, width: 20, height: 250, fill: '#8B6A4E' }, g);
    S('rect', { x: x - w / 2, y: y - 22, width: w, height: 30, rx: 8, fill: '#B5855A' }, g); S('rect', { x: x - w / 2 - 10, y: y - 30, width: w + 20, height: 16, rx: 6, fill: '#E9E2D6' }, g);
    for (let k = 0; k < 3; k++) { const px = x - w / 3 + k * w / 3; S('ellipse', { cx: px, cy: y - 34, rx: 56, ry: 14, fill: '#fff', stroke: '#CCC', 'stroke-width': 3 }, g); S('rect', { x: px - 34, y: y - 52, width: 68, height: 20, rx: 10, fill: '#A0343F' }, g); }
    S('rect', { x: x + w / 2 - 80, y: y - 110, width: 36, height: 80, rx: 8, fill: '#E9B949', opacity: .85 }, g); };
  PROP.icono = (g, p) => { const n = S('g', { transform: `translate(${p.x - (p.size || 300) / 2},${(p.y || GY) - (p.size || 300)})` }, g); n.innerHTML = (p.svg || '').replace('<svg', `<svg width="${p.size || 300}" height="${p.size || 300}" fill="${p.color || '#4A3426'}"`); if (p.flip) n.setAttribute('transform', n.getAttribute('transform') + ` translate(${p.size || 300},0) scale(-1,1)`); };
  PROP.termometro = (g, p, d) => { const x = p.x || 1500, y = p.y || 300, H = 420, g2 = S('g', {}, g);
    S('rect', { x: x - 40, y: y - 20, width: 80, height: H + 40, rx: 40, fill: '#fff', stroke: '#9AA7B0', 'stroke-width': 4 }, g2); S('circle', { cx: x, cy: y + H + 30, r: 58, fill: '#E53935', stroke: '#fff', 'stroke-width': 8 }, g2);
    const m = S('rect', { x: x - 14, width: 28, rx: 14, fill: '#E53935' }, g2);
    for (let k = 0; k <= 8; k++) S('path', { d: `M${x + 22},${y + 20 + k * H / 8} l20,0`, stroke: '#9AA7B0', 'stroke-width': 3 }, g2);
    const tx = S('text', { x: x + 70, y: y + 60, 'font-family': 'Montserrat', 'font-weight': 900, 'font-size': 84, fill: '#E53935' }, g2);
    const v0 = p.from ?? 36.5, v1 = p.to ?? 39.5;
    return (t) => { const k = E.inout(P(t, p.t ?? 0, 3)), v = lerp(v0, v1, k), h = H * clamp((v - (p.min ?? 35)) / ((p.max ?? 41) - (p.min ?? 35))); m.setAttribute('y', y + H + 10 - h); m.setAttribute('height', h + 20); tx.textContent = v.toFixed(1).replace('.', ',') + ' °C'; };
  };
  PROP.calendario = (g, p) => { const x = p.x || 960, y = p.y || 420, g2 = S('g', {}, g);
    S('rect', { x: x - 180, y: y - 200, width: 360, height: 400, rx: 26, fill: '#fff', stroke: '#D0C6BC', 'stroke-width': 4 }, g2); S('rect', { x: x - 180, y: y - 200, width: 360, height: 100, rx: 26, fill: '#C62828' }, g2);
    S('rect', { x: x - 180, y: y - 130, width: 360, height: 30, fill: '#C62828' }, g2);
    const lab = S('text', { x, y: y - 135, 'text-anchor': 'middle', 'font-family': 'Montserrat', 'font-weight': 800, 'font-size': 40, fill: '#fff' }, g2); lab.textContent = p.label || 'DÍA';
    const num = S('text', { x, y: y + 130, 'text-anchor': 'middle', 'font-family': 'Montserrat', 'font-weight': 900, 'font-size': 200, fill: '#2A1418' }, g2);
    const d0 = p.from ?? 1, d1 = p.to ?? 10;
    return (t) => { const k = P(t, p.t ?? 0, p.dur || 3), n = Math.round(lerp(d0, d1, E.inout(k))); num.textContent = n; g2.setAttribute('transform', `rotate(${(-3 + 2 * Math.sin(t)).toFixed(2)} ${x} ${y})`); };
  };
  PROP.texto = (g, p) => { const tx = S('text', { x: p.x || 960, y: p.y || 540, 'text-anchor': 'middle', 'font-family': 'Montserrat', 'font-weight': 900, 'font-size': p.size || 110, fill: p.color || '#fff', 'letter-spacing': -2 }, g); tx.textContent = p.text || '';
    return (t) => { const k = E.out(P(t, p.t ?? 0, 1)); tx.setAttribute('opacity', k); tx.setAttribute('transform', `translate(0,${(1 - k) * 40})`); }; };
  // corte del alimento: el plano de impacto que revela las larvas enquistadas
  PROP.corte = (g, p, d, R) => {
    const x = p.x || 960, y = p.y || 540, r = p.r || 330, g2 = S('g', {}, g);
    const glow = S('circle', { cx: x, cy: y, r: r + 60, fill: grad(d, 'radialGradient', [[.6, '#FF5A5A', .5], [1, '#FF5A5A', 0]]) }, g2);
    S('circle', { cx: x, cy: y, r: r + 18, fill: '#7A1F2E' }, g2);
    S('circle', { cx: x, cy: y, r, fill: grad(d, 'radialGradient', [[0, '#D9707A'], [1, '#A33A47']]) }, g2);
    for (let i = 0; i < 70; i++) { const a = R() * 6.28, rr = Math.sqrt(R()) * r * .92; S('ellipse', { cx: x + rr * Math.cos(a), cy: y + rr * Math.sin(a), rx: 10 + R() * 18, ry: 6 + R() * 10, fill: R() > .5 ? '#F2D6C4' : '#8E2F3B', opacity: .75, transform: `rotate(${R() * 180} ${x + rr * Math.cos(a)} ${y + rr * Math.sin(a)})` }, g2); }
    const cysts = [[-120, -80], [110, -110], [-30, 120], [160, 90], [-190, 60]].map(([dx, dy], i) => { const cg = S('g', { opacity: 0 }, g2);
      S('path', { d: `M${x + dx - 62},${y + dy} C${x + dx - 45},${y + dy - 38} ${x + dx + 45},${y + dy - 38} ${x + dx + 62},${y + dy} C${x + dx + 45},${y + dy + 38} ${x + dx - 45},${y + dy + 38} ${x + dx - 62},${y + dy} Z`, fill: '#F6E1B6', stroke: '#B07F2A', 'stroke-width': 5 }, cg);
      return { cg, w: new Worm(cg, { w: 6 }), cx: x + dx, cy: y + dy, i }; });
    const scan = S('rect', { x: x - r - 20, width: 2 * r + 40, height: 26, fill: '#9EF3FF', opacity: 0 }, g2);
    return (t) => { const t0 = p.t ?? 0, k = P(t, t0 + .6, 2.4);
      glow.setAttribute('opacity', (k * (.6 + .4 * Math.sin(t * 4))).toFixed(2));
      scan.setAttribute('y', y - r + k * 2 * r - 13); scan.setAttribute('opacity', k > 0 && k < 1 ? .7 : 0);
      cysts.forEach(c => { const kc = P(t, t0 + .8 + c.i * .35, .5); c.cg.setAttribute('opacity', kc); c.w.set(spiralPts(c.cx, c.cy, 30, 2.3, t * 1.5 + c.i, 30), 1, 6); });
      g2.setAttribute('transform', `translate(${x},${y}) scale(${lerp(.6, 1, E.back(P(t, t0, .7))).toFixed(3)}) translate(${-x},${-y})`); };
  };

  // ------------------------------------------------------------------ escenario "historia"
  // opts.shots = [{ t, bg, caption, label, actors: [{x, sex, shirt, ..., acts: [{t, action, mood, x, hold}]}], props: [{type, t, ...}], push: [z0, z1], fx: "impacto" }]
  ILL.historia = (svg, o) => {
    UID = 0; const defs = S('defs', {}, svg); DEFS = defs; const R = rng(91), shots = o.shots || [];
    const built = shots.map((sh, i) => {
      const g = S('g', { opacity: 0 }, svg), w = S('g', {}, g), ups = [];
      const f = BG[sh.bg || 'patio']; if (f) { const u = f(S('g', {}, w), defs, R); if (u) ups.push(u); }
      const back = S('g', {}, w), front = S('g', {}, w);
      for (const p of sh.props || []) { const f2 = PROP[p.type]; if (f2) { const u = f2(p.front ? front : back, p, defs, R); if (u) ups.push(u); } }
      const actors = (sh.actors || []).map(a => ({ a, P: person(back, a) }));
      const flash = S('rect', { width: 1920, height: 1080, fill: '#fff', opacity: 0 }, g);
      let cap = null; if (sh.caption) { cap = S('g', { opacity: 0 }, g); const bx = S('rect', { x: 60, y: 60, height: sh.label ? 120 : 84, rx: 18, fill: 'rgba(20,6,10,.78)' }, cap);
        let yy = 116; if (sh.label) { const l = S('text', { x: 92, y: 104, 'font-family': 'Poppins', 'font-weight': 700, 'font-size': 24, fill: '#FFD166', 'letter-spacing': 3 }, cap); l.textContent = sh.label.toUpperCase(); yy = 152; }
        const tx = S('text', { x: 92, y: yy, 'font-family': 'Montserrat', 'font-weight': 800, 'font-size': 40, fill: '#fff' }, cap); tx.textContent = sh.caption; cap._bx = bx; cap._tx = tx; }
      return { sh, g, w, ups, actors, flash, cap, t0: sh.t, t1: i + 1 < shots.length ? shots[i + 1].t : 1e9 };
    });
    function stateOf(a, t) {   // estado del actor en t: acción, ánimo, mirada y desplazamiento (camina solo al cambiar x)
      const st = { action: 'idle', mood: 'neutro', x: a.x || 960, y: a.y, flip: a.flip, hold: a.hold, holdL: a.holdL, moodT: -9, actT: 0, look: a.look || 0, walk: 0, dir: 1, phase: 0 };
      let x0 = st.x, x1 = st.x, xt = -99, xd = 1, lk0 = st.look, lk1 = st.look, lkT = -99;
      for (const e of a.acts || []) { if (e.t > t) break;
        if (e.x !== undefined) { const cur = lerp(x0, x1, E.inout(clamp((e.t - xt) / xd))); x0 = cur; x1 = e.x; xt = e.t; xd = Math.max(1.2, Math.abs(x1 - x0) / 260); }
        if (e.look !== undefined) { lk0 = lerp(lk0, lk1, E.inout(clamp((e.t - lkT) / .5))); lk1 = e.look; lkT = e.t; }
        if (e.mood && e.mood !== st.mood) { st.mood = e.mood; st.moodT = e.t; }
        if (e.action && e.action !== st.action) { st.action = e.action; st.actT = e.t; }
        if ('hold' in e) st.hold = e.hold; if ('holdL' in e) st.holdL = e.holdL; if ('flip' in e) st.flip = e.flip; }
      const u = clamp((t - xt) / xd); st.x = lerp(x0, x1, E.inout(u)); st.look = lerp(lk0, lk1, E.inout(clamp((t - lkT) / .5)));
      if (Math.abs(x1 - x0) > 4 && u > 0 && u < 1) { st.walk = Math.pow(Math.sin(Math.PI * u), .5); st.dir = Math.sign(x1 - x0) * (st.flip ? -1 : 1); }
      st.phase = 2 * Math.PI * st.x / 240 * (st.flip ? -1 : 1); return st; }
    return (t) => {
      for (const b of built) {
        const vis = Math.min(P(t, b.t0, .45), 1 - P(t, b.t1, .45));
        b.g.setAttribute('opacity', vis.toFixed(3)); if (vis <= 0) continue;
        const lt = t - b.t0, dur = Math.min(10, b.t1 - b.t0), [z0, z1] = b.sh.push || [1, 1.07], z = lerp(z0, z1, clamp(lt / dur));
        const shake = b.sh.fx === 'impacto' ? 14 * Math.exp(-lt * 3) * Math.sin(lt * 60) : 0, fx = b.sh.focus || [960, 540];
        b.w.setAttribute('transform', `translate(${fx[0] + shake},${fx[1]}) scale(${z.toFixed(4)}) translate(${-fx[0]},${-fx[1]})`);
        b.ups.forEach(u => u(t)); b.actors.forEach(x => x.P.update(t, stateOf(x.a, t)));
        b.flash.setAttribute('opacity', b.sh.fx === 'impacto' ? (1 - P(t, b.t0, .5)).toFixed(3) : 0);
        if (b.cap && !b.cap._w) { const w = b.cap._tx.getComputedTextLength(); if (w > 10) { b.cap._w = w; b.cap._bx.setAttribute('width', Math.max(w, b.sh.label ? b.sh.label.length * 18 : 0) + 64); } }
        if (b.cap) b.cap.setAttribute('opacity', Math.min(P(t, b.t0 + .4, .5), 1 - P(t, b.t1 - .3, .3)).toFixed(3));
      }
    };
  };
});
