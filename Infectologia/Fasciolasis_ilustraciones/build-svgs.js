// Ilustraciones vectoriales de la infografía de fasciolasis hepática.
// Uso: node build-svgs.js <carpeta-salida>
const M = process.env.HOME + '/.cache/medslides/node_modules/';
const React = require(M + 'react'), RDS = require(M + 'react-dom/server');
const L = { gi: require(M + 'react-icons/gi'), fa: require(M + 'react-icons/fa6') };
const fs = require('fs'); const OUT = process.argv[2] || __dirname;
const C = { p: '#7A3B16', p2: '#4A230C', s: '#3F7D3A', s2: '#2C5A28', a: '#E8A33D', ink: '#2A1A10', bg: '#FBF5EE', em: '#C62828', soft: '#5E4A3C', liver: '#F4E1D2', liver2: '#E8C6AE', water: '#E6F0EC' };

function ic(name, x, y, s, fill) {
  const lib = L[name.slice(0, 2).toLowerCase()]; let m = RDS.renderToStaticMarkup(React.createElement(lib[name], {}));
  const i = m.indexOf('>'); const head = m.slice(0, i).replace(/ (fill|stroke|height|width|style|color|stroke-width)="[^"]*"/g, '');
  return (head + m.slice(i)).replace('<svg', `<svg x="${x}" y="${y}" width="${s}" height="${s}" fill="${fill}" color="${fill}"`);
}
const T = (x, y, txt, o = {}) => `<text x="${x}" y="${y}" font-family="Inter, DejaVu Sans, sans-serif" font-size="${o.s || 24}" font-weight="${o.w || 500}" fill="${o.f || C.ink}" text-anchor="${o.a || 'start'}">${txt}</text>`;
const lines = (x, y, arr, o = {}) => arr.map((t, i) => T(x, y + i * (o.lh || (o.s || 24) * 1.25), t, o)).join('');
const defs = `<defs>
<marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.p}"/></marker>
<marker id="arg" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.s}"/></marker>
<linearGradient id="fl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E6BE92"/><stop offset="1" stop-color="#C08250"/></linearGradient>
<radialGradient id="lv" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#F7E3D3"/><stop offset="1" stop-color="#E5BFA4"/></radialGradient>
<linearGradient id="duct" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7F1DA"/><stop offset=".5" stop-color="#D3E6BF"/><stop offset="1" stop-color="#E7F1DA"/></linearGradient>
</defs>`;
const lead = (x1, y1, x2, y2) => `<path d="M${x1},${y1} L${x2},${y2}" stroke="${C.ink}" stroke-width="2"/><circle cx="${x1}" cy="${y1}" r="5" fill="${C.ink}"/>`;

