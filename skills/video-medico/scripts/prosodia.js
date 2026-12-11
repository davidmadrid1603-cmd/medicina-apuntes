// prosodia.js — la voz cambia de tono según el momento del video (ver references/prosodia.md).
//
// Edge TTS no acepta SSML propio (Microsoft lo bloqueó): solo velocidad, tono y volumen POR LLAMADA.
// Como el motor genera un audio por frase (beat), cada frase recibe su propio "tono" (rol prosódico):
//   velocidad (%), tono (Hz: SOLO matices de ±5 Hz; subir más el tono de toda la frase suena a "otra voz",
//   lo comprobó David el 11 dic), ganancia (dB, en la mezcla), la pausa que la sigue (s) y la fuerza del
//   ACENTO LOCAL (acento.py): el énfasis real se hace en 1-2 palabras, no en la frase. Tres capas se suman:
//   1. ROL de la frase (gancho, historia, clave, pregunta, cifra…): por tipo de escena + señales del texto.
//   2. POSICIÓN en el párrafo (paratono): la primera frase de una escena arranca más alta y las siguientes
//      descienden (declinación); la última cierra más grave y lenta. Así el oído "oye" la estructura.
//   3. ARCO del video: aperturas de capítulo con más energía y un "reenganche" cuando pasan ~4 min seguidos
//      de explicación (la atención decae en ciclos; un cambio de voz la recupera).
// Además, dos frases neutras seguidas nunca suenan idénticas (alternancia leve de velocidad y tono).
// CONTRASTE: el énfasis solo funciona si es raro. Por escena, máximo 1 frase "clave" y 2 "cifra"
// (las demás vuelven al rol de la escena). Los roles rápidos (narrar, enumerar) compensan a los lentos
// para que la duración total casi no cambie.

const ROLES = {   //            vel %  tono Hz  dB    pausa s  acento  para qué
  narrar:     { rate: 4,   pitch: 0,  gain: 0,   pause: .45, acento: .8  },  // explicación corriente
  gancho:     { rate: 5,   pitch: 4,  gain: 1.5, pause: .60, acento: 1.2 },  // abrir el video o reenganchar: energía alta
  apertura:   { rate: 3,   pitch: 3,  gain: 1,   pause: .55, acento: 1   },  // abre capítulo
  historia:   { rate: -1,  pitch: -1, gain: 0,   pause: .50, acento: .9  },  // caso clínico narrado: cercano
  impacto:    { rate: -9,  pitch: -3, gain: 2,   pause: .90, acento: 1.3 },  // el momento que cambia el caso
  explicar:   { rate: 0,   pitch: 0,  gain: 0,   pause: .50, acento: .8  },  // mecanismo denso: las pausas hacen el trabajo
  enumerar:   { rate: 6,   pitch: 0,  gain: 0,   pause: .40, acento: .7  },  // listas, tarjetas, tablas: ágil
  clave:      { rate: -6,  pitch: 2,  gain: 1.5, pause: .75, acento: 1.15 }, // término o concepto que hay que fijar
  cifra:      { rate: -5,  pitch: 1,  gain: 1,   pause: .65, acento: 1   },  // dosis, valores, porcentajes
  pregunta:   { rate: -2,  pitch: 3,  gain: 0,   pause: 1.10, acento: 1  }, // pregunta: deja pensar (la subida final la hace Edge con "?")
  revelacion: { rate: -4,  pitch: 1,  gain: 2,   pause: .70, acento: 1.2 },  // la respuesta a la pregunta
  alerta:     { rate: -6,  pitch: -3, gain: 2,   pause: .75, acento: 1.1 },  // peligro, error grave: firme
  enfasis:    { rate: 6,   pitch: 4,  gain: 1.5, pause: .55, acento: 1.2 },  // ¡…!: sorpresa, entusiasmo
  cierre:     { rate: -4,  pitch: -2, gain: 0,   pause: .60, acento: .8  },  // resumen y despedida: cálido, pausado
};
const LIM = { rate: [-18, 14], pitch: [-5, 6], gain: [-3, 4] };
const clamp = (v, [a, b]) => Math.max(a, Math.min(b, v));
const fmt = (v, u) => { v = Math.round(v) || 0; return (v >= 0 ? '+' : '') + v + u; };   // Edge exige signo: "+0Hz", "-3%"
const fuertes = new Set(['gancho', 'apertura', 'impacto', 'pregunta', 'revelacion', 'alerta', 'cierre']);

