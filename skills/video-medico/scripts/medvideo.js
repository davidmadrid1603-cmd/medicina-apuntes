#!/usr/bin/env node
// medvideo.js — motor de videos médicos animados en 2.5D (spec JSON → voz → escenas → fotogramas → MP4)
//
// Uso:
//   node medvideo.js spec.json carpeta_salida [--preview] [--narracion] [--scenes 3,5-7] [--fps 30] [--voice silent|edge|espeak] [--workers 3]
//
//   --preview   no hace video: guarda un PNG al final de cada frase (carpeta_salida/preview/) + control de calidad
//   --scenes    renderiza solo esas escenas (para revisar cambios rápido)
//   --narracion solo el audio (voz con prosodia + efectos) en <nombre>-narracion.mp3, sin imagen: para escuchar el tono
//   --voice     cambia el motor de voz sin tocar el spec (silent = sin red, duración estimada)
//
// Salida: <nombre>.mp4 (con subtítulos incrustados y pista .srt), <nombre>.srt, guion.md (narración completa).
// Formato del spec y catálogo de escenas: ../references/spec.md
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');
const { createRequire } = require('module');
const CACHE = path.join(os.homedir(), '.cache', 'medslides', 'node_modules');
const creq = createRequire(path.join(CACHE, 'x.js'));
const req = (n) => { try { return require(n); } catch (e) { return creq(n); } };
const HERE = __dirname;

// ------------------------------------------------------------------ argumentos
const argv = process.argv.slice(2);
const flag = (k, def) => { const i = argv.indexOf(k); if (i < 0) return def; const v = argv[i + 1]; return v && !v.startsWith('--') ? v : true; };
if (argv.length < 2) { console.log('Uso: node medvideo.js spec.json carpeta_salida [--preview] [--narracion] [--scenes 1,3-5] [--fps 30] [--voice edge|silent|espeak]'); process.exit(1); }
const specPath = path.resolve(argv[0]), OUT = path.resolve(argv[1]);
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const specDir = path.dirname(specPath);
const PREVIEW = !!flag('--preview', false), NARRACION = !!flag('--narracion', false);
const FPS = +flag('--fps', spec.fps || 30);
const WORKERS = +flag('--workers', Math.max(1, Math.min(4, os.cpus().length - 1)));
const voiceCfg = Object.assign({ engine: 'edge', voice: 'es-MX-JorgeNeural', rate: '+0%', pitch: '+0Hz' }, spec.voice || {});
if (flag('--voice', null)) voiceCfg.engine = flag('--voice');
const only = (() => { const s = flag('--scenes', null); if (!s) return null; const set = new Set();
  String(s).split(',').forEach(p => { const [a, b] = p.split('-').map(Number); for (let i = a; i <= (b || a); i++) set.add(i); }); return set; })();
const NAME = spec.name || path.basename(specPath, '.json');
fs.mkdirSync(path.join(OUT, '_build'), { recursive: true });
fs.mkdirSync(path.join(OUT, '_tts'), { recursive: true });

// ------------------------------------------------------------------ tema (paleta) — ver references/estilo.md
const THEMES = {
  'carne-musculo': { p: '7A1F2E', p2: '4A1220', s: 'AD4760', a: 'E8A33D', ink: '2A1418', bg: 'FBF4F1', em: 'C62828', ok: '2A9D8F', blue: '2F5D8A' },
  'infecto-gram':  { p: '5A2A82', p2: '3A1A57', s: 'E5508A', a: '7BC950', ink: '1E1530', bg: 'F6F1FA', em: 'D62839', ok: '2A9D8F', blue: '1D70A2' },
  'cardio-rojo':   { p: 'B5172A', p2: '6E0D19', s: '1F5F8B', a: 'F4B942', ink: '22161A', bg: 'FFF4F2', em: 'C2410C', ok: '2A9D8F', blue: '1F5F8B' },
  'neuro-oro':     { p: '2E2A6B', p2: '1C1A45', s: 'F2B705', a: '4CC9F0', ink: '1B1935', bg: 'F6F4FB', em: 'D62839', ok: '2A9D8F', blue: '1D70A2' },
  'nefro-ambar':   { p: '00798C', p2: '004E5A', s: 'E89B2E', a: 'E76F51', ink: '13262B', bg: 'F1F7F6', em: 'D62839', ok: '2A9D8F', blue: '1D70A2' },
  'pulmon-cielo':  { p: '1D70A2', p2: '0F4C71', s: 'F28482', a: 'FFD166', ink: '102A3C', bg: 'EDF6FB', em: 'D62839', ok: '2A9D8F', blue: '0F4C71' },
  'gastro-bilis':  { p: '2D6A4F', p2: '1B4332', s: 'C8875A', a: 'E9C46A', ink: '17261F', bg: 'F2F7F3', em: 'D62839', ok: '2A9D8F', blue: '1D70A2' },
  'endocrino-sol': { p: 'E09F3E', p2: 'A86B12', s: '2E2A6B', a: '2EC4B6', ink: '1D1B3A', bg: 'FFF8EC', em: 'D62839', ok: '2A9D8F', blue: '1D70A2' },
};
const T = Object.assign({}, THEMES[spec.theme] || THEMES['infecto-gram'], spec.colors || {});
const NAMED = { P: T.p, P2: T.p2, S: T.s, A: T.a, EM: T.em, OK: T.ok, BLUE: T.blue, INK: T.ink, RED: 'D62839', GREEN: '2A9D8F', AMBER: 'E8A33D', PURPLE: '5B2A86', TEAL: '0E7C7B', GRAY: '7A8699' };
const col = (c, fb = 'P') => '#' + (NAMED[String(c || fb).toUpperCase()] || String(c || fb).replace('#', ''));

// ------------------------------------------------------------------ utilidades de texto
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// {{texto visible|texto hablado}}: la voz lee lo segundo, los subtítulos muestran lo primero
const visible = (s) => String(s).replace(/\{\{(.*?)\|(.*?)\}\}/g, '$1');
const spoken = (s) => String(s).replace(/\{\{(.*?)\|(.*?)\}\}/g, '$2').replace(/\*\*|==|__/g, '');
const md = (s) => esc(visible(s)).replace(/\*\*(.+?)\*\*/g, '<b class="em">$1</b>').replace(/==(.+?)==/g, '<mark>$1</mark>').replace(/(^|[^*\w])\*([^*]+?)\*/g, '$1<i>$2</i>')
  .replace(/(\d)\s(%|mm|µm|cm|mg|g|kg|h|d|°C|kDa|días|semanas|sem)(?![\wáéíóú])/g, '$1&nbsp;$2').replace(/\n/g, '<br>');
const plain = (s) => visible(s).replace(/\*\*|==|__|\*/g, '');
const J = (o) => esc(JSON.stringify(o));

