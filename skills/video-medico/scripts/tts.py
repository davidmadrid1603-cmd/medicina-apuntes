#!/usr/bin/env python3
"""tts.py — voz de video-medico. Uso: python3 tts.py trabajos.json
trabajos.json = {"engine": "edge"|"espeak"|"silent", "voice": "...", "rate": "+0%", "pitch": "+0Hz",
                 "jobs": [{"id": "...", "text": "...", "out": "/ruta/archivo.mp3"}], "result": "/ruta/duraciones.json"}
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

    async def one(j):
        async with sem:
            for k in range(5):
                try:
                    tmp, words = j['out'] + '.part', []
                    c = edge_tts.Communicate(j['text'], voice, rate=rate, pitch=pitch, proxy=proxy, boundary='WordBoundary')
                    with open(tmp, 'wb') as f:
                        async for ch in c.stream():
                            if ch['type'] == 'audio':
                                f.write(ch['data'])
                            elif ch['type'] == 'WordBoundary':
                                words.append([ch['offset'] / 1e7, (ch['offset'] + ch['duration']) / 1e7, ch['text']])
                    if os.path.getsize(tmp) < 800:
                        raise RuntimeError('audio vacío')
                    json.dump(words, open(j['out'] + '.words.json', 'w'), ensure_ascii=False)
                    os.replace(tmp, j['out'])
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
