#!/usr/bin/env python3
"""acento.py — énfasis LOCAL sobre la voz ya generada, como lo hace una persona.

Edge TTS solo permite cambiar velocidad y tono de la frase entera. Subir el tono de toda la frase suena a
"otra voz". Una persona, en cambio, enfatiza UNA palabra: alarga su sílaba tónica, la sube un poco, la dice
más fuerte y a veces deja un micro-silencio antes. El resto de la frase lo dice un poco más rápido (rubato).

Con los tiempos de cada palabra (WordBoundary de Edge) y la sílaba tónica deducida de la ortografía:
  - Rubber Band R3 con mapa de tiempo: estira la sílaba tónica de la palabra enfatizada y comprime levemente
    las palabras funcionales (de, que, el…). El resto queda casi igual.
  - Mapa de tono CON CONSERVACIÓN DE FORMANTES (-F): acento tonal solo en esa palabra (sube hacia la tónica
    y vuelve). El timbre no cambia: sigue siendo la misma voz.
  - Ganancia suave (+dB) sobre la tónica y silencio real antes de la palabra si se pide.

Uso como módulo: procesar(mp3_entrada, words, enfasis, mp3_salida) → words remapeados
  enfasis = [{"i": índice de palabra, "fuerza": 0-1.5, "pre": segundos de silencio antes}]
Uso CLI (prueba): python3 acento.py entrada.mp3 entrada.words.json salida.mp3 "nadie" "miles:0.2"
"""
import json, os, re, subprocess, sys, tempfile, unicodedata
import numpy as np

SR = 24000
FUNCIONALES = set('de del la las el los lo un una unos unas y e o u a al en con por para que se su sus es son '
                  'le les me te nos mi tu ni si pero como más muy ya cuando donde porque'.split())


def silabas(w):
    """Sílabas aproximadas (núcleos vocálicos, con diptongos) y la tónica. → (n, índice_tónica)."""
    p = unicodedata.normalize('NFC', w.lower())
    p = re.sub(r'[^a-záéíóúüñ]', '', p)
    if not p:
        return 1, 0
    # núcleos: grupos de vocales; un grupo con dos fuertes (a e o, o acentuadas débiles) es hiato → 2 núcleos
    nucleos = []
    for m in re.finditer(r'[aeiouáéíóúü]+', p):
        g, k = m.group(), 0
        partes = [g]
        if len(g) > 1:
            partes, cur = [], ''
            for ch in g:
                fuerte = ch in 'aeoáéóíú'
                if cur and fuerte and any(c in 'aeoáéóíú' for c in cur):
                    partes.append(cur); cur = ch
                else:
                    cur += ch
            partes.append(cur)
        for q in partes:
            nucleos.append((m.start() + k, q)); k += len(q)
    n = max(1, len(nucleos))
    for i, (_, q) in enumerate(nucleos):
        if any(c in 'áéíóú' for c in q):
            return n, i
    if n == 1:
        return 1, 0
    return n, (n - 2 if p[-1] in 'aeiouns' else n - 1)