// ---- Parásito adulto (forma foliácea con cono cefálico), escalable ----
function fluke(cx, top, k = 1, o = {}) {
  const X = (dx) => (cx + dx * k).toFixed(1), Y = (dy) => (top + dy * k).toFixed(1);
  const body = `M${X(0)},${Y(0)} C${X(26)},${Y(0)} ${X(36)},${Y(50)} ${X(44)},${Y(95)} C${X(115)},${Y(110)} ${X(190)},${Y(160)} ${X(190)},${Y(280)} C${X(190)},${Y(420)} ${X(80)},${Y(540)} ${X(0)},${Y(610)} C${X(-80)},${Y(540)} ${X(-190)},${Y(420)} ${X(-190)},${Y(280)} C${X(-190)},${Y(160)} ${X(-115)},${Y(110)} ${X(-44)},${Y(95)} C${X(-36)},${Y(50)} ${X(-26)},${Y(0)} ${X(0)},${Y(0)} Z`;
  let g = `<path d="${body}" fill="url(#fl)" stroke="${C.p}" stroke-width="${5 * k}"/>`;
  if (o.simple) return g + `<circle cx="${X(0)}" cy="${Y(28)}" r="${12 * k}" fill="${C.p}"/><circle cx="${X(0)}" cy="${Y(130)}" r="${18 * k}" fill="${C.p}"/>`;
  // glándulas vitelinas (puntos laterales)
  for (let i = 0; i < 70; i++) { const t = i / 70, y = 150 + t * 400, wmax = y < 280 ? 60 + 130 * (y - 95) / 185 : 190 * (610 - y) / 330; const side = i % 2 ? 1 : -1; const x = side * Math.max(8, wmax - 22 - (i * 37 % 17));
    g += `<circle cx="${X(x)}" cy="${Y(y)}" r="${5 * k}" fill="#F3D9A0" stroke="#B88A40" stroke-width="${1.2 * k}"/>`; }
  // ciegos intestinales ramificados
  for (const sd of [-1, 1]) {
    let d = `M${X(0)},${Y(40)} C${X(sd * 30)},${Y(70)} ${X(sd * 70)},${Y(110)} ${X(sd * 75)},${Y(170)} L${X(sd * 70)},${Y(520)}`;
    for (let y = 190; y < 520; y += 34) d += ` M${X(sd * 72)},${Y(y)} L${X(sd * 125)},${Y(y + 12)} M${X(sd * 72)},${Y(y + 6)} L${X(sd * 38)},${Y(y + 22)}`;
    g += `<path d="${d}" fill="none" stroke="${C.p2}" stroke-width="${4 * k}" stroke-linecap="round" opacity=".75"/>`;
  }
  // testículos dendríticos (centro)
  let t = '';
  for (let j = 0; j < 2; j++) { const y0 = 300 + j * 110;
    for (let i = 0; i < 7; i++) { const a = -Math.PI + i * Math.PI / 6; t += `M${X(0)},${Y(y0)} L${X(Math.cos(a) * 45)},${Y(y0 + Math.sin(a) * 30)} L${X(Math.cos(a) * 60 + 8)},${Y(y0 + Math.sin(a) * 40 - 8)}`; t += ` M${X(0)},${Y(y0)} L${X(Math.cos(a) * 45)},${Y(y0 - Math.sin(a) * 30)}`; } }
  g += `<path d="${t}" fill="none" stroke="#9C5A2C" stroke-width="${5 * k}" stroke-linecap="round" opacity=".8"/>`;
  // útero en ovillo junto a la ventosa ventral
  let u = `M${X(-10)},${Y(150)}`; for (let i = 0; i < 6; i++) u += ` q${(18 * k).toFixed(1)},${(10 * k).toFixed(1)} 0,${(18 * k).toFixed(1)} q${(-18 * k).toFixed(1)},${(8 * k).toFixed(1)} 0,${(16 * k).toFixed(1)}`;
  g += `<path d="${u}" fill="none" stroke="#6E3E8E" stroke-width="${5 * k}" stroke-linecap="round" transform="translate(${(18 * k).toFixed(1)} 0)"/>`;
  // ventosas
  g += `<circle cx="${X(0)}" cy="${Y(28)}" r="${15 * k}" fill="#F2D2B4" stroke="${C.p2}" stroke-width="${5 * k}"/>`;
  g += `<circle cx="${X(0)}" cy="${Y(130)}" r="${24 * k}" fill="#F2D2B4" stroke="${C.p2}" stroke-width="${6 * k}"/><circle cx="${X(0)}" cy="${Y(130)}" r="${8 * k}" fill="${C.p2}"/>`;
  // espinas del tegumento (borde anterior)
  for (let i = 0; i < 26; i++) { const tt = i / 25; for (const sd of [-1, 1]) { const y = 100 + tt * 230; const x = sd * (60 + Math.sin(tt * Math.PI * 0.95) * 128);
    g += `<path d="M${X(x)},${Y(y)} l${(sd * 9 * k).toFixed(1)},${(5 * k).toFixed(1)}" stroke="${C.p2}" stroke-width="${2.2 * k}" stroke-linecap="round"/>`; } }
  return g;
}

