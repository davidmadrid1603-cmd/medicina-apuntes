// prosodia.js — la voz cambia de tono según el momento del video (ver references/prosodia.md).
//
// Edge TTS no acepta SSML propio (Microsoft lo bloqueó): solo velocidad, tono y volumen POR LLAMADA.
// Como el motor genera un audio por frase (beat), cada frase recibe su propio "tono" (rol prosódico):
//   velocidad (%), tono (Hz pedidos a Edge; medido con Jorge: +12 Hz ≈ +1,2 semitonos reales, Edge aplica ~la mitad), ganancia (dB, en la mezcla)
//   y la pausa que la sigue (s). Tres capas se suman:
//   1. ROL de la frase (gancho, historia, clave, pregunta, cifra…): por tipo de escena + señales del texto.
//   2. POSICIÓN en el párrafo (paratono): la primera frase de una escena arranca más alta y las siguientes
//      descienden (declinación); la última cierra más grave y lenta. Así el oído "oye" la estructura.
//   3. ARCO del video: aperturas de capítulo con más energía y un "reenganche" cuando pasan ~4 min seguidos
//      de explicación (la atención decae en ciclos; un cambio de voz la recupera).
// Además, dos frases neutras seguidas nunca suenan idénticas (alternancia leve de velocidad y tono).
// CONTRASTE: el énfasis solo funciona si es raro. Por escena, máximo 1 frase "clave" y 2 "cifra"
// (las demás vuelven al rol de la escena). Los roles rápidos (narrar, enumerar) compensan a los lentos
// para que la duración total casi no cambie.

const ROLES = {   //            vel %  tono Hz  dB    pausa s   para qué
  narrar:     { rate: 4,   pitch: 0,   gain: 0,   pause: .45 },  // explicación corriente
  gancho:     { rate: 5,   pitch: 18,  gain: 1.5, pause: .60 },  // abrir el video o reenganchar: energía alta
  apertura:   { rate: 3,   pitch: 12,  gain: 1,   pause: .55 },  // abre capítulo: reinicio de tono
  historia:   { rate: -1,  pitch: -4,  gain: 0,   pause: .50 },  // caso clínico narrado: cercano
  impacto:    { rate: -9,  pitch: -12, gain: 2,   pause: .90 },  // el momento que cambia el caso
  explicar:   { rate: 0,   pitch: 0,   gain: 0,   pause: .50 },  // mecanismo denso: las pausas hacen el trabajo
  enumerar:   { rate: 6,   pitch: 2,   gain: 0,   pause: .40 },  // listas, tarjetas, tablas: ágil
  clave:      { rate: -6,  pitch: 8,   gain: 1.5, pause: .75 },  // término o concepto que hay que fijar
  cifra:      { rate: -5,  pitch: 3,   gain: 1,   pause: .65 },  // dosis, valores, porcentajes
  pregunta:   { rate: -2,  pitch: 16,  gain: 0,   pause: 1.10 }, // pregunta: sube y deja pensar
  revelacion: { rate: -4,  pitch: 5,   gain: 2,   pause: .70 },  // la respuesta a la pregunta
  alerta:     { rate: -6,  pitch: -9,  gain: 2,   pause: .75 },  // peligro, error grave: firme y grave
  enfasis:    { rate: 6,   pitch: 14,  gain: 1.5, pause: .55 },  // ¡…!: sorpresa, entusiasmo
  cierre:     { rate: -4,  pitch: -7,  gain: 0,   pause: .60 },  // resumen y despedida: cálido, pausado
};
const LIM = { rate: [-18, 14], pitch: [-16, 22], gain: [-3, 4] };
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
        if (k === 0) pitch += 6;
        else if (k === n - 1) { pitch -= 5; rate -= 3; }
        else pitch += Math.max(-4, 4 - 3 * k);
      }
      if (rol === 'narrar' || rol === 'enumerar' || rol === 'explicar' || rol === 'historia') { alterna ^= 1; rate += alterna ? 2 : -1; pitch += alterna ? 2 : -2; }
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
  partes.forEach((p, i) => { p.rate = b.rate; p.pitch = fmt(p0 - Math.min(4, 2 * i), 'Hz'); });
  return partes;
}

module.exports = { asignar, fragmentar, ROLES };