// ------------------------------------------------------------------ íconos (react-icons → SVG en línea)
const React = req('react'), RDS = req('react-dom/server');
const ICONSETS = { Fa: ['react-icons/fa6', 'react-icons/fa'], Gi: ['react-icons/gi'], Tb: ['react-icons/tb'], Lu: ['react-icons/lu'], Md: ['react-icons/md'], Pi: ['react-icons/pi'], Bi: ['react-icons/bi'] };
const iconCache = {}, warns = [];
function icon(name, cls = 'ic') {
  if (!name) return '';
  for (const p of ICONSETS[name.slice(0, 2)] || []) { try { const m = iconCache[p] || (iconCache[p] = req(p)); if (m[name]) return RDS.renderToStaticMarkup(React.createElement(m[name], { className: cls, 'aria-hidden': true })); } catch (e) { } }
  warns.push('Ícono no encontrado: ' + name); return '';
}
const fileUrl = (p) => 'file://' + encodeURI(p);
function imgSrc(src) { const f = path.resolve(specDir, src); if (!fs.existsSync(f)) { warns.push('No existe la imagen: ' + f); return ''; } return fileUrl(f); }
const imgSize = (src) => { const f = path.resolve(specDir, src); try { if (f.endsWith('.svg')) { const m = fs.readFileSync(f, 'utf8').match(/viewBox="[\d.\-]+ [\d.\-]+ ([\d.]+) ([\d.]+)"/); if (m) return [+m[1], +m[2]]; }
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f], { encoding: 'utf8' }); const [w, h] = r.stdout.trim().split(',').map(Number); if (w) return [w, h]; } catch (e) { } return [1600, 900]; };

