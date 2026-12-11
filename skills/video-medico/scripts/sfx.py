#!/usr/bin/env python3
"""sfx.py — efectos de sonido sintetizados de video-medico (sin archivos externos ni licencias).
Uso: python3 sfx.py carpeta   → escribe <nombre>.wav (48 kHz, mono) si aún no existe.

Efectos puntuales (se disparan con eventos de la animación):
  pop      aparece una etiqueta o un nodo          tick   entra un ítem de lista, fila o tarjeta
  swish    se dibuja una flecha                    whoosh movimiento de cámara / transición
  chime    entrada de capítulo                     alert  alerta clínica (urgencia)
  reveal   cifra grande o dato clave               thump  golpe grave (portada)
Ambientes en bucle (fondo de los escenarios ilustrados):
  flow     flujo sanguíneo pulsátil (capilar)      bubbles  burbujas ácidas (estómago)
  gurgle   peristalsis (intestino)                 heartbeat latido (cuerpo)
  hum      zumbido tisular grave (fibra muscular)
"""
import os, sys, wave
import numpy as np

SR = 48000
out = sys.argv[1] if len(sys.argv) > 1 else '.'
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(7)
t_ = lambda d: np.arange(int(SR * d)) / SR


def lowpass(x, fc):
    """filtro de un polo; fc puede ser un arreglo (barrido)."""
    fc = np.broadcast_to(np.asarray(fc, dtype=float), x.shape)
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.zeros_like(x); acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def env(n, att, dec):
    e = np.ones(n); a = int(SR * att)
    if a: e[:a] = np.linspace(0, 1, a)
    e *= np.exp(-np.maximum(0, np.arange(n) - a) / (SR * dec))
    return e


def norm(x, peak=0.8):
    m = np.max(np.abs(x)) or 1
    return x / m * peak


def save(name, x, peak=0.8):
    f = os.path.join(out, name + '.wav')
    if os.path.exists(f):
        return
    x = norm(x, peak)
    fade = min(len(x) // 4, int(SR * .01))
    x[-fade:] *= np.linspace(1, 0, fade)
    with wave.open(f, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def loop_fade(x, d=.25):
    """bucle sin clic: mezcla el final con el principio."""
    n = int(SR * d); y = x[:-n].copy(); y[:n] = y[:n] * np.linspace(0, 1, n) + x[-n:] * np.linspace(1, 0, n); return y


# ---------- puntuales
t = t_(.16); f = 700 + 900 * (1 - np.exp(-t / .03))
save('pop', np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), .002, .035) + .3 * np.sin(2 * np.pi * 2 * np.cumsum(f) / SR) * env(len(t), .001, .015), .55)
t = t_(.08); save('tick', np.sin(2 * np.pi * 1850 * t) * env(len(t), .001, .012) + .4 * rng.standard_normal(len(t)) * env(len(t), 0, .004), .4)
t = t_(.45); n = rng.standard_normal(len(t)); e = np.sin(np.pi * t / t[-1]) ** 2
save('swish', lowpass(n, 600 + 4000 * t / t[-1]) * e, .45)
t = t_(1.0); n = rng.standard_normal(len(t)); e = np.sin(np.pi * (t / t[-1]) ** .7) ** 2
save('whoosh', lowpass(n, 300 + 1800 * np.sin(np.pi * t / t[-1])) * e, .5)
t = t_(1.8); save('chime', sum(a * np.sin(2 * np.pi * fr * t) * env(len(t), .004, dc) for fr, a, dc in [(659.3, 1, .7), (987.8, .6, .5), (1318.5, .35, .35), (1975.5, .15, .25)]), .5)
t = t_(.5); tone = lambda fr, st: np.where((t >= st) & (t < st + .14), np.sin(2 * np.pi * fr * t), 0) * np.exp(-np.maximum(0, t - st) / .09)
save('alert', tone(392, 0) + tone(311, .18), .55)
t = t_(.7); f = 520 + 520 * (1 - np.exp(-t / .08))
save('reveal', np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), .005, .18) + .5 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * env(len(t), .005, .12), .5)
t = t_(.6); save('thump', np.sin(2 * np.pi * (60 + 60 * np.exp(-t / .05)) * t) * env(len(t), .002, .15), .8)

# ---------- ambientes (4 s, en bucle)
D = 4.25
t = t_(D); b = np.cumsum(rng.standard_normal(len(t))); b -= lowpass(b, 2)
save('flow', loop_fade(lowpass(b, 260) * (.55 + .45 * np.sin(2 * np.pi * 1.0625 * t) ** 2)), .6)
x = np.zeros(len(t))
for _ in range(34):
    st = rng.uniform(0, D - .2); d = rng.uniform(.04, .1); f0 = rng.uniform(300, 700); i0 = int(st * SR); tt = t_(d)
    x[i0:i0 + len(tt)] += np.sin(2 * np.pi * np.cumsum(f0 * (1 + 2.2 * tt / d)) / SR) * env(len(tt), .002, d / 3) * rng.uniform(.3, 1)
save('bubbles', loop_fade(x), .55)
x = lowpass(rng.standard_normal(len(t)), 180) * (.3 + .7 * np.clip(np.sin(2 * np.pi * .47 * t), 0, 1) ** 3)
for _ in range(6):
    st = rng.uniform(0, D - .4); d = .3; f0 = rng.uniform(90, 160); i0 = int(st * SR); tt = t_(d)
    x[i0:i0 + len(tt)] += .3 * np.sin(2 * np.pi * np.cumsum(f0 * (1 + .8 * np.sin(2 * np.pi * 9 * tt))) / SR) * env(len(tt), .03, .1)
save('gurgle', loop_fade(x), .55)
t = t_(1.0); thud = lambda st, a: a * np.sin(2 * np.pi * 52 * t) * np.exp(-np.maximum(0, t - st) / .07) * (t >= st)
save('heartbeat', thud(0, 1) + thud(.28, .7), .8)
t = t_(D); save('hum', loop_fade(lowpass(rng.standard_normal(len(t)), 90) + .15 * np.sin(2 * np.pi * 55 * t)), .5)
print('OK efectos en', out)