// 1) Cabecera: adulto sobre tejido hepático con conductos biliares
{
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">${defs}<rect width="800" height="800" fill="url(#lv)"/>`;
  // lobulillos hepáticos tenues
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const x = 70 + c * 135 + (r % 2) * 67, y = 60 + r * 135;
    let d = ''; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; d += (i ? 'L' : 'M') + (x + 70 * Math.cos(a)).toFixed(1) + ',' + (y + 70 * Math.sin(a)).toFixed(1); }
    s += `<path d="${d}Z" fill="none" stroke="#D9AE90" stroke-width="3" opacity=".7"/><circle cx="${x}" cy="${y}" r="7" fill="#D9AE90" opacity=".8"/>`; }
  s += `<path d="M0,690 C200,660 300,720 520,640 S760,600 800,560" fill="none" stroke="#8DB36C" stroke-width="26" stroke-linecap="round" opacity=".55"/>`;
  s += `<g transform="rotate(-18 400 400)">${fluke(400, 95, 1)}</g>`;
  s += '</svg>'; fs.writeFileSync(OUT + '/cabecera.svg', s);
}

// 2) Ciclo de vida circular
{
  const Wd = 1100, Hd = 950, cx = 550, cy = 480, R = 275;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wd} ${Hd}" width="${Wd}" height="${Hd}">${defs}<rect width="${Wd}" height="${Hd}" rx="28" fill="#FFFDFC"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${R + 105}" fill="${C.water}" opacity=".55"/><path d="M${cx - R - 105},${cy} A${R + 105},${R + 105} 0 0,1 ${cx + R + 105},${cy} Z" fill="${C.liver}" opacity=".0"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#D8C7B8" stroke-width="3" stroke-dasharray="10 10"/>`;
  s += lines(30, 50, ['EN EL HOSPEDERO', 'oveja, vaca · humano accidental'], { s: 22, w: 800, f: C.p, lh: 30 }).replace('font-weight="800" fill="#7A3B16" text-anchor="start">oveja', 'font-weight="500" fill="#5E4A3C" text-anchor="start">oveja');
  s += T(Wd - 30, Hd - 56, 'EN EL AGUA DULCE', { a: 'end', s: 22, w: 800, f: C.s2 }) + T(Wd - 30, Hd - 26, 'caracol hospedero intermediario', { a: 'end', s: 20, f: C.soft });
  const ang = [-90, -30, 30, 90, 150, 210].map(a => a * Math.PI / 180);
  const P = ang.map(a => [cx + R * Math.cos(a), cy + R * Math.sin(a)]);
  // flechas por arcos
  for (let i = 0; i < 6; i++) { const a1 = ang[i] + 0.27, a2 = ang[(i + 1) % 6] + (i === 5 ? 2 * Math.PI : 0) - 0.27;
    const host = i === 4 || i === 5; const c = host ? C.p : (i === 0 ? C.p : C.s);
    s += `<path d="M${(cx + R * Math.cos(a1)).toFixed(1)},${(cy + R * Math.sin(a1)).toFixed(1)} A${R},${R} 0 0,1 ${(cx + R * Math.cos(a2)).toFixed(1)},${(cy + R * Math.sin(a2)).toFixed(1)}" fill="none" stroke="${c}" stroke-width="7" marker-end="url(#${c === C.s ? 'arg' : 'ar'})"/>`; }
  // tiempos dentro del círculo (en los puntos medios de cada arco)
  const tm = [['ovipone desde', 'los 3–4 meses'], ['9–15 días', 'en el agua'], ['6–7 semanas', 'en el caracol'], ['se enquista', 'en plantas'], ['se ingiere', 'cruda'], ['6–8 semanas', 'en el hígado']];
  tm.forEach((t, i) => { const a = ang[i] + Math.PI / 6; const x = cx + 178 * Math.cos(a), y = cy + 178 * Math.sin(a);
    const c = (i === 4 || i === 5 || i === 0) ? C.p : C.s2; s += T(x, y - 4, t[0], { a: 'middle', s: 21, w: 800, f: c }) + T(x, y + 22, t[1], { a: 'middle', s: 19, f: C.soft }); });
  // centro
  s += `<circle cx="${cx}" cy="${cy}" r="98" fill="#fff" stroke="${C.a}" stroke-width="5"/>`;
  s += `<g transform="rotate(-25 ${cx} ${cy})">${fluke(cx, cy - 78, 0.255)}</g>`;
  // nodos
  const nodes = [
    ['GiLiver', C.p, ['ADULTO', 'en conductos biliares, pone huevos'], 'r'],
    ['GiDrop', C.s, ['HUEVO', 'operculado, sale con', 'las heces al agua'], 'r'],
    ['GiSnail', C.s, ['CARACOL', 'Lymnaeidae:', 'esporocisto → redias', '→ cercarias'], 'r'],
    ['FaWater', C.s, ['CERCARIA', 'nada libre y se enquista en plantas'], 'r'],
    ['GiSprout', C.em, ['METACERCARIA', 'en berros, alfalfa', 'o agua: INFECTANTE'], 'l'],
    ['GiBowels', C.p, ['JUVENIL', 'duodeno → pared →', 'peritoneo → Glisson'], 'l']];
  nodes.forEach(([icn, c, tx, side], i) => { const [x, y] = P[i];
    s += `<circle cx="${x}" cy="${y}" r="66" fill="#fff"/><circle cx="${x}" cy="${y}" r="56" fill="${c}"/>` + ic(icn, x - 32, y - 32, 64, '#FFFFFF');
    let lx, ly, an;
    if (i === 0) { lx = x; ly = y - 108; an = 'middle'; } else if (i === 3) { lx = x; ly = y + 100; an = 'middle'; }
    else if (side === 'r') { lx = x + 80; ly = y - 22; an = 'start'; } else { lx = x - 80; ly = y - 22; an = 'end'; }
    s += T(lx, ly, tx[0], { a: an, s: 25, w: 900, f: c === C.em ? C.em : (c === C.s ? C.s2 : C.p) }) + lines(lx, ly + 30, tx.slice(1), { a: an, s: 20, f: C.ink, lh: 25 });
  });
  s += '</svg>'; fs.writeFileSync(OUT + '/ciclo.svg', s);
}