// ------------------------------------------------------------------ 1. voz: un audio por frase (beat)
const scenes = spec.scenes.map((s, i) => Object.assign({ idx: i + 1 }, s, { beats: (s.beats || []).map(b => typeof b === 'string' ? { say: b } : b) }));
// Decisión de David: nada de preguntas durante la explicación. `ask` y `quiz` solo en la ronda final
// (tras el último contenido; después de un quiz solo pueden venir más quiz o `end`).
scenes.forEach((s, i) => {
  if (s.ask && s.ask.length) console.warn(`AVISO escena ${s.idx} (${s.type}): tiene "ask" (pregunta durante la explicación). Muévela a la ronda final de quiz.`);
  if (s.type === 'quiz' && scenes.slice(i + 1).some(n => !['quiz', 'end'].includes(n.type))) console.warn(`AVISO escena ${s.idx}: quiz en medio del video. Las preguntas van todas al final.`);
});
// Cada frase se parte en palabras visibles; se sabe qué tramo del texto hablado corresponde a cada una.
// **negrita** y las palabras de spec.keywords se colorean en los subtítulos.
const KEYS = new Set((spec.keywords || []).map(k => k.toLowerCase()));
// español neutro de doblaje + pronunciación de siglas y unidades (scripts/lexico.json, ampliable desde spec.lexico)
const LEX = JSON.parse(fs.readFileSync(path.join(HERE, 'lexico.json'), 'utf8'));
const NEUTRO = Object.assign({}, LEX.neutro, (spec.lexico || {}).neutro), PRON = Object.assign({}, LEX.pronunciacion, (spec.lexico || {}).pronunciacion);
const MULTI = Object.keys(PRON).filter(k => k.includes(' ')).sort((a, b) => b.length - a.length);
const neutroLog = new Map();
const coreOf = (w) => { const m = w.match(/^([^\p{L}\p{N}°µ×/]*)(.*?)([^\p{L}\p{N}%°µ]*)$/u); return m ? [m[1], m[2], m[3]] : ['', w, '']; };
function lexWord(vis) {   // → [visible, hablado]
  let [a, core, z] = coreOf(vis);
  const lo = core.toLowerCase();
  if (NEUTRO[lo] && NEUTRO[lo] !== lo) { let r = NEUTRO[lo]; if (core[0] !== core[0].toLowerCase()) r = r[0].toUpperCase() + r.slice(1);
    neutroLog.set(core + ' → ' + r, (neutroLog.get(core + ' → ' + r) || 0) + 1); core = r; vis = a + core + z; }
  const key = core.replace(/\u00A0/g, ' ');
  return [vis.replace(/\u00A0/g, ' '), PRON[key] ? a + PRON[key] + z : vis.replace(/\u00A0/g, ' ')];
}
const normW = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}%-]/gu, '');
function tokenize(say) {
  const toks = []; let spk = '', emph = false, und = false, last = 0;
  const addPlain = (seg) => { for (const m of MULTI) seg = seg.split(m).join(m.replace(/ /g, '\u00A0'));
    for (const raw of seg.split(/[ \t\n]+/).filter(Boolean)) {
    const n = (raw.match(/\*\*/g) || []).length, opens = raw.startsWith('**');
    const vis0 = raw.replace(/\*\*|==|__/g, '').replace(/(^|[^*])\*([^*]+)\*/g, '$1$2').replace(/^\*|\*$/g, '');
    if (opens) emph = true;
    const nu = (raw.match(/__/g) || []).length, uo = raw.startsWith('__'); if (uo) und = true;   // __palabra__: énfasis hablado sin color
    if (vis0) { const [vis, sp] = lexWord(vis0); const sp0 = spk.length + (spk ? 1 : 0); spk += (spk ? ' ' : '') + sp;
      toks.push({ vis, k: emph || KEYS.has(normW(vis)), neg: emph, u: und, sp0, sp1: spk.length }); }
    if ((nu === 1 && !uo) || (uo && nu === 2)) und = false;
    if (n === 1 && !opens) emph = false; else if (opens && n === 2) emph = false; else if (!vis0 && n === 1 && toks.length && raw === '**' && emph && !opens) emph = false; } };
  const re = /\{\{(.*?)\|(.*?)\}\}/g; let m;
  while ((m = re.exec(say))) { addPlain(say.slice(last, m.index));
    const sp0 = spk.length + (spk ? 1 : 0); spk += (spk ? ' ' : '') + m[2].replace(/\*\*|==|__/g, '');
    m[1].split(/\s+/).filter(Boolean).forEach(v => toks.push({ vis: v.replace(/\*\*/g, ''), k: /\*\*/.test(m[1]) || KEYS.has(normW(v)), sp0, sp1: spk.length, shared: true }));
    last = re.lastIndex; }
  addPlain(say.slice(last));
  return { toks, spk };
}
// prosodia: cada frase recibe su rol (gancho, historia, clave, pregunta…) → velocidad, tono, ganancia y pausa
const PROS = require('./prosodia.js'); PROS.asignar(scenes, spec.prosodia, spec.gap ?? .45);
const jobs = [];
for (const s of scenes) s.beats.forEach((b, k) => {
  // spec.voice.rate / pitch siguen valiendo como ajuste global: se suman al de la prosodia
  const sum = (a, g, u) => { const v = (parseInt(a) + parseInt(g || 0)) || 0; return (v >= 0 ? '+' : '') + v + u; };
  b.rate = sum(b.rate, voiceCfg.rate, '%'); b.pitch = sum(b.pitch, voiceCfg.pitch, 'Hz');
  const tk = tokenize(b.say); b.toks = tk.toks; const txt = tk.spk; b.id = `s${s.idx}_b${k}`;
  b.parts = voiceCfg.engine === 'edge' ? PROS.fragmentar(txt, b, spec.prosodia) : null;   // respiración dentro de la frase
  b.enfasis = voiceCfg.engine === 'edge' ? PROS.enfatizar(b, txt, spec.prosodia, KEYS) : [];   // acento local en 1-2 palabras (acento.py)
  b.file = path.join(OUT, '_tts', crypto.createHash('sha1').update([voiceCfg.engine, voiceCfg.voice, b.rate, b.pitch, txt, JSON.stringify(b.parts), JSON.stringify(b.enfasis)].join('|')).digest('hex').slice(0, 16) + '.mp3');
  b.spk = txt; jobs.push({ id: b.id, text: txt, out: b.file, rate: b.rate, pitch: b.pitch, parts: b.parts || undefined, enfasis: b.enfasis.length ? b.enfasis : undefined });
});
fs.writeFileSync(path.join(OUT, '_build', 'prosodia.json'), JSON.stringify(scenes.flatMap(s => s.beats.map(b => ({ id: b.id, tono: b.tono, rate: b.rate, pitch: b.pitch, gain: b.gain, pause: b.pause ?? b.pauseAuto, parts: b.parts, enfasis: b.enfasis.map(e => b.spk.slice(e.p0, e.p1) + (e.pre ? ` (pausa ${e.pre})` : '')), file: b.file }))), null, 1));
if (neutroLog.size) console.log('Español neutro (reemplazos): ' + [...neutroLog].map(([k, v]) => `${k}${v > 1 ? ' ×' + v : ''}`).join(', '));
console.log(`Voz (${voiceCfg.engine}, ${voiceCfg.voice}): ${jobs.length} frases…`);
const tj = path.join(OUT, '_build', 'tts.json');
fs.writeFileSync(tj, JSON.stringify(Object.assign({}, voiceCfg, { jobs, result: path.join(OUT, '_build', 'dur.json') })));
const r = spawnSync('python3', [path.join(HERE, 'tts.py'), tj], { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status || 1);
spawnSync('python3', [path.join(HERE, 'sfx.py'), path.join(os.homedir(), '.cache', 'video-medico', 'sfx')], { stdio: 'ignore' });
const DUR = JSON.parse(fs.readFileSync(path.join(OUT, '_build', 'dur.json'), 'utf8'));

// ------------------------------------------------------------------ 2. línea de tiempo
const LEAD = spec.lead ?? .7, GAP = spec.gap ?? .45, TAIL = spec.tail ?? 1.0;
let acc = 0;
for (const s of scenes) {
  let t = s.lead ?? (s.type === 'chapter' ? .9 : LEAD);
  s.beats.forEach(b => { b.t0 = t; b.dur = DUR[b.id]; b.t1 = t + b.dur; t = b.t1 + (b.pause ?? b.pauseAuto ?? GAP); });
  s.dur = +(t - (s.beats.length ? (s.beats[s.beats.length - 1].pause ?? s.beats[s.beats.length - 1].pauseAuto ?? GAP) : 0) + (s.tail ?? s.tailAuto ?? TAIL)).toFixed(3);
  if (!s.beats.length) s.dur = s.duration || 4;
  s.offset = acc; acc += s.dur;
}
const TOTAL = acc;
// tiempo de un "at": número = inicio de la frase k (un poco antes); "k+1.5" = 1.5 s después; "end-2" = 2 s antes del final
function at(s, a, def = 0) {
  if (a === undefined || a === null) a = def;
  if (typeof a === 'number') { const b = s.beats[Math.min(a, s.beats.length - 1)]; if (a > s.beats.length - 1) warns.push(`Escena ${s.idx}: at=${a} pero solo hay ${s.beats.length} frases`); return b ? Math.max(.05, b.t0 - .15) : .3; }
  const m = String(a).match(/^(end|\d+)\s*([+-]\s*[\d.]+)?$/); if (!m) return .3;
  const base = m[1] === 'end' ? s.dur : at(s, +m[1]) + .15; return Math.max(.05, base + (m[2] ? +m[2].replace(/\s/g, '') : 0));
}
// tiempos de cada palabra: con edge vienen de la voz (WordBoundary); si no, se reparten por caracteres
function wordTimes(b) {
  const W = []; const wf = b.file + '.words.json';
  if (fs.existsSync(wf)) { let cur = 0; for (const [t0, t1, txt] of JSON.parse(fs.readFileSync(wf, 'utf8'))) { const p = b.spk.indexOf(txt, cur); if (p < 0) continue; W.push({ p0: p, p1: p + txt.length, t0, t1 }); cur = p + txt.length; } }
  const L = b.spk.length || 1;
  b.toks.forEach(tk => { const hits = W.filter(w => w.p1 > tk.sp0 && w.p0 < tk.sp1);
    if (hits.length) { tk.t0 = Math.min(...hits.map(h => h.t0)); tk.t1 = Math.max(...hits.map(h => h.t1)); }
    else { tk.t0 = b.dur * tk.sp0 / L; tk.t1 = b.dur * tk.sp1 / L; } });
  // varias palabras visibles para un mismo tramo hablado ({{visible|hablado}}, "400 mg"): se reparte el tramo
  for (let i = 0; i < b.toks.length;) { let j = i; while (j + 1 < b.toks.length && b.toks[j + 1].t0 === b.toks[i].t0 && b.toks[j + 1].t1 === b.toks[i].t1) j++;
    if (j > i) { const a = b.toks[i].t0, d = b.toks[i].t1 - a, n = j - i + 1; for (let q = i; q <= j; q++) { b.toks[q].t0 = a + d * (q - i) / n; b.toks[q].t1 = a + d * (q - i + 1) / n; } } i = j + 1; }
}
// subtítulos karaoke: trozos de ≤ 2 líneas; cada palabra se ilumina cuando se pronuncia
function cuesOf(s) {
  const cues = [];
  for (const b of s.beats) {
    if (!b.toks[0] || b.toks[0].t0 === undefined) wordTimes(b);
    const parts = []; let cur = [], len = 0;
    for (const tk of b.toks) { if (len + tk.vis.length + 1 > 84 && cur.length) { parts.push(cur); cur = []; len = 0; }
      cur.push(tk); len += tk.vis.length + 1; if (/[.;:?!]$/.test(tk.vis) && len > 40) { parts.push(cur); cur = []; len = 0; } }
    if (cur.length) parts.push(cur);
    parts.forEach((p, i) => { const t0 = b.t0 + (i ? p[0].t0 : 0), t1 = i === parts.length - 1 ? b.t1 + .25 : b.t0 + parts[i + 1][0].t0;
      cues.push({ t0: +t0.toFixed(3), t1: +t1.toFixed(3), text: p.map(x => x.vis).join(' '),
        html: p.map(x => `<i class="w${x.k ? ' k' : ''}" data-t="${(b.t0 + x.t0).toFixed(3)}">${esc(x.vis)}</i>`).join(' ') }); });
  }
  return cues;
}
// efectos de sonido: cada entrada animada suena según su tipo (extra.snd = nombre o '' para silenciar)
const SFXDIR = path.join(os.homedir(), '.cache', 'video-medico', 'sfx');
const SND_BY_TYPE = { pop: ['pop', -5], tilt: ['tick', -8], left: ['tick', -9], right: ['tick', -9], swing: ['swish', -10], draw: ['swish', -14], wipe: ['swish', -12] };
const AMBIENT = { capilar: 'flow', estomago: 'bubbles', intestino: 'gurgle', fibra: 'hum', cuerpo: 'heartbeat' };
let CUR = null;
const snd = (name, t, g = 0) => { if (CUR && name && spec.sfx !== false) CUR.sfx.push([+(+t).toFixed(3), name, g]); return ''; };
const an = (type, t, extra = {}) => { const sd = extra.snd !== undefined ? [extra.snd, extra.sndGain || -6] : SND_BY_TYPE[type]; if (sd) snd(sd[0], t + .05, sd[1]);
  delete extra.snd; delete extra.sndGain;
  return ` data-in="${type}" data-t="${(+t).toFixed(3)}"` + Object.entries(extra).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => ` data-${k}="${typeof v === 'object' ? J(v) : esc(v)}"`).join(''); };
// ventanas de foco: el ítem activo se resalta mientras se narra y los demás se atenúan
function focusWins(s, items, defAt = (i) => i) {
  const ts = items.map((it, i) => at(s, it.at, defAt(i)));
  return items.map((it, i) => { const nxt = ts.slice(i + 1).find(x => x > ts[i] + .2); return [[ts[i] + .1, nxt !== undefined ? nxt : s.dur - .6]]; });
}