function rolBase(s, k, b) {
  const n = s.beats.length;
  switch (s.type) {
    case 'cover': return k === 0 ? 'gancho' : 'apertura';
    case 'chapter': return 'apertura';
    case 'quiz': return k === (s.qAt || 0) ? 'pregunta' : k === (s.revealAt ?? 1) ? 'revelacion' : k > (s.revealAt ?? 1) ? 'explicar' : 'narrar';
    case 'alert': return s.tone === 'ok' ? 'clave' : 'alerta';
    case 'end': return 'cierre';
    case 'stats': return 'cifra';
    case 'mechanism': case 'cycle': return 'explicar';
    case 'bullets': case 'cards': case 'table': return 'enumerar';
    case 'quote': return 'clave';
    case 'case': return 'historia';
    case 'illus':
      if (s.name === 'historia') {   // la frase en la que entra un plano con fx "impacto" es el golpe del caso
        const imp = (s.shots || []).some(sh => sh.fx === 'impacto' && Math.floor(Number(String(sh.at).split(/[+-]/)[0])) === k);
        return imp ? 'impacto' : 'historia';
      }
      return 'explicar';
    default: return 'narrar';
  }
}
function rolTexto(rol, say) {   // señales del texto: solo cambian roles neutros
  if (fuertes.has(rol)) return /\?\s*$/.test(say) && rol !== 'cierre' ? 'pregunta' : rol;
  if (/\?\s*\**\s*$/.test(say)) return 'pregunta';
  if (/¡[^!]{2,}!/.test(say)) return 'enfasis';
  if (/\d[\d.,]*\s*(mg|g|kg|%|°C|mm|cm|µL|mL|L|días|semanas|horas|kDa|h)(?![\p{L}\d])/u.test(say) && rol !== 'historia') return 'cifra';
  if (/\*\*[^*]+\*\*/.test(say) && ['narrar', 'enumerar'].includes(rol)) return 'clave';
  return rol;
}

// Asigna a cada beat: tono (rol), rate ("+3%"), pitch ("+5Hz"), gain (dB) y pauseAuto (s).
// cfg = spec.prosodia: false para apagar; {intensidad: 0.5–1.5, roles: {clave: {rate: -6}}, reenganche: 240}
function asignar(scenes, cfg, GAP) {
  if (cfg === false) { for (const s of scenes) for (const b of s.beats) Object.assign(b, { tono: '—', rate: '+0%', pitch: '+0Hz', gain: 0, pauseAuto: GAP }); return; }
  cfg = Object.assign({ intensidad: 1, reenganche: 240 }, cfg === true || !cfg ? {} : cfg);
  const R = JSON.parse(JSON.stringify(ROLES)); for (const [k, v] of Object.entries(cfg.roles || {})) R[k] = Object.assign(R[k] || { rate: 0, pitch: 0, gain: 0, pause: GAP }, v);
  const I = cfg.intensidad, est = (say) => .35 + say.split(/\s+/).length / 2.6;   // duración estimada antes de la voz
  let sinCambio = 0, alterna = 0;
  scenes.forEach((s, si) => {
    const n = s.beats.length; if (!n) return;
    if (s.type === 'chapter' || s.type === 'cover') sinCambio = 0;
    const reengancha = sinCambio > cfg.reenganche && !['quiz', 'end', 'chapter'].includes(s.type);
    if (reengancha) sinCambio = 0;
    const cupo = { clave: 1, cifra: 2 };
    s.beats.forEach((b, k) => {
      const say = b.say.replace(/\{\{(.*?)\|(.*?)\}\}/g, '$2');
      let rol = b.tono && R[b.tono] ? b.tono : rolTexto(rolBase(s, k, b), say);
      if (!b.tono && k > 0 && ['pregunta'].includes(s.beats[k - 1].tono) && rol === 'narrar') rol = 'revelacion';   // pregunta → respuesta
      if (!b.tono && cupo[rol] !== undefined && cupo[rol]-- <= 0) { const base = rolBase(s, k, b); rol = cupo[base] !== undefined ? (s.type === 'stats' ? 'narrar' : 'enumerar') : base; }
      if (!b.tono && reengancha && k === 0 && !fuertes.has(rol)) rol = 'gancho';
      const p = R[rol]; let rate = p.rate, pitch = p.pitch, gain = p.gain, pause = p.pause;
      // paratono: arranque alto, declinación, cierre grave (no en roles marcados ni escenas de una frase)
      if (n > 1 && !fuertes.has(rol)) {
        if (k === 0) pitch += 2;
        else if (k === n - 1) { pitch -= 2; rate -= 3; }
        else pitch += Math.max(-1, 1 - k);
      }
      if (rol === 'narrar' || rol === 'enumerar' || rol === 'explicar' || rol === 'historia') { alterna ^= 1; rate += alterna ? 2 : -1; pitch += alterna ? 1 : -1; }
      b.tono = rol;
      b.rate = fmt(clamp(rate * I, LIM.rate), '%');
      b.pitch = fmt(clamp(pitch * I, LIM.pitch), 'Hz');
      b.gain = +clamp(gain * I, LIM.gain).toFixed(1);
      b.pauseAuto = +(GAP + (pause - .45) * Math.min(I, 1.2)).toFixed(2);
      // antes del impacto, silencio de suspenso
      if (rol === 'impacto' && k > 0 && s.beats[k - 1].pause === undefined) s.beats[k - 1].pauseAuto = Math.max(s.beats[k - 1].pauseAuto, .9);
      sinCambio += est(say) + b.pauseAuto;
    });
    // la escena que cierra un capítulo deja respirar más antes del separador
    const nx = scenes[si + 1]; if (s.tail === undefined && nx && nx.type === 'chapter') s.tailAuto = 1.5;
  });
}

