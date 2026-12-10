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
  BG.oscuro = (g, d, R) => {
    S('rect', { width: 1920, height: 1080, fill: grad(d, 'radialGradient', [[0, '#4A1620'], [1, '#0E0306']]) }, g);
    const dust = []; for (let i = 0; i < 60; i++) dust.push({ c: S('circle', { r: 1 + R() * 3, fill: '#F5C9A8', opacity: .3 }, g), x: R() * 1920, y: R() * 1080, sp: 5 + R() * 20 });
    return (t) => dust.forEach(p => { p.c.setAttribute('cx', p.x + 20 * Math.sin(t * .3 + p.y)); p.c.setAttribute('cy', ((p.y - p.sp * t) % 1080 + 1080) % 1080); });
  };

  // ------------------------------------------------------------------ personaje articulado
  const MOODS = {   // sonrisa, boca abierta, cejas (preocupación), rubor (fiebre), sudor, edema palpebral, ojos entrecerrados, temblor, palidez
    neutro: [0, 0, 0, .1, 0, 0, 0, 0, 0], feliz: [1, .15, -.3, .2, 0, 0, .15, 0, 0], risa: [1, .6, -.4, .3, 0, 0, .5, 0, 0],
    preocupado: [-.3, 0, .8, .1, 0, 0, 0, 0, .1], enfermo: [-.6, 0, 1, .7, 1, 0, .25, 0, .25], fiebre: [-.5, .15, 1, 1, 1, 0, .35, .5, 0],
    dolor: [-.9, .25, 1.3, .4, .5, 0, .7, .2, .15], edema: [-.5, 0, 1, .5, .4, 1, .55, 0, .1], sorpresa: [0, .8, -1, .2, 0, 0, 0, 0, 0] };
  function ik(S0, T, L1, L2, side) {      // brazo de 2 segmentos: el codo se abre hacia afuera
    let dx = T[0] - S0[0], dy = T[1] - S0[1], d = Math.hypot(dx, dy); const dm = Math.min(d, L1 + L2 - 1); if (d > dm) { dx *= dm / d; dy *= dm / d; d = dm; }
    const a = Math.atan2(dy, dx), c = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), al = Math.acos(c) * side;
    const E1 = [S0[0] + L1 * Math.cos(a - al), S0[1] + L1 * Math.sin(a - al)]; return [E1, [S0[0] + dx, S0[1] + dy]];
  }
  function item(g, name) {
    const it = S('g', {}, g);
    if (name === 'chorizo') { S('rect', { x: -14, y: -60, width: 28, height: 84, rx: 14, fill: '#A0343F' }, it); for (let k = 0; k < 4; k++) S('circle', { cx: -4 + (k % 2) * 8, cy: -44 + k * 18, r: 4, fill: '#E8C3A0', opacity: .8 }, it); S('path', { d: 'M0,-60 L0,-74', stroke: '#6B4B2B', 'stroke-width': 4 }, it); }
    if (name === 'termometro') { S('rect', { x: -6, y: -80, width: 12, height: 80, rx: 6, fill: '#fff', stroke: '#9AA7B0', 'stroke-width': 2 }, it); S('circle', { cy: 0, r: 10, fill: '#E53935' }, it); S('rect', { x: -2.5, y: -60, width: 5, height: 60, fill: '#E53935' }, it); }
    if (name === 'pinza') S('path', { d: 'M0,0 L-8,-110 M0,0 L8,-110', stroke: '#8A8F96', 'stroke-width': 6, 'stroke-linecap': 'round' }, it);
    if (name === 'plato') { S('ellipse', { cx: 0, cy: -10, rx: 60, ry: 16, fill: '#fff', stroke: '#C9C9C9', 'stroke-width': 3 }, it); S('rect', { x: -36, y: -30, width: 72, height: 20, rx: 10, fill: '#A0343F' }, it); }
    return it;
  }
  function person(parent, o) {
    const g = S('g', {}, parent), body = S('g', {}, g);
    const skin = o.skin || '#E8B48F', shirt = o.shirt || '#2F6FA8', pants = o.pants || '#3B3F55', hair = o.hair || '#3A2418', fem = o.sex === 'f', kid = o.kid;
    S('ellipse', { cx: 0, cy: 0, rx: 110, ry: 18, fill: 'rgba(0,0,0,.18)' }, g);
    const legL = S('g', {}, body), legR = S('g', {}, body);
    for (const [lg, x] of [[legL, -27], [legR, 27]]) { S('rect', { x: x - 21, y: -240, width: 42, height: 236, rx: 18, fill: pants }, lg); S('ellipse', { cx: x + (x > 0 ? 8 : -8), cy: -8, rx: 34, ry: 16, fill: '#2B2B2B' }, lg); }
    S('path', { d: fem ? 'M-86,-450 Q-96,-472 -66,-480 L66,-480 Q96,-472 86,-450 L104,-200 L-104,-200 Z' : 'M-92,-450 Q-100,-472 -70,-480 L70,-480 Q100,-472 92,-450 L80,-228 L-80,-228 Z', fill: shirt }, body);
    S('path', { d: 'M20,-478 L70,-478 Q100,-470 92,-450 L80,-228 L40,-228 Z', fill: '#000', opacity: .08 }, body);
    S('rect', { x: -20, y: -508, width: 40, height: 36, fill: skin }, body);
    const arms = {}; for (const side of [1, -1]) { const a = S('g', {}, body); arms[side] = { up: S('path', { fill: 'none', stroke: shirt, 'stroke-width': 40, 'stroke-linecap': 'round' }, a), fo: S('path', { fill: 'none', stroke: skin, 'stroke-width': 31, 'stroke-linecap': 'round' }, a), hand: S('circle', { r: 21, fill: skin }, a), it: null, g: a }; }
    const head = S('g', {}, body);
    for (const sd of [-1, 1]) S('circle', { cx: sd * 78, cy: -578, r: 17, fill: skin }, head);
    S('circle', { cx: 0, cy: -582, r: 82, fill: skin }, head);
    S('path', { d: fem ? 'M-86,-570 C-100,-700 100,-700 86,-570 L92,-470 L60,-470 L62,-600 C30,-628 -30,-628 -62,-600 L-60,-470 L-92,-470 Z' : 'M-84,-592 C-90,-688 90,-688 84,-592 C76,-636 -70,-648 -84,-592 Z', fill: hair }, head);
    const pal = S('circle', { cx: 0, cy: -582, r: 82, fill: '#B9D3C2', opacity: 0 }, head);
    const cheeks = [-1, 1].map(sd => S('circle', { cx: sd * 48, cy: -552, r: 17, fill: '#F0605E', opacity: 0 }, head));
    const eyes = [-1, 1].map(sd => S('ellipse', { cx: sd * 30, cy: -590, rx: 9, ry: 12, fill: '#2A1A14' }, head));
    const lids = [-1, 1].map(sd => S('ellipse', { cx: sd * 30, cy: -598, rx: 24, ry: 13, fill: '#E9908F', opacity: 0 }, head));
    const bags = [-1, 1].map(sd => S('ellipse', { cx: sd * 30, cy: -574, rx: 22, ry: 9, fill: '#E39A95', opacity: 0 }, head));
    const brows = [-1, 1].map(() => S('path', { fill: 'none', stroke: hair, 'stroke-width': 7, 'stroke-linecap': 'round' }, head));
    S('path', { d: 'M0,-582 Q8,-560 -4,-556', fill: 'none', stroke: '#B97E5E', 'stroke-width': 4, 'stroke-linecap': 'round' }, head);
    const mouth = S('path', { fill: '#7A2B2B', stroke: '#5B1F1F', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, head);
    const sweat = [[-62, -640], [70, -612]].map(([x, y]) => S('path', { d: `M${x},${y} q-9,16 0,22 q9,-6 0,-22 Z`, fill: '#8FD0F2', stroke: '#4FA6D6', 'stroke-width': 2, opacity: 0 }, head));
    if (kid) body.setAttribute('transform', 'scale(.72)');
    const sc = (o.scale || 1);
    let moodV = MOODS.neutro.slice(), lastMood = 'neutro', moodT = -9, fromV = moodV;
    return {
      g, update(t, st) {
        if (st.mood !== lastMood) { fromV = moodV.slice(); lastMood = st.mood; moodT = st.moodT; }
        const k = E.inout(clamp((t - moodT) / .6)); moodV = fromV.map((v, i) => lerp(v, (MOODS[st.mood] || MOODS.neutro)[i], k));
        const [sm, op, br, bl, sw, ed, sq, sh, pa] = moodV;
        const jit = sh * 3 * Math.sin(t * 47), bob = 3 * Math.sin(t * 2.2);
        let lean = 0, hands, hold = st.hold;
        const SR = [92, -455], SL = [-92, -455], mouthP = [22, -540];
        const cyc = (per) => (Math.sin(2 * Math.PI * t / per) + 1) / 2;
        switch (st.action) {
          case 'comer': { const c = E.inout(cyc(3.2)); hands = [[lerp(130, mouthP[0] + 30, c), lerp(-300, mouthP[1] + 20, c)], [-112, -245]]; hold = hold || 'chorizo'; break; }
          case 'cocinar': hands = [[200 + 25 * Math.sin(t * 2.6), -350 + 12 * Math.sin(t * 5.2)], [-118, -250]]; hold = hold || 'pinza'; break;
          case 'saludar': hands = [[175 + 22 * Math.sin(t * 8), -650], [-112, -245]]; break;
          case 'reir': hands = [[70, -300], [-70, -300]]; lean = 3 * Math.sin(t * 7); break;
          case 'abdomen': hands = [[50, -290], [-40, -320]]; lean = 7; break;
          case 'ojos': hands = [[42, -600], [-112, -245]]; break;
          case 'mandibula': hands = [[64, -528], [-112, -245]]; break;
          case 'mialgia': hands = [[118, -240], [80, -405]]; lean = 4; break;
          case 'termometro': hands = [[46, -532], [-112, -245]]; hold = 'termometro'; break;
          case 'escalofrio': hands = [[-60, -400], [60, -400]]; break;
          case 'caderas': hands = [[118, -300], [-118, -300]]; break;
          case 'mostrar': hands = [[200, -470], [-112, -245]]; break;
          default: hands = [[112 + 4 * Math.sin(t * 1.3), -245], [-112 - 4 * Math.sin(t * 1.3 + 1), -245]];
        }
        for (const [side, Sx, T] of [[1, SR, hands[0]], [-1, SL, hands[1]]]) {
          const [E1, H] = ik(Sx, T, 128, 120, side === 1 ? 1 : -1), A = arms[side];
          A.up.setAttribute('d', `M${Sx[0]},${Sx[1]} L${E1[0].toFixed(1)},${E1[1].toFixed(1)}`); A.fo.setAttribute('d', `M${E1[0].toFixed(1)},${E1[1].toFixed(1)} L${H[0].toFixed(1)},${H[1].toFixed(1)}`);
          A.hand.setAttribute('cx', H[0].toFixed(1)); A.hand.setAttribute('cy', H[1].toFixed(1));
          const want = side === 1 ? hold : st.holdL;
          if (A.itName !== want) { if (A.it) A.it.remove(); A.it = want ? item(A.g, want) : null; A.itName = want; }
          if (A.it) { const ang = Math.atan2(H[1] - E1[1], H[0] - E1[0]) * 57.3 + 90; A.it.setAttribute('transform', `translate(${H[0].toFixed(1)},${H[1].toFixed(1)}) rotate(${ang.toFixed(1)})`); }
        }
        const blink = (t % 3.7) < .12 ? .1 : 1, eyeRy = 12 * blink * (1 - .55 * sq) * (1 - .45 * ed);
        eyes.forEach(e => e.setAttribute('ry', eyeRy.toFixed(1)));
        lids.forEach(l => { l.setAttribute('opacity', (ed * .95).toFixed(2)); l.setAttribute('ry', (8 + 7 * ed).toFixed(1)); });
        bags.forEach(b => b.setAttribute('opacity', (ed * .85).toFixed(2)));
        cheeks.forEach(c => c.setAttribute('opacity', (bl * .55).toFixed(2)));
        sweat.forEach((s, i) => s.setAttribute('opacity', (sw * (.5 + .5 * Math.sin(t * 2 + i))).toFixed(2)));
        pal.setAttribute('opacity', (pa * .5).toFixed(2));
        brows.forEach((b, i) => { const sd = i ? 1 : -1, x0 = sd * 14, x1 = sd * 48, up = Math.max(0, -br) * 12, wo = Math.max(0, br), yi = -614 - up - 12 * wo, yo = -616 - up + 5 * wo; b.setAttribute('d', `M${x0},${yi} Q${sd * 31},${Math.min(yi, yo) - 7} ${x1},${yo}`); });
        const chew = st.action === 'comer' ? .5 * Math.max(0, Math.sin(t * 12)) * E.inout(cyc(3.2)) : 0, O = clamp(op + chew), smile = sm;
        mouth.setAttribute('d', `M-28,${-534 - 6 * smile} Q0,${-534 + 26 * smile + 20 * O} 28,${-534 - 6 * smile} Q0,${-534 + 26 * smile + 4 * O - 4} -28,${-534 - 6 * smile} Z`);
        body.setAttribute('transform', `translate(${jit.toFixed(1)},${(bob).toFixed(1)}) rotate(${lean.toFixed(2)} 0 -230)${kid ? ' scale(.72)' : ''}`);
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
    return (t) => { const k = E.inout(P(t, p.t ?? 0, 3)), v = lerp(v0, v1, k), h = H * clamp((v - 35) / 6); m.setAttribute('y', y + H + 10 - h); m.setAttribute('height', h + 20); tx.textContent = v.toFixed(1).replace('.', ',') + ' °C'; };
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
    UID = 0; const defs = S('defs', {}, svg), R = rng(91), shots = o.shots || [];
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
    function stateOf(a, t) { let st = { action: 'idle', mood: 'neutro', x: a.x || 960, y: a.y, flip: a.flip, hold: a.hold, holdL: a.holdL, moodT: -9 }, px = st.x, xt = -9;
      for (const e of a.acts || []) { if (e.t > t) break; if (e.x !== undefined) { px = lerp(px, st.x, E.inout(clamp((t - xt) / 1.2))); xt = e.t; st.x = e.x; } if (e.mood && e.mood !== st.mood) { st.mood = e.mood; st.moodT = e.t; } if (e.action) st.action = e.action; if ('hold' in e) st.hold = e.hold; if ('flip' in e) st.flip = e.flip; }
      st.x = lerp(px, st.x, E.inout(clamp((t - xt) / 1.2))); return st; }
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