// 3) Patogenia: fase aguda (túneles en el parénquima) vs crónica (conducto biliar obstruido)
{
  const Wd = 1100, Hd = 800;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wd} ${Hd}" width="${Wd}" height="${Hd}">${defs}<rect width="${Wd}" height="${Hd}" rx="28" fill="#FFFDFC"/>`;
  // encabezados
  s += `<rect x="30" y="28" width="505" height="54" rx="27" fill="${C.p}"/>` + T(282, 64, 'FASE AGUDA · el juvenil excava', { a: 'middle', s: 24, w: 800, f: '#fff' });
  s += `<rect x="565" y="28" width="505" height="54" rx="27" fill="${C.p2}"/>` + T(817, 64, 'FASE CRÓNICA · el adulto obstruye', { a: 'middle', s: 24, w: 800, f: '#fff' });
  // --- izquierda: corte de lóbulo hepático
  const lobe = 'M70,170 C150,120 420,110 500,160 C540,190 520,300 470,360 C410,430 260,470 160,440 C90,420 50,330 60,250 C62,215 60,190 70,170 Z';
  s += `<path d="${lobe}" fill="url(#lv)" stroke="${C.p}" stroke-width="6"/>`;
  s += `<path d="${lobe}" fill="none" stroke="#fff" stroke-width="2" opacity=".7" transform="translate(285 290) scale(.96) translate(-285 -290)"/>`;
  // túneles: desde la cápsula hacia el hilio, tortuosos
  const tun = ['M120,150 C140,200 110,230 150,260 S190,320 230,330', 'M300,128 C290,180 330,200 300,240 S280,300 300,340', 'M470,190 C430,210 450,250 410,270 S360,300 340,340', 'M80,320 C130,320 150,360 200,360'];
  tun.forEach(d => { s += `<path d="${d}" fill="none" stroke="#9B1C1C" stroke-width="20" stroke-linecap="round" opacity=".28"/><path d="${d}" fill="none" stroke="#B3261E" stroke-width="9" stroke-linecap="round" stroke-dasharray="2 12"/>`; });
  // microabscesos eosinofílicos
  for (const [x, y] of [[230, 330], [300, 340], [340, 340], [200, 360]]) s += `<circle cx="${x}" cy="${y}" r="17" fill="#F6C36B" stroke="#C9822A" stroke-width="3"/><circle cx="${x - 5}" cy="${y}" r="5" fill="#8A3B8E"/><circle cx="${x + 5}" cy="${y + 1}" r="5" fill="#8A3B8E"/>`;
  // juveniles en la punta
  for (const [x, y, r] of [[150, 262, 30], [300, 240, 90], [410, 270, 140]]) s += `<g transform="rotate(${r} ${x} ${y})">${fluke(x, y - 16, 0.055, { simple: true })}</g>`;
  const mk = (x, y, n, c) => `<circle cx="${x}" cy="${y}" r="19" fill="${c}" stroke="#fff" stroke-width="4"/>` + T(x, y + 8, n, { a: 'middle', s: 21, w: 800, f: '#fff' });
  s += mk(330, 175, '1', C.p) + mk(385, 345, '2', C.p) + mk(505, 150, '3', C.em);
  const item = (x, y, n, c, t1, t2) => mk(x + 19, y - 7, n, c) + T(x + 50, y, t1, { s: 21, w: 800, f: c === C.em ? C.em : C.p }) + T(x + 50, y + 27, t2, { s: 20, f: C.ink });
  s += item(40, 500, '1', C.p, 'Túneles de necrosis hemorrágica', 'de la cápsula hacia el hilio');
  s += item(40, 568, '2', C.p, 'Microabscesos eosinofílicos', 'y granulomas (respuesta Th2)');
  s += item(40, 636, '3', C.em, 'Cápsula de Glisson irritada', 'dolor y hepatomegalia dolorosa');
  s += T(59, 712, 'Juveniles: migran ~6–8 semanas', { s: 20, w: 700, f: C.soft }) ;
  // --- derecha: conducto biliar dilatado (corte longitudinal)
  const y0 = 170, y1 = 420;
  s += `<rect x="585" y="${y0}" width="470" height="${y1 - y0}" rx="40" fill="#E9CDB5"/>`;
  s += `<rect x="585" y="${y0 + 28}" width="470" height="${y1 - y0 - 56}" rx="26" fill="url(#duct)" stroke="#B77B53" stroke-width="5"/>`;
  // epitelio hiperplásico (pliegues)
  let fo = ''; for (let x = 600; x < 1040; x += 22) fo += `M${x},${y0 + 30} q11,16 22,0 M${x},${y1 - 30} q11,-16 22,0 `;
  s += `<path d="${fo}" fill="none" stroke="#B77B53" stroke-width="4"/>`;
  // parásitos adultos dentro
  s += `<g transform="rotate(-90 700 295)">${fluke(700, 255, 0.13)}</g>`;
  s += `<g transform="rotate(-84 900 290)">${fluke(900, 250, 0.12)}</g>`;
  // huevos
  for (const [x, y] of [[800, 245], [815, 335], [990, 240], [1010, 340], [780, 300]]) s += `<ellipse cx="${x}" cy="${y}" rx="11" ry="7" fill="#D9A441" stroke="#8C5A14" stroke-width="2"/><path d="M${x - 11},${y - 2} q3,-6 6,-6" stroke="#8C5A14" stroke-width="2" fill="none"/>`;
  // sangre (hematofagia)
  for (const [x, y] of [[620, 260], [640, 330], [1040, 300]]) s += `<circle cx="${x}" cy="${y}" r="8" fill="#C62828" opacity=".75"/>`;
  s += mk(640, 196, '1', C.p) + mk(760, 396, '2', C.p) + mk(625, 300, '4', C.em) + mk(960, 255, '3', C.p);
  s += item(580, 500, '1', C.p, 'Espinas y ventosas', 'trauman el epitelio biliar');
  s += item(580, 568, '2', C.p, 'Prolina del parásito', 'hiperplasia y fibrosis de la pared');
  s += item(580, 704, '4', C.em, 'Hematofagia: el adulto come sangre', 'anemia ferropénica (sobre todo en niños)');
  s += item(580, 636, '3', C.p, 'Parásitos y huevos ocluyen la luz', 'colestasis, colangitis, litiasis, pancreatitis');
  s += T(820, 150, 'conducto biliar dilatado y de pared gruesa', { a: 'middle', s: 19, w: 600, f: C.soft });
  s += T(Wd / 2, Hd - 24, 'Mismo parásito, dos lugares: primero el parénquima (meses 1–3), después la vía biliar (años)', { a: 'middle', s: 20, w: 600, f: C.soft });
  s += '</svg>'; fs.writeFileSync(OUT + '/patogenia.svg', s);
}
console.log('ok');