// ------------------------------------------------------------------ 3. escenas (cada tipo arma su HTML)
const ORGANS = { // [x relativo al centro del cuerpo, y, radio] — escenario "cuerpo"
  cerebro: [0, 180, 62], ojos: [0, 232, 50], maseteros: [0, 280, 60], lengua: [0, 270, 34], corazon: [20, 480, 52], pulmones: [-60, 455, 70],
  diafragma: [0, 520, 70], estomago: [45, 560, 40], intestino: [0, 625, 70], deltoides: [150, 392, 46], biceps: [182, 470, 52],
  cuadriceps: [62, 780, 64], unas: [205, 720, 34], piel: [-120, 600, 40], cara: [0, 245, 92] };
const B = {};
const title = (s) => s.title ? `<div class="stitle" data-qa="título"${an('left', .15, { snd: '' })}><h2>${md(s.title)}</h2>${s.subtitle ? `<p>${md(s.subtitle)}</p>` : ''}</div>` : '';

B.cover = (s) => {
  const chips = (spec.chapters || []).map((c, i) => `<span class="chip"${an('pop', 1.6 + i * .18)}><b>${String(i + 1).padStart(2, '0')}</b>${esc(c)}</span>`).join('');
  snd('thump', .45, -3); snd('chime', .9, -10);
  return `<div class="cover">
  <div class="cv-l"><div class="kick"${an('left', .3)}>${md(s.kicker || '')}</div>
    <h1${an('tilt', .55, { d: 1.1 })}>${md(s.title)}</h1>
    ${s.subtitle ? `<div class="cv-sub"${an('up', 1.1)}>${md(s.subtitle)}</div>` : ''}
    <div class="chips" data-qa="capítulos">${chips}</div>
    ${s.authors ? `<div class="authors"${an('fade', 2.8)}>${md(s.authors)}</div>` : ''}</div>
  <div class="cv-r"${an('pop', .8, { d: 1.2, float: '12,7,0' })}><div class="ring r1"></div><div class="ring r2"></div>
    <div class="disc">${s.image ? `<img src="${imgSrc(s.image)}">` : icon(s.icon || 'GiWorms', 'big')}</div></div></div>`;
};
B.chapter = (s) => `${snd('whoosh', .05, -4)}${snd('chime', .55, -7)}<div class="chap" style="--c:${col(s.color, 'P')}">
  <div class="band"${an('wipe', .1, { d: 1, e: 'inout' })}></div>
  <div class="cnum"${an('zoom', .25, { d: 1.2 })}>${String(s.num ?? (s.chapter + 1)).padStart(2, '0')}</div>
  <div class="ctext"><div class="ckick"${an('left', .5)}>Parte ${s.num ?? (s.chapter + 1)} de ${(spec.chapters || []).length}</div>
    <h1${an('tilt', .65, { d: 1 })}>${md(s.title)}</h1>${s.subtitle ? `<p${an('up', 1.1)}>${md(s.subtitle)}</p>` : ''}</div>
  ${s.icon ? `<div class="cicon"${an('pop', .9, { float: '10,6,1' })}>${icon(s.icon, 'big')}</div>` : ''}</div>`;

B.bullets = (s) => {
  const fw = s.focus === false ? null : focusWins(s, s.items);
  const side = s.side ? `<div class="side"${an('swing', at(s, s.side.at, 0), { d: 1.1, float: '8,8,0' })}>${s.side.image ? `<div class="sframe ${s.side.shape || ''}"><img src="${imgSrc(s.side.image)}"></div>` : `<div class="sdisc">${icon(s.side.icon, 'big')}</div>`}${s.side.caption ? `<div class="scap">${md(s.side.caption)}</div>` : ''}</div>` : '';
  return `${title(s)}<div class="bul ${s.side ? 'withside' : ''}"><div class="blist" data-qa="lista">${s.items.map((it, i) => `<div class="bi" style="--c:${col(it.color, ['P', 'S', 'P2', 'A'][i % 4])}"${an('left', at(s, it.at, i), { group: fw && 'b', focus: fw && fw[i] })}>
    <div class="bic">${it.icon ? icon(it.icon) : `<b>${i + 1}</b>`}</div><div class="btx">${it.title ? `<h3>${md(it.title)}</h3>` : ''}${it.text ? `<p>${md(it.text)}</p>` : ''}</div></div>`).join('')}</div>${side}</div>`;
};

// capa de mundo con cámara: etiquetas y anillos que no se deforman con el zoom
function worldLayer(s, W, H, inner, kf, marks = [], labels = []) {
  const ov = marks.map((m, i) => `<circle class="wm" data-r="${m.r || 60}" cx="${m.x}" cy="${m.y}" r="${m.r || 60}" style="stroke:${col(m.color, 'EM')}"${an('pop', at(s, m.at, i), { out: m.until !== undefined ? at(s, m.until) : null })}/>`).join('') +
    labels.map((l, i) => `<line class="wll" x1="${l.tx}" y1="${l.ty}" x2="${l.tx}" y2="${l.ty}" data-tx="${l.tx}" data-ty="${l.ty}" data-dx="${l.dx}" data-dy="${l.dy}"${an('fade', at(s, l.at, i) + .2, { out: l.until !== undefined ? at(s, l.until) : null })}/>`).join('');
  const lab = labels.map((l, i) => `<div class="wl" data-tx="${l.tx}" data-ty="${l.ty}" data-dx="${l.dx}" data-dy="${l.dy}"><div class="wl-in ${l.dark ? 'dark' : ''}" style="--c:${col(l.color, 'P')}" data-qa="etiqueta ${i + 1}"${an('pop', at(s, l.at, i) + .35, { out: l.until !== undefined ? at(s, l.until) : null })}>${l.icon ? icon(l.icon) : ''}<span>${md(l.text)}</span></div></div>`).join('');
  return `<div class="cam" data-cam="${J(kf)}" data-w="${W}" data-h="${H}" style="width:${W}px;height:${H}px">${inner}<svg class="wov" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${ov}</svg>${lab}</div>`;
}
const camKf = (s, cam, toWorld, W, H) => { const kf = [[0, W / 2, H / 2, 1]];
  const cl = (v, z, L) => Math.min(L - L / (2 * z), Math.max(L / (2 * z), v));   // el encuadre nunca sale del mundo
  for (const c of cam || []) { const z = c.zoom || 1, [x, y] = toWorld(c.x ?? 50, c.y ?? 50); const t = at(s, c.at); if (Math.abs(z - kf[kf.length - 1][3]) > .15) snd('whoosh', t, -13); kf.push([t, cl(x, z, W), cl(y, z, H), z, c.dur || 2.2]); }
  if (cam && cam.length && cam[0].at === 0) { kf[0] = [0, kf[1][1], kf[1][2], kf[1][3]]; } return kf; };
const labelPos = (l, toWorld) => { const [tx, ty] = l.organ ? l._org : toWorld(l.x, l.y); return Object.assign({}, l, { tx, ty, dx: l.lx !== undefined ? l.lx - tx : (l.dx ?? 160), dy: l.ly !== undefined ? l.ly - ty : (l.dy ?? -90) }); };