// RESPIRACIÓN: Edge lee cada frase de corrido. Una persona, en cambio, corta en unidades de idea y respira:
// la frase hablada se parte en fragmentos (tras . ? ! : ; … o una raya —) que se generan por separado y se unen
// con silencio real. Los dos puntos dejan un suspenso antes de la respuesta ("algo que nadie vio: … miles de larvas").
// Cada fragmento siguiente baja un poco el tono (declinación dentro de la frase).
const CORTE = { '.': .32, '?': .40, '!': .32, ':': .38, ';': .28, '…': .50, '—': .25 };
const ABREV = /^(\p{L}{1,2}|Dr|Dra|Sr|Sra|etc|aprox|vs|núm|pág)\.$/u;
const ESCALA = { historia: 1.3, impacto: 1.5, alerta: 1.2, cierre: 1.2, clave: 1.15, enumerar: .8, gancho: .9 };
function fragmentar(spk, b, cfg) {
  if (cfg === false || (cfg && cfg.respiracion === false)) return null;
  const f = (cfg && typeof cfg.respiracion === 'number' ? cfg.respiracion : 1) * (ESCALA[b.tono] || 1);
  const re = /([.?!:;…])(?=\s+\S)|\s+—\s+/g, partes = []; let last = 0, m;
  while ((m = re.exec(spk))) {
    const fin = m.index + (m[1] ? 1 : 0), izq = spk.slice(last, fin).trim(), der = spk.slice(re.lastIndex).trim();
    const ult = izq.split(/\s+/).pop();
    if (izq.split(/\s+/).length < 3 || der.split(/\s+/).length < 2 || (m[1] === '.' && ABREV.test(ult))) continue;
    partes.push({ text: izq, gap: +(CORTE[m[1] || '—'] * f).toFixed(2) }); last = m[1] ? fin : re.lastIndex;
    if (!m[1]) partes[partes.length - 1].text += ' —';
  }
  if (!partes.length) return null;
  partes.push({ text: spk.slice(last).trim(), gap: 0 });
  const p0 = parseInt(b.pitch);
  partes.forEach((p, i) => { p.rate = b.rate; p.pitch = fmt(p0 - Math.min(2, i), 'Hz'); });
  return partes;
}

// ACENTO LOCAL: qué palabra enfatiza una persona. Se marca a mano con **término** (color + énfasis) o
// __palabra__ (solo énfasis). Si no hay marca, se buscan palabras que un hablante acentúa por contraste o
// cantidad (no, nadie, solo, todos, miles, mismo…), números dichos y keywords del spec. Máximo 2 por frase
// (1 en roles tranquilos: narrar, explicar, enumerar, historia, cierre),
// separadas al menos 3 palabras. En roles fuertes (impacto, clave, revelación, gancho) la primera lleva un
// micro-silencio antes, el "suspenso" del narrador. → [{p0, p1, fuerza, pre}] posiciones en el texto hablado.
const CONTRASTE = new Set(('no nunca nadie nada ningún ninguna ninguno jamás solo sólo únicamente único única siempre todos todas ' +
  'toda todo miles millones cientos mayor menor máximo mínimo mismo misma mismos mismas primera primer primero ' +
  'principal clave fundamental crucial grave graves sin tampoco ambos ambas cada exactamente directamente justo').split(' '));
const NUMEROS = new Set(('dos tres cuatro cinco seis siete ocho nueve diez once doce quince veinte treinta cuarenta cincuenta ' +
  'sesenta setenta ochenta noventa cien ciento doscientos trescientos cuatrocientos quinientos mil').split(' '));
