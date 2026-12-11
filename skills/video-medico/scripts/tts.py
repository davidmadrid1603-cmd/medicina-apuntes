#!/usr/bin/env python3
"""tts.py — voz de video-medico. Uso: python3 tts.py trabajos.json
trabajos.json = {"engine": "edge"|"espeak"|"silent", "voice": "...", "rate": "+0%", "pitch": "+0Hz",
                 "jobs": [{"id": "...", "text": "...", "out": "/ruta/archivo.mp3", "rate": "-5%", "pitch": "+3Hz",
                          "parts": [{"text", "rate", "pitch", "gap"}]}]  (rate/pitch por frase y fragmentos con silencio: prosodia.js), "result": "/ruta/duraciones.json"}
Escribe un audio por trabajo (salta los que ya existen: caché por hash) y guarda {id: duración_en_segundos}.
Con edge, junto a cada audio guarda <audio>.words.json = [[inicio_s, fin_s, palabra], ...] para los subtítulos karaoke.
"""
import asyncio, json, os, subprocess, sys, shutil

cfg = json.load(open(sys.argv[1], encoding='utf-8'))
engine, voice = cfg.get('engine', 'edge'), cfg.get('voice', 'es-MX-JorgeNeural')
rate, pitch = cfg.get('rate', '+0%'), cfg.get('pitch', '+0Hz')
jobs = [j for j in cfg['jobs'] if not (os.path.exists(j['out']) and os.path.getsize(j['out']) > 800 and (engine != 'edge' or os.path.exists(j['out'] + '.words.json')))]


def dur(f):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True)
    return float(r.stdout.strip())


async def edge_all():
    import edge_tts
    proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
    sem = asyncio.Semaphore(4)

    async def synth(text, out, r, p):   # una llamada a Edge → mp3 + tiempos por palabra
        tmp, words = out + '.part', []
        c = edge_tts.Communicate(text, voice, rate=r, pitch=p, proxy=proxy, boundary='WordBoundary')
        with open(tmp, 'wb') as f:
            async for ch in c.stream():
                if ch['type'] == 'audio':
                    f.write(ch['data'])
                elif ch['type'] == 'WordBoundary':
                    words.append([ch['offset'] / 1e7, (ch['offset'] + ch['duration']) / 1e7, ch['text']])
        if os.path.getsize(tmp) < 800:
            raise RuntimeError('audio vacío')
        os.replace(tmp, out)
        return words

    async def one(j):
        if j.get('parts'):   # respiración: fragmentos generados por separado y unidos con silencio real
            files, words, t = [], [], 0.0
            for i, pt in enumerate(j['parts']):
                f = f"{j['out']}.{i}.mp3"
                async with sem:
                    for k in range(5):
                        try:
                            w = await synth(pt['text'], f, pt.get('rate', rate), pt.get('pitch', pitch)); break
                        except Exception as e:
                            print(f"  reintento {k + 1} {j['id']}.{i}: {e}", file=sys.stderr); await asyncio.sleep(2 * (k + 1))
                    else:
                        raise SystemExit(f"No se pudo generar la voz de {j['id']}. ¿Está permitido speech.platform.bing.com?")
                words += [[a + t, b + t, x] for a, b, x in w]
                t += dur(f) + pt['gap']; files.append((f, pt['gap']))
            args, filt, n = ['ffmpeg', '-y', '-v', 'error'], '', 0
            for f, g in files:
                args += ['-i', f]; filt += f'[{n}:a]aresample=24000,aformat=channel_layouts=mono[a{n}];'; n += 1
                if g > 0:
                    args += ['-f', 'lavfi', '-t', str(g), '-i', 'anullsrc=r=24000:cl=mono']; filt += f'[{n}:a]anull[a{n}];'; n += 1
            filt += ''.join(f'[a{i}]' for i in range(n)) + f'concat=n={n}:v=0:a=1[o]'
            subprocess.run(args + ['-filter_complex', filt, '-map', '[o]', '-c:a', 'libmp3lame', '-q:a', '2', j['out'] + '.tmp.mp3'], check=True)
            for f, _ in files: os.remove(f)
            json.dump(words, open(j['out'] + '.words.json', 'w'), ensure_ascii=False)
            os.replace(j['out'] + '.tmp.mp3', j['out'])
            print(f"  voz {j['id']} ({len(files)} fragmentos)", file=sys.stderr)
            return
        async with sem:
            for k in range(5):
                try:
                    words = await synth(j['text'], j['out'], j.get('rate', rate), j.get('pitch', pitch))
                    json.dump(words, open(j['out'] + '.words.json', 'w'), ensure_ascii=False)
                    print(f"  voz {j['id']}", file=sys.stderr)
                    return
                except Exception as e:
                    print(f"  reintento {k + 1} {j['id']}: {e}", file=sys.stderr)
                    await asyncio.sleep(2 * (k + 1))
            raise SystemExit(f"No se pudo generar la voz de {j['id']}. ¿Está permitido speech.platform.bing.com?")
    await asyncio.gather(*(one(j) for j in jobs))


if engine == 'edge':
    asyncio.run(edge_all())
elif engine == 'espeak':
    if not shutil.which('espeak-ng'):
        raise SystemExit('Falta espeak-ng (apt-get install -y espeak-ng)')
    for j in jobs:
        wav = j['out'] + '.wav'
        subprocess.run(['espeak-ng', '-v', 'es-419', '-s', '160', '-w', wav, j['text']], check=True)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, j['out']], check=True)
        os.remove(wav)

res = {}
for j in cfg['jobs']:
    if engine == 'silent':
        res[j['id']] = round(0.35 + len(j['text'].split()) / 2.6, 3)   # ~156 palabras por minuto
    else:
        res[j['id']] = dur(j['out'])
json.dump(res, open(cfg['result'], 'w'), indent=1)