B.figure = (s) => {   // imagen o SVG del tema con zoom/paneo de cámara, anillos y etiquetas (x, y en % de la imagen)
  const W = 1700, H = 660, [iw, ih] = imgSize(s.image), pad = 24, sc = Math.min((W - 2 * pad) / iw, (H - 2 * pad) / ih), w = iw * sc, h = ih * sc, x0 = (W - w) / 2, y0 = (H - h) / 2;
  const toWorld = (x, y) => [x0 + x / 100 * w, y0 + y / 100 * h];
  const marks = (s.marks || []).map(m => { const [x, y] = toWorld(m.x, m.y); return Object.assign({}, m, { x, y, r: (m.r || 6) / 100 * w }); });
  const labels = (s.labels || []).map(l => labelPos(l, toWorld));
  return `${title(s)}<div class="figbox" data-qa="figura"${an('tilt', .3, { d: 1 })}>${worldLayer(s, W, H, `<img class="figimg" src="${imgSrc(s.image)}" style="left:${x0}px;top:${y0}px;width:${w}px;height:${h}px">`, camKf(s, s.cam, toWorld, W, H), marks, labels)}</div>${s.caption ? `<div class="figcap"${an('up', at(s, s.captionAt, 0) + .6)}>${md(s.caption)}</div>` : ''}`;
};

B.illus = (s) => {    // escenario 2.5D animado de la biblioteca (capilar, fibra, intestino, estomago, cuerpo); x, y en px (1920×1080)
  const W = 1920, H = 1080, opts = Object.assign({}, s.opts || {}, { stages: (s.stages || []).map(a => at(s, a)) });
  const x0 = opts.x0 || 620;
  if (s.name === 'historia') {   // mini película: los "at" de planos, acciones y utilería pasan a segundos
    const abs = (v) => Array.isArray(v) ? v.map(abs) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => k === 'at' ? ['t', at(s, x)] : [k, abs(x)])) : v;
    opts.shots = abs(s.shots || []).map((sh, i) => { if (i) snd(sh.fx === 'impacto' ? 'thump' : 'whoosh', sh.t, sh.fx === 'impacto' ? 0 : -14); if (sh.fx === 'impacto') snd('reveal', sh.t + .9, -4);
      (sh.props || []).forEach(p => { if (p.icon) p.svg = icon(p.icon, 'x'); }); return sh; });
  }
  if (s.name === 'cuerpo') { opts.x0 = x0; opts.hot = (s.hot || []).map((h, i) => ({ organ: h.organ, color: h.color && col(h.color), t: at(s, h.at, i) })); if (s.route !== undefined) opts.route = at(s, s.route); }
  const toWorld = (x, y) => [x, y];
  const labels = (s.labels || []).map(l => { if (l.organ) { const o = ORGANS[l.organ] || [0, 540]; l = Object.assign({}, l, { _org: [x0 + o[0], o[1]] }); } return labelPos(l, toWorld); });
  const marks = (s.marks || []).map(m => Object.assign({}, m, { r: m.r || 70 }));
  const inner = `<svg class="ill" data-illus="${esc(s.name)}" data-opts="${J(opts)}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"></svg>`;
  return `<div class="illbox full">${worldLayer(s, W, H, inner, camKf(s, s.cam, (x, y) => [x / 100 * W, y / 100 * H], W, H), marks, labels)}</div>
    <div class="vign"></div>${s.title ? `<div class="stitle glass" data-qa="título"${an('left', .15, { snd: '' })}><h2>${md(s.title)}</h2>${s.subtitle ? `<p>${md(s.subtitle)}</p>` : ''}</div>` : ''}
    ${(s.notes || []).map((n, i) => `<div class="inote ${n.pos || 'br'}" style="--c:${col(n.color, 'P')}" data-qa="nota ${i + 1}"${an('right', at(s, n.at, i), { out: n.until !== undefined ? at(s, n.until) : null })}>${n.icon ? icon(n.icon) : ''}<div>${n.title ? `<h3>${md(n.title)}</h3>` : ''}<p>${md(n.text)}</p></div></div>`).join('')}`;
};