const SUAVE = new Set('cada primera primer primero mismo misma mismos mismas ambos ambas principal sin justo'.split(' '));   // acentuables, pero ceden ante las fuertes
const FUNC = new Set('de del la las el los lo un una unos unas y e o u a al en con por para que se su sus es son le les me te nos ni si como'.split(' '));
const RECIENTES = [];   // palabras enfatizadas hace poco (se desacentúan: ya son información conocida)
const PRE = new Set(['impacto', 'clave', 'revelacion', 'gancho']);
function enfatizar(b, spk, cfg, KEYS) {
  if (cfg === false || (cfg && cfg.acentos === false)) return [];
  const toks = b.toks || [], norm = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const F = (ROLES[b.tono] || ROLES.narrar).acento * ((cfg && cfg.intensidad) || 1) * ((cfg && typeof cfg.acentos === 'number') ? cfg.acentos : 1);
  const cand = [], seen = new Set();   // [índice de token, prioridad]
  // 1. marcas del autor: de cada tramo marcado, la última palabra de contenido (acento nuclear del grupo)
  for (let i = 0; i < toks.length; i++) {
    if (!(toks[i].neg || toks[i].u)) continue;
    let j = i; while (j + 1 < toks.length && (toks[j + 1].neg || toks[j + 1].u) === true && toks[j + 1].neg === toks[i].neg) j++;
    // dentro del tramo: la palabra de contraste o cantidad si la hay ("**miles** de larvas"), si no la última de contenido
    let k = j; while (k > i && FUNC.has(norm(toks[k].vis))) k--;
    for (let q = i; q <= j; q++) if (CONTRASTE.has(norm(toks[q].vis)) || NUMEROS.has(norm(toks[q].vis))) { k = q; break; }
    // cuantificador justo antes del tramo ("miles de **larvas**", "no **siempre**"): se lleva el acento
    let q = i - 1; while (q >= 0 && i - q <= 3 && FUNC.has(norm(toks[q].vis))) q--;
    if (q >= 0 && i - q <= 3) { const w = norm(toks[q].vis); if ((CONTRASTE.has(w) && !SUAVE.has(w)) || NUMEROS.has(w)) k = q; }
    for (let q = i; q <= j; q++) seen.add(q);
    cand.push([k, toks[i].u ? 3 : 2]); i = j;
  }
  // 2. automáticas
  toks.forEach((t, i) => { const w = norm(t.vis); if (seen.has(i)) return;
    if (w === 'todo' && i && norm(toks[i - 1].vis) === 'sobre') return;   // "sobre todo" no se acentúa
    if (CONTRASTE.has(w)) cand.push([i, SUAVE.has(w) ? 1 : 1.5]);
    else if (NUMEROS.has(w) || /^\d/.test(w)) { if (!toks.slice(Math.max(0, i - 2), i).some(t => NUMEROS.has(norm(t.vis)))) cand.push([i, b.tono === 'cifra' ? 1.8 : .9]); }
    else if (KEYS && KEYS.has(w) && !t.neg) cand.push([i, 1]); });
  // roles fuertes sin candidato: la palabra de contenido más larga (suele ser el término médico)
  if (!cand.length && PRE.has(b.tono)) { let best = -1; toks.forEach((t, i) => { if (!FUNC.has(norm(t.vis)) && (best < 0 || norm(t.vis).length > norm(toks[best].vis).length)) best = i; }); if (best >= 0) cand.push([best, 1]); }
  // información ya dada se desacentúa: si la palabra se enfatizó en las últimas frases, pierde prioridad
  for (const c of cand) if (RECIENTES.includes(norm(toks[c[0]].vis)) && c[1] < 3) c[1] = .3;
  cand.sort((a, b2) => b2[1] - a[1] || a[0] - b2[0]);
  const elegidos = [];
  const max = (ROLES[b.tono] || ROLES.narrar).acento >= 1 ? 2 : 1;   // roles tranquilos: una sola palabra por frase
  for (const [i, pr] of cand) { if (elegidos.length >= max) break; if (elegidos.some(e => Math.abs(e[0] - i) < (toks.slice(Math.min(e[0], i), Math.max(e[0], i)).some(t => /[.:;,…]$/.test(t.vis)) ? 2 : 3))) continue;
    // "no" antes de un verbo: el acento va en el "no"; pero si es lo último de la frase, no se acentúa
    if (i === toks.length - 1 && norm(toks[i].vis).length < 3) continue; elegidos.push([i, pr]); }
  for (let e = elegidos.length - 1; e >= 0; e--) if (elegidos[e][1] < .5) elegidos.splice(e, 1);
  elegidos.sort((a, b2) => a[0] - b2[0]);
  for (const [i] of elegidos) { const w = norm(toks[i].vis); if (!CONTRASTE.has(w)) RECIENTES.push(w); }
  RECIENTES.splice(0, Math.max(0, RECIENTES.length - 5));
  return elegidos.map(([i, pr], n) => { const t = toks[i];
    const pre = PRE.has(b.tono) && pr >= 1.5 && n === elegidos.length - 1 && i > 2 && !/[.:;,…]$/.test(toks[i - 1].vis) ? +(.16 * Math.min(F, 1.3)).toFixed(2) : 0;
    return { p0: t.sp0, p1: t.sp1, fuerza: +(F * (n === 0 && elegidos.length > 1 ? .8 : 1)).toFixed(2), pre }; });
}

module.exports = { asignar, fragmentar, enfatizar, ROLES };