def leer(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def escribir_wav(a, f):
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', f], input=a.astype(np.float32).tobytes(), check=True)


def procesar(src, words, enfasis, out, estirar=1.45, semitonos=2.2, ganancia_db=2.5, comprimir=0.9):
    a = leer(src)
    N = len(a)
    if not enfasis:
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src, out], check=True)
        return words
    E = {e['i']: e for e in enfasis}
    # ---- mapa de tiempo: puntos (frame_origen, frame_destino); factor por tramo
    tramos = []   # (t0, t1, factor) en segundos de origen
    acentos = []  # (t0, t1, tónica0, tónica1, fuerza)
    for i, (t0, t1, txt) in enumerate(words):
        d = t1 - t0
        if d <= 0.03:
            continue
        if i in E:
            f = E[i].get('fuerza', 1)
            n, k = silabas(txt)
            s0, s1 = t0 + d * k / n, t0 + d * (k + 1) / n
            if n == 1:
                s0, s1 = t0 + d * .15, t1 - d * .1
            tramos += [(t0, s0, 1 + .08 * f), (s0, s1, 1 + (estirar - 1) * f), (s1, t1, 1 + .1 * f)]
            acentos.append((t0, t1, s0, s1, f))
        elif re.sub(r'\W', '', txt.lower()) in FUNCIONALES:
            tramos.append((t0, t1, comprimir))
    tramos = sorted(t for t in tramos if t[1] - t[0] > .005)
    pts, src_t, dst_t = [(0, 0)], 0.0, 0.0
    for t0, t1, f in tramos:
        if t0 < src_t:
            continue
        dst_t += t0 - src_t; pts.append((t0, dst_t))
        dst_t += (t1 - t0) * f; pts.append((t1, dst_t)); src_t = t1
    total_src = N / SR
    dst_t += total_src - src_t
    pts.append((total_src, dst_t))
    xs, ys = np.array([p[0] for p in pts]), np.array([p[1] for p in pts])
    remap = lambda t: float(np.interp(t, xs, ys))
    # ---- mapa de tono: curva suave cada 10 ms (sube hacia la tónica, pico al centro, vuelve al final)
    pitch = np.zeros(int(total_src * 100) + 1)
    tt = np.arange(len(pitch)) / 100
    for t0, t1, s0, s1, f in acentos:
        pk, c = semitonos * f, (s0 + s1) / 2
        sube = (tt >= t0 - .06) & (tt < c)
        pitch[sube] = np.maximum(pitch[sube], pk * np.sin(np.pi / 2 * np.clip((tt[sube] - t0 + .06) / max(.05, c - t0 + .06), 0, 1)) ** 2)
        baja = (tt >= c) & (tt < t1 + .08)
        pitch[baja] = np.maximum(pitch[baja], pk * np.cos(np.pi / 2 * np.clip((tt[baja] - c) / max(.05, t1 + .08 - c), 0, 1)) ** 2)
    with tempfile.TemporaryDirectory() as td:
        w_in, w_out = os.path.join(td, 'in.wav'), os.path.join(td, 'out.wav')
        escribir_wav(a, w_in)
        with open(os.path.join(td, 'tm.txt'), 'w') as fh:
            for x, y in pts[1:-1]:
                fh.write(f'{int(round(x * SR))} {int(round(y * SR))}\n')
        with open(os.path.join(td, 'pm.txt'), 'w') as fh:
            for i in range(0, len(pitch), 1):
                fh.write(f'{int(i * SR / 100)} {pitch[i]:.3f}\n')
        cmd = ['rubberband', '-3', '-F', '-q', '-D', f'{dst_t:.4f}', '--timemap', os.path.join(td, 'tm.txt'), '--pitchmap', os.path.join(td, 'pm.txt'), w_in, w_out]
        subprocess.run(cmd, check=True, capture_output=True)
        b = leer(w_out)
    # ---- ganancia suave sobre la tónica (en tiempo de destino)
    g = np.ones(len(b), np.float32)
    tb = np.arange(len(b)) / SR
    for t0, t1, s0, s1, f in acentos:
        a0, a1 = remap(s0) - .04, remap(s1) + .06
        env = np.clip(np.minimum((tb - a0) / .05, (a1 - tb) / .07), 0, 1)
        g = np.maximum(g, 1 + (10 ** (ganancia_db * f / 20) - 1) * np.sin(np.pi / 2 * env) ** 2)
    b = b * g
    # ---- micro-silencios antes de las palabras pedidas (corte con fundido de 8 ms)
    nuevos = [[remap(t0), remap(t1), txt] for t0, t1, txt in words]
    for i in sorted((e['i'] for e in enfasis if e.get('pre')), reverse=True):
        pre = E[i]['pre']; t = nuevos[i][0] - .015
        k = int(max(0, t) * SR); fd = int(.008 * SR)
        b[max(0, k - fd):k] *= np.linspace(1, 0, min(fd, k))
        b[k:k + fd] *= np.linspace(0, 1, len(b[k:k + fd]))
        b = np.concatenate([b[:k], np.zeros(int(pre * SR), np.float32), b[k:]])
        for w in nuevos[i:]:
            w[0] += pre; w[1] += pre
    b = b / max(1, np.abs(b).max() / .97)
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, 'o.wav'); escribir_wav(b, w)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-c:a', 'libmp3lame', '-q:a', '2', out], check=True)
    return [[round(x, 3), round(y, 3), t] for x, y, t in nuevos]


if __name__ == '__main__':
    src, wf, out, *pal = sys.argv[1:]
    words = json.load(open(wf))
    enf = []
    for p in pal:
        name, _, pre = p.partition(':')
        i = next(i for i, w in enumerate(words) if w[2].lower().strip('.,:;') == name.lower())
        enf.append({'i': i, 'fuerza': 1, 'pre': float(pre or 0)})
    nw = procesar(src, words, enf, out)
    json.dump(nw, open(out + '.words.json', 'w'), ensure_ascii=False)
    for t in ('nadie', 'miles', 'Trichinella', 'jabalí', 'músculo', 'bocado', 'algo'):
        print(t, silabas(t))