B.cycle = (s) => {    // ciclo: nodos en elipse con flechas que se dibujan; el centro muestra el detalle del nodo activo
  const n = s.nodes.length, cx = 960, cy = 555, rx = s.rx || 640, ry = s.ry || 255, ts = s.nodes.map((nd, i) => at(s, nd.at, i)), fw = focusWins(s, s.nodes);
  const pos = s.nodes.map((nd, i) => { const a = -Math.PI / 2 + i / n * 2 * Math.PI; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
  const arcs = s.nodes.map((nd, i) => { if (i === n - 1 && !s.closed) return ''; const j = (i + 1) % n, a0 = -Math.PI / 2 + (i + .2) / n * 2 * Math.PI, a1 = -Math.PI / 2 + (j - .2 + (j === 0 ? n : 0)) / n * 2 * Math.PI, am = (a0 + a1) / 2;
    const p = (a, k = 1) => [cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)]; const [x0, y0] = p(a0), [x1, y1] = p(a1), [xm, ym] = p(am, 1.08);
    return `<path class="arc" d="M${x0},${y0} Q${xm},${ym} ${x1},${y1}" marker-end="url(#ah)"${an('draw', i === n - 1 ? ts[i] + 1 : ts[j] - .5, { d: 1 })}/>`; }).join('');
  return `${title(s)}<svg class="cyc" viewBox="0 0 1920 1080"><defs><marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${col('P')}"/></marker></defs>${arcs}</svg>
  ${s.nodes.map((nd, i) => `<div class="cnode" style="left:${pos[i][0]}px;top:${pos[i][1]}px;--c:${col(nd.color, ['P', 'S', 'P2', 'A'][i % 4])}" data-qa="nodo ${i + 1}"${an('pop', ts[i], { group: 'c', focus: fw[i] })}>
    <div class="cdisc">${icon(nd.icon)}</div><div class="clab"><b>${md(nd.title)}</b>${nd.when ? `<span>${md(nd.when)}</span>` : ''}</div></div>`).join('')}
  ${s.nodes.map((nd, i) => nd.text ? `<div class="ccenter" data-qa="centro ${i + 1}"${an('up', ts[i] + .3, { out: fw[i][0][1] < s.dur - 1 ? fw[i][0][1] - .2 : null })}><p>${md(nd.text)}</p></div>` : '').join('')}`;
};

B.timeline = (s) => {
  const n = s.points.length, xA = 190, xB = 1730, ts = s.points.map((p, i) => at(s, p.at, i));
  const xs = s.points.map((p, i) => p.pos !== undefined ? xA + p.pos / 100 * (xB - xA) : xA + (n === 1 ? .5 : i / (n - 1)) * (xB - xA));
  const cw = Math.min(400, (xB - xA) / Math.max(1, n - 1) - 26), fw = focusWins(s, s.points);
  const segs = xs.slice(1).map((x, i) => `<div class="tseg" style="left:${xs[i]}px;width:${x - xs[i]}px"${an('wipe', ts[i + 1] - .3, { d: .9, e: 'inout' })}></div>`).join('');
  const kf = [[0, xs[0], 501]].concat(ts.map((t, i) => [t, xs[i], 501, 1]));
  return `${title(s)}<div class="tl"><div class="taxis"></div>${segs}
   ${s.points.map((p, i) => `<div class="tpt" style="left:${xs[i]}px;--c:${col(p.color, i === n - 1 ? 'P2' : 'P')}"${an('pop', ts[i], { group: 't', focus: fw[i] })}>
     <div class="tval">${md(p.value)}</div><div class="tdot"></div>
     <div class="tcard" style="width:${cw}px;${xs[i] + cw / 2 > 1860 ? `transform:translateX(${-cw + 1860 - xs[i] + cw / 2 - cw / 2}px)` : xs[i] - cw / 2 < 60 ? `transform:translateX(${60 - xs[i]}px)` : ''}" data-qa="tarjeta ${i + 1}"><b>${md(p.title)}</b>${p.text ? `<p>${md(p.text)}</p>` : ''}</div></div>`).join('')}
   <div class="tcur" data-move="${J(kf)}"></div></div>`;
};

B.mechanism = (s) => {  // patogenia → clínica: cada fila une un mecanismo con lo que se ve en el paciente
  const rows = s.rows, n = rows.length, h = Math.min(165, (650 - 60) / n - 14), fw = focusWins(s, rows);
  return `${title(s)}<div class="mech"><div class="mhead"><span${an('fade', .4)}>${md(s.left || 'Mecanismo (patogenia)')}</span><span${an('fade', .6)}>${md(s.right || 'Lo que ves en el paciente (clínica)')}</span></div>
  ${rows.map((r, i) => { const t = at(s, r.at, i), tc = r.atClin !== undefined ? at(s, r.atClin) : t + 1.4; const y = 70 + i * (h + 14);
    return `<div class="mrow" style="top:${y}px;height:${h}px;--c:${col(r.color, ['P', 'S', 'P2', 'EM'][i % 4])}"${an('none', 0, { group: 'm', focus: fw[i] })}>
      <div class="mcard ml" data-qa="mecanismo ${i + 1}"${an('left', t)}>${r.mech.icon ? `<div class="mic">${icon(r.mech.icon)}</div>` : ''}<div><h3>${md(r.mech.title)}</h3>${r.mech.text ? `<p>${md(r.mech.text)}</p>` : ''}</div></div>
      <svg class="marrow" viewBox="0 0 220 40"><path d="M6,20 L196,20" ${an('draw', tc - .7, { d: .8 })}/><path d="M184,8 L208,20 L184,32" class="mhead2"${an('pop', tc - .1)}/></svg>
      <div class="mcard mr" data-qa="clínica ${i + 1}"${an('right', tc)}>${r.clin.icon ? `<div class="mic">${icon(r.clin.icon)}</div>` : ''}<div><h3>${md(r.clin.title)}</h3>${r.clin.text ? `<p>${md(r.clin.text)}</p>` : ''}</div></div></div>`; }).join('')}</div>`;
};

B.cards = (s) => {
  const cols = s.cols || Math.min(4, s.items.length), fw = s.focus === false ? null : focusWins(s, s.items);
  return `${title(s)}<div class="cards" style="grid-template-columns:repeat(${cols},1fr)">${s.items.map((it, i) => `<div class="card" style="--c:${col(it.color, ['P', 'S', 'P2', 'A'][i % 4])}" data-qa="tarjeta ${i + 1}"${an('tilt', at(s, it.at, i), { group: fw && 'k', focus: fw && fw[i] })}>
    ${it.icon ? `<div class="cic">${icon(it.icon)}</div>` : ''}${it.tag ? `<span class="tag">${md(it.tag)}</span>` : ''}<h3>${md(it.title)}</h3>
    ${(it.lines || []).map(l => `<p>${md(l)}</p>`).join('')}</div>`).join('')}</div>`;
};

B.stats = (s) => `${title(s)}<div class="stats">${s.items.map((it, i) => { const m = String(it.value).match(/^([^\d]*)([\d.,]+)(.*)$/), num = m && +m[2].replace(',', '.'), dec = m && m[2].includes(',') ? m[2].split(',')[1].length : 0;
  return `<div class="stat" style="--c:${col(it.color, ['P', 'S', 'P2', 'A'][i % 4])}" data-qa="cifra ${i + 1}"${an('tilt', at(s, it.at, i), { snd: 'reveal', sndGain: -6 })}>${it.icon ? `<div class="sic">${icon(it.icon)}</div>` : ''}
   <div class="sv">${m && it.count !== false ? `${esc(m[1])}<span${an('none', at(s, it.at, i), { count: num, dec, d: 1.4 })}>0</span>${esc(m[3])}` : esc(it.value)}</div><div class="sl">${md(it.label)}</div></div>`; }).join('')}</div>`;

B.table = (s) => `${title(s)}<div class="tbl" data-qa="tabla"><table><thead><tr${an('fade', .4)}>${s.columns.map(c => `<th>${md(c)}</th>`).join('')}</tr></thead>
  <tbody>${s.rows.map((r, i) => { const cells = Array.isArray(r) ? r : r.cells; return `<tr${an('left', at(s, r.at, i))}>${cells.map((c, j) => `<td class="${j === s.hl ? 'hl' : ''}">${md(c)}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>`;

B.alert = (s) => `${title(s)}<div class="alert ${s.tone || 'danger'}" data-qa="alerta"${an('zoom', at(s, s.at, 0), { snd: s.tone === 'ok' ? 'reveal' : 'alert', sndGain: -4 })}><div class="aic"${an('pop', at(s, s.at, 0) + .4, { float: '5,1.6,0' })}>${icon(s.icon || 'FaTriangleExclamation')}</div>
  <div><h3>${md(s.heading || '')}</h3>${(s.lines || [s.text]).map((l, i) => `<p${an('up', at(s, typeof l === 'object' ? l.at : i, 0) + .5)}>${md(typeof l === 'object' ? l.text : l)}</p>`).join('')}</div></div>`;

B.quote = (s) => `<div class="quote"><div class="qk"${an('fade', .3)}>${md(s.kicker || '')}</div><p data-qa="frase"${an('tilt', at(s, s.at, 0), { d: 1.1 })}>${md(s.text)}</p>${s.foot ? `<div class="qf"${an('up', at(s, s.footAt, 0) + 1)}>${md(s.foot)}</div>` : ''}</div>`;

B.case = (s) => {     // caso clínico prototipo: el paciente a la izquierda, los hallazgos entran uno por uno
  const p = s.patient || {}, fw = focusWins(s, s.items);
  return `${title(s)}<div class="case"><div class="cpat" data-qa="paciente"${an('swing', at(s, p.at, 0), { d: 1.1 })}><div class="cav">${icon(p.icon || 'FaUserInjured')}</div>
    <h3>${md(p.title || '')}</h3>${p.sub ? `<p>${md(p.sub)}</p>` : ''}${(p.chips || []).map(c => `<span class="cchip">${md(c)}</span>`).join('')}</div>
   <div class="cfind" data-qa="hallazgos">${s.items.map((it, i) => `<div class="cf ${it.tone || ''}" style="--c:${col(it.color, it.tone === 'em' ? 'EM' : 'P')}"${an('left', at(s, it.at, i + 1), { group: 'cs', focus: fw[i] })}>
     <div class="cfi">${icon(it.icon || 'FaCircleDot')}</div><div><b>${md(it.title || '')}</b>${it.text ? `<span>${md(it.text)}</span>` : ''}</div></div>`).join('')}
   ${s.question ? `<div class="cq"${an('pop', at(s, s.question.at, s.beats.length - 1))}>${icon('FaCircleQuestion')}<span>${md(s.question.text)}</span></div>` : ''}</div></div>`;
};
B.quiz = (s) => {     // pregunta de repaso: opciones, cuenta regresiva (pausa de la frase) y revelación de la correcta
  const tq = at(s, s.qAt, 0), tr = at(s, s.revealAt, 1), think = Math.max(2, Math.round(tr - (s.beats[s.qAt || 0].t1 + .2)));
  const tc = tr - think; for (let k = 0; k < think; k++) snd('tick', tc + k, -2);
  return `${title(s)}<div class="quiz"><div class="qq" data-qa="pregunta"${an('tilt', tq, { d: 1 })}>${md(s.question)}</div>
   <div class="qopts">${s.options.map((o, i) => `<div class="qo ${i === s.answer ? 'ok' : ''}" data-qa="opción ${i + 1}"${an('up', tq + .9 + i * .25, { snd: 'tick', sndGain: -8, group: 'q', focus: i === s.answer ? [[tr, s.dur]] : null })}>
     <b>${'ABCDE'[i]}</b><span>${md(o)}</span>${i === s.answer ? `<i class="qchk"${an('pop', tr + .1, { snd: 'reveal', sndGain: -3 })}>${icon('FaCheck')}</i>` : ''}</div>`).join('')}</div>
   <div class="qtimer"${an('pop', tc, { out: tr })}><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="qtr"/><circle cx="60" cy="60" r="52" class="qtf"${an('draw', tc, { d: think, e: 'lin', snd: '' })}/></svg><span${an('none', tc, { countdown: think, d: think })}>${think}</span></div>
   ${s.explain ? `<div class="qexp" data-qa="explicación"${an('up', tr + .8)}>${icon('FaLightbulb')}<span>${md(s.explain)}</span></div>` : ''}</div>`;
};
B.end = (s) => `${title(s)}<div class="endg"><ol class="take" data-qa="claves">${(s.items || []).map((it, i) => `<li${an('left', at(s, it.at, i))}><b>${i + 1}</b><span>${md(it.text || it)}</span></li>`).join('')}</ol>
  ${s.sources ? `<div class="srcs" data-qa="fuentes"${an('fade', at(s, s.sourcesAt, 0))}><h4>Fuentes</h4>${s.sources.map(x => `<p>${md(x)}</p>`).join('')}</div>` : ''}</div>`;

// pregunta en flujo: aparece arriba, la narración la responde enseguida; no detiene el video
function askHtml(s) { return (s.ask || []).map((q, i) => { const t = at(s, q.at, 0), u = q.until !== undefined ? at(s, q.until) : null;
  return `<div class="ask" data-qa="pregunta ${i + 1}"${an('down', t, { out: u ?? Math.min(s.dur - 1, t + (q.dur || 6)), snd: 'pop', sndGain: -4 })}>${icon('FaCircleQuestion')}<span>${md(q.text)}</span></div>`; }).join(''); }

// ------------------------------------------------------------------ 4. HTML de cada escena
const FONTS = [['Bebas Neue', 'bebas-neue', 400], ['Montserrat', 'montserrat', 600], ['Montserrat', 'montserrat', 800], ['Montserrat', 'montserrat', 900], ['Poppins', 'poppins', 400], ['Poppins', 'poppins', 600], ['Poppins', 'poppins', 700]]
  .map(([f, p, w]) => `@font-face{font-family:'${f}';font-weight:${w};src:url(${fileUrl(path.join(CACHE, '@fontsource', p, 'files', `${p}-latin-${w}-normal.woff2`))}) format('woff2')}`).join('\n');
const CSS = fs.readFileSync(path.join(HERE, 'estilo.css'), 'utf8');
const vars = `:root{${Object.entries(T).map(([k, v]) => `--${k}:#${v}`).join(';')}}`;
const motifSvg = (i) => `<svg viewBox="0 0 100 40" width="${120 + (i % 3) * 40}"><path d="M5,20 C20,${i % 2 ? 5 : 35} 35,${i % 2 ? 35 : 5} 50,20 S80,${i % 2 ? 5 : 35} 95,20" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>`;
function sceneHtml(s) {
  if (!B[s.type]) throw new Error(`Escena ${s.idx}: tipo desconocido "${s.type}"`);
  CUR = s; s.sfx = []; s.ambient = s.ambient !== undefined ? s.ambient : (s.type === 'illus' ? AMBIENT[s.name] : null);
  for (const e of s.sfxExtra || []) snd(e.name, at(s, e.at), e.gain || 0);   // efectos manuales del spec
  const body = B[s.type](s) + askHtml(s), cues = cuesOf(s);
  const TR = s.transition || spec.transition || 'zoom', pt = (v) => v ? [v[0] <= 100 && v[1] <= 100 && !v.px ? v[0] * 19.2 : v[0], v[0] <= 100 && v[1] <= 100 && !v.px ? v[1] * 10.8 : v[1]] : null;
  const nxt = scenes[s.idx]; if (TR === 'zoom' && nxt) snd('whoosh', s.dur - .75, -12);
  CUR = null;
  s.sfx.sort((a, b) => a[0] - b[0]); s.sfx = s.sfx.filter((e, i, A) => !A.slice(0, i).some(p => Math.abs(p[0] - e[0]) < .12)).slice(0, 60);
  const ch = spec.chapters || [], ci = s.chapter;
  const hud = s.type === 'cover' ? '' : `<div class="hud-chap">${ci !== undefined && ci >= 0 ? `<b>${String(ci + 1).padStart(2, '0')}</b>${esc(ch[ci] || '')}` : ''}</div><div class="hud-brand">${esc(spec.brand || spec.title || '')}</div>`;
  const ticks = ch.map((c, i) => { const f = scenes.find(x => x.chapter === i); return f ? `<u style="left:${(100 * f.offset / TOTAL).toFixed(2)}%"></u>` : ''; }).join('');
  const R = (n) => { let x = n * 9301 + 49297; return () => (x = (x * 9301 + 49297) % 233280) / 233280; }, rr = R(7);
  const motifs = Array.from({ length: 9 }, (_, i) => `<div class="motif" data-x="${Math.round(rr() * 2000)}" data-y="${Math.round(rr() * 1000)}">${motifSvg(i)}</div>`).join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>${FONTS}\n${vars}\n${CSS}</style></head><body class="t-${esc(s.type)}">
<div id="bg"><div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div>${motifs}</div>
<div id="stage">${body}</div>
<div id="hud">${hud}<div id="prog"><i></i>${ticks}</div></div>
${spec.subtitles === 'srt' ? '' : '<div id="subs"><span></span></div>'}
<script>window.SCENE=${JSON.stringify({ dur: s.dur, offset: s.offset, total: TOTAL, cues, safeBottom: 905, trans: TR, first: s.idx === 1, exit: pt(s.zoomTo), enter: pt(s.zoomFrom || (scenes[s.idx - 2] && scenes[s.idx - 2].zoomTo ? [50, 50] : null)) })};window.ORGANS=${JSON.stringify(ORGANS)};</script>
<script src="${fileUrl(path.join(HERE, 'historia.js'))}"></script><script src="${fileUrl(path.join(HERE, 'diagnostico.js'))}"></script><script src="${fileUrl(path.join(HERE, 'runtime.js'))}"></script></body></html>`;
}
for (const s of scenes) { s.html = path.join(OUT, '_build', `s${String(s.idx).padStart(2, '0')}.html`); fs.writeFileSync(s.html, sceneHtml(s)); }

// guion y subtítulos globales
const srtT = (t) => { const ms = Math.round(t * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
let srt = '', k = 1; for (const s of scenes) for (const c of cuesOf(s)) srt += `${k++}\n${srtT(s.offset + c.t0)} --> ${srtT(s.offset + c.t1)}\n${c.text}\n\n`;
fs.writeFileSync(path.join(OUT, NAME + '.srt'), srt);
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
fs.writeFileSync(path.join(OUT, 'guion.md'), `# ${spec.title || NAME} — guion\n\nDuración total: ${mmss(TOTAL)}\n\n` + scenes.map(s => `## ${s.idx}. [${mmss(s.offset)}] ${plain(s.title || s.type)} (${s.type})\n\n${s.beats.map(b => `*[${b.tono}${b.tono !== '—' ? ` ${b.rate} ${b.pitch}${b.gain ? ` ${b.gain > 0 ? '+' : ''}${b.gain} dB` : ''}${b.enfasis && b.enfasis.length ? ` · énfasis: ${b.enfasis.map(e => b.spk.slice(e.p0, e.p1).replace(/[^\p{L}\p{N}]+$/u, '') + (e.pre ? ' (pausa antes)' : '')).join(', ')}` : ''}` : ''}]* ${plain(b.say)}`).join('\n\n')}\n`).join('\n'));
console.log(`Línea de tiempo: ${scenes.length} escenas, ${mmss(TOTAL)} (${Math.round(TOTAL * FPS)} fotogramas a ${FPS} fps)`);
warns.forEach(w => console.warn('AVISO:', w));
{ const c = {}; for (const s of scenes) for (const b of s.beats) c[b.tono] = (c[b.tono] || 0) + 1;
  console.log('Prosodia: ' + Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ') + ' (detalle por frase en guion.md)'); }

// ------------------------------------------------------------------ 5. render
const { chromium } = req('playwright');
async function openPage(browser, s) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'error') console.warn(`  [escena ${s.idx}] ${m.text()}`); });
  page.on('pageerror', e => console.warn(`  [escena ${s.idx}] ERROR JS: ${e.message}`));
  await page.goto(fileUrl(s.html)); await page.waitForFunction('window.__ready === true', null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  return page;
}
function sceneAudio(s, out) {   // voz (silencio inicial + frases + pausas + cola) + efectos + ambiente, a duración exacta
  const args = ['-y', '-v', 'error'], f = []; let n = 0; const lab = [];
  const sil = (d) => { args.push('-f', 'lavfi', '-t', d.toFixed(3), '-i', 'anullsrc=r=48000:cl=mono'); lab.push(`[${n}:a]`); n++; };
  if (!s.beats.length) sil(s.dur); else {
    sil(s.beats[0].t0);
    s.beats.forEach((b, i) => { const segEnd = i < s.beats.length - 1 ? s.beats[i + 1].t0 : s.dur; args.push('-i', b.file);
      f.push(`[${n}:a]aresample=48000,aformat=channel_layouts=mono,volume=${b.gain || 0}dB,apad=whole_dur=${(segEnd - b.t0).toFixed(3)}[a${n}]`); lab.push(`[a${n}]`); n++; });
  }
  f.push(`${lab.join('')}concat=n=${lab.length}:v=0:a=1[voz]`);
  const mix = ['[voz]'], vol = spec.sfxVolume ?? -12;
  for (const [t, name, g] of s.sfx || []) { const fl = path.join(SFXDIR, name + '.wav'); if (!fs.existsSync(fl) || t >= s.dur) continue;
    args.push('-i', fl); f.push(`[${n}:a]adelay=${Math.round(t * 1000)}:all=1,volume=${vol + g}dB[e${n}]`); mix.push(`[e${n}]`); n++; }
  if (s.ambient && fs.existsSync(path.join(SFXDIR, s.ambient + '.wav'))) {
    args.push('-stream_loop', '-1', '-i', path.join(SFXDIR, s.ambient + '.wav'));
    f.push(`[${n}:a]atrim=0:${s.dur.toFixed(3)},afade=t=in:d=1.2,afade=t=out:st=${Math.max(0, s.dur - 1.2).toFixed(3)}:d=1.2,volume=${spec.ambientVolume ?? -24}dB[e${n}]`); mix.push(`[e${n}]`); n++;
  }
  f.push(`${mix.join('')}amix=inputs=${mix.length}:normalize=0:duration=first,atrim=0:${s.dur.toFixed(3)},alimiter=limit=0.95[out]`);
  args.push('-filter_complex', f.join(';'), '-map', '[out]', '-c:a', 'pcm_s16le', out);
  const r = spawnSync('ffmpeg', args, { encoding: 'utf8' }); if (r.status) throw new Error('Audio escena ' + s.idx + ': ' + r.stderr);
}
async function renderScene(browser, s) {
  const page = await openPage(browser, s), cdp = await page.context().newCDPSession(page);
  const wav = path.join(OUT, '_build', `s${s.idx}.wav`), mp4 = path.join(OUT, '_build', `s${String(s.idx).padStart(2, '0')}.mp4`);
  sceneAudio(s, wav);
  const frames = Math.round(s.dur * FPS);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', wav,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-t', s.dur.toFixed(3), mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, ko) => ff.on('close', c => c ? ko(new Error('ffmpeg escena ' + s.idx)) : ok()));
  for (let i = 0; i < frames; i++) {
    await page.evaluate(t => window.seek(t), i / FPS);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92, optimizeForSpeed: true });
    if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done; await page.close(); s.mp4 = mp4;
}
// --narracion: solo el audio final (voz con prosodia + efectos + ambiente), sin renderizar imagen: para escuchar el tono
if (NARRACION) {
  const todo = scenes.filter(s => !only || only.has(s.idx)), list = path.join(OUT, '_build', 'narracion.txt');
  todo.forEach(s => sceneAudio(s, path.join(OUT, '_build', `n${s.idx}.wav`)));
  fs.writeFileSync(list, todo.map(s => `file '${path.join(OUT, '_build', `n${s.idx}.wav`)}'`).join('\n'));
  const outA = path.join(OUT, NAME + '-narracion.mp3');
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'libmp3lame', '-q:a', '3', outA], { encoding: 'utf8' });
  if (r.status) throw new Error(r.stderr);
  console.log('Narración: ' + outA); process.exit(0);
}
(async () => {
  const browser = await chromium.launch({ args: ['--disable-web-security', '--allow-file-access-from-files', '--font-render-hinting=none'] });
  const todo = scenes.filter(s => !only || only.has(s.idx));
  if (PREVIEW) {
    const pdir = path.join(OUT, 'preview'); fs.mkdirSync(pdir, { recursive: true });
    for (const s of todo) {
      const page = await openPage(browser, s);
      const times = s.beats.length ? s.beats.map(b => Math.min(s.dur - .5, b.t1 + .1)) : [s.dur / 2];
      for (const [i, t] of times.entries()) { await page.evaluate(t => window.seek(t), t); await page.screenshot({ path: path.join(pdir, `s${String(s.idx).padStart(2, '0')}_${i}.png`) }); }
      await page.evaluate(t => window.seek(t), s.dur - .6);
      const q = await page.evaluate(() => window.qa()); q.forEach(x => console.warn(`QA escena ${s.idx} (${s.type}): ${x}`));
      await page.close();
    }
    console.log('Previews en', pdir);
  } else {
    const t0 = Date.now(), queue = [...todo].sort((a, b) => b.dur - a.dur); let doneN = 0;
    await Promise.all(Array.from({ length: WORKERS }, async () => { let s; while ((s = queue.shift())) { await renderScene(browser, s); console.log(`  escena ${s.idx} lista (${++doneN}/${todo.length}, ${Math.round((Date.now() - t0) / 1000)} s)`); } }));
    const list = path.join(OUT, '_build', 'lista.txt');
    fs.writeFileSync(list, todo.map(s => `file '${s.mp4}'`).join('\n'));
    const final = path.join(OUT, NAME + (only ? '_parcial' : '') + '.mp4');
    const args = ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list];
    if (!only) args.push('-i', path.join(OUT, NAME + '.srt'), '-map', '0', '-map', '1', '-c', 'copy', '-c:s', 'mov_text', '-metadata:s:s:0', 'language=spa'); else args.push('-c', 'copy');
    args.push('-movflags', '+faststart', final);
    const r = spawnSync('ffmpeg', args, { stdio: 'inherit' }); if (r.status) process.exit(1);
    console.log(`Video: ${final} (${mmss(TOTAL)}; render ${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
