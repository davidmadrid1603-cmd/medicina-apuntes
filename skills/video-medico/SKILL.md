---
name: video-medico
description: Crea VIDEOS médicos animados en 2.5D (MP4 1920×1080) con narración de voz neuronal en español neutro, subtítulos karaoke, efectos de sonido, escenarios fisiopatológicos animados (capilar, fibra muscular, intestino, estómago, cuerpo humano), mini película del caso clínico con personajes y transiciones de zoom continuo. Usar SIEMPRE que el usuario pida un video, una animación, un "video explicativo", "anima X", "clase en video" o "video de la enfermedad X", aunque no nombre el formato. Usa el motor propio scripts/medvideo.js; no diseñar desde cero ni usar el motor de infografías para animar.
---

# Video médico — motor propio 2.5D

Motor **independiente** del de infografías (`presentacion-medica`). De aquel solo se reutilizan la paleta, las fuentes (`~/.cache/medslides`) y los SVG aprobados como imágenes; la línea de tiempo, la animación por fotograma, los subtítulos, la voz y el render son de este motor.

**Antes de empezar, lee `PENDIENTES.md`**: tiene las decisiones que David ya tomó (estilo, voz, ritmo, evaluación) y lo que falta implementar. No vuelvas a preguntar lo ya decidido.

## Cómo funciona (arquitectura)

```
spec.json ──► medvideo.js ──► prosodia.js (rol de cada frase: tono, velocidad, pausas, respiración)
                 │             tts.py (voz por frase/fragmento + tiempos por palabra)
                 │             acento.py (énfasis local: sílaba tónica más larga, aguda y fuerte, mismo timbre)
                 │             sfx.py (efectos sintetizados, sin archivos externos)
                 │             lexico.json (español neutro + pronunciación de siglas)
                 ├─► una página HTML por escena (estilo.css + historia.js + diagnostico.js + runtime.js)
                 ├─► Chromium: window.seek(t) dibuja el fotograma exacto → JPEG → ffmpeg
                 └─► MP4 por escena (video + voz + efectos) → concatenación + pista .srt
```

- **Determinista**: cada fotograma es función del tiempo `t`. No hay animaciones CSS ni `requestAnimationFrame`; por eso el render es exacto y reproducible.
- **Sincronía con la voz**: cada escena tiene `beats` (frases). La voz se genera frase por frase; las animaciones se anclan a la frase con `"at": k` (inicio de la frase k), `"k+1.5"` o `"end-2"`.
- **Prosodia** (`scripts/prosodia.js`, detalle e investigación en **`references/prosodia.md`**): la voz no es plana. Cada frase recibe un rol según la escena y el texto (`gancho`, `apertura`, `historia`, `impacto`, `explicar`, `enumerar`, `clave`, `cifra`, `pregunta`, `revelacion`, `alerta`, `cierre`), con su velocidad, matiz de tono, volumen y pausa. El **énfasis es local** (`acento.py`): en 1-2 palabras por frase se alarga la sílaba tónica, sube un poco con el timbre intacto y suena más fuerte; las palabras funcionales se aceleran. **Nunca subir el tono de la frase entera: suena a otra voz.** Los párrafos suenan como párrafos: arrancan alto, bajan y cierran. Cada ~4 min hay un reenganche. Dentro de la frase, la voz respira en `. : ; … —`. Es automático; se ajusta con `"prosodia"` en el spec.
- **Caché**: la voz se guarda por hash del texto en `<salida>/_tts`; cambiar una escena solo regenera sus frases.

## Uso

```bash
<skill>/scripts/setup.sh                                   # una vez por sesión
node <skill>/scripts/medvideo.js spec.json carpeta --preview          # PNG al final de cada frase + control de calidad (segundos)
node <skill>/scripts/medvideo.js spec.json carpeta --narracion        # solo el audio (voz + efectos): escuchar el tono antes del render
node <skill>/scripts/medvideo.js spec.json carpeta --scenes 3-5       # render parcial para revisar
node <skill>/scripts/medvideo.js spec.json carpeta                    # video completo
#   --voice silent   sin red (duración estimada)    --fps 30    --workers 3
```

Salida: `<name>.mp4`, `<name>.srt`, `guion.md` (narración con tiempos y el rol prosódico de cada frase), `preview/`.
Velocidad medida: ~1,8× el tiempo real con 3 workers (un video de 14 min tarda ~25 min). Siempre `--preview` primero y revisa las hojas de fotogramas antes del render completo.

**Red**: la voz usa Edge TTS (`speech.platform.bing.com`, ya permitido en el entorno `medicina-apuntes`). Si falla, `--voice silent` permite trabajar todo lo visual.

## Flujo de trabajo para un video nuevo

1. **Fuente**: los apuntes del repo o el resumen que entregue David (fuente principal; señalar errores, no corregirlos en silencio). Completar con guías vigentes.
2. **Guion por partes** según lo que pida David (típico: generalidades → ciclo/etiología → patogenia → clínica conectada con la patogenia → diagnóstico → tratamiento). La patogenia **explica** la clínica: usa la escena `mechanism`.
3. **Abrir con el caso clínico animado** (`illus` + `name: "historia"`): vida cotidiana → momento de impacto → síntomas → pregunta. Se resuelve al final.
4. **Cerrar** con el resumen de puntos clave (`end`) y la ronda de preguntas (`quiz`), todo al final.
5. Escribir el spec en el scratchpad partiendo de `ejemplos/`. Narración en frases cortas (1-2 oraciones por beat), en segunda persona, español neutro, **escrita para el oído** (`references/prosodia.md` § Escribir para el oído): una idea por oración, dos puntos para el suspenso ("no viene del parásito: viene de la respuesta inmune"), puntos suspensivos para el giro, pregunta retórica que se responde en la frase siguiente para abrir un tema y **un solo término en negrita por escena**. Con `__palabra__` se fuerza el acento en una palabra sin colorearla.
6. `--narracion` → escuchar el inicio, una escena de mecanismo y el cierre. Revisa en `guion.md` qué palabras se acentuaron (`· énfasis: …`). Si una suena rara, corrígela con `__palabra__` o con `"tono"` en esa frase, o baja `prosodia.intensidad` / `prosodia.acentos`.
7. `--preview` → revisar fotogramas (hojas de contacto con PIL) → corregir → render completo.
8. Guardar el spec final junto a los apuntes del tema (p. ej. `Infectologia/video-<tema>/spec.json`). El MP4 no se sube a git (pesa); se entrega por archivo.

## Formato del spec

Catálogo completo de escenas, escenarios, personajes y campos: **`references/spec.md`**. Resumen:

| Escena (`type`) | Para qué |
|---|---|
| `cover` | Portada con capítulos |
| `chapter` | Separador de parte (número gigante + franja) |
| `illus` | Escenario 2.5D animado: `capilar`, `fibra`, `intestino`, `estomago`, `cuerpo`, `frotis`, `elisa`, `farmaco`, `historia` (mini película) |
| `figure` | Imagen o SVG con cámara (zoom/paneo), anillos y etiquetas |
| `mechanism` | Patogenia → clínica, fila por fila con flecha |
| `timeline` | Reloj de la enfermedad (días, semanas) |
| `cycle` | Ciclo en elipse con nodos y detalle del nodo activo |
| `bullets`, `cards`, `stats`, `table`, `alert`, `quote` | Contenido de apoyo |
| `case` | Caso en tarjeta (alternativa estática a `historia`) |
| `quiz` | Pregunta con 4 opciones, cuenta regresiva y explicación (solo al final) |
| `end` | Puntos clave + fuentes |

Campos globales: `name`, `title`, `brand`, `prosodia` (`{intensidad, respiracion, acentos, reenganche, roles}` o `false`), `theme` (`carne-musculo`, `infecto-gram`, `cardio-rojo`, `neuro-oro`, `nefro-ambar`, `pulmon-cielo`, `gastro-bilis`, `endocrino-sol`) o `colors`, `voice` `{engine, voice, rate}`, `keywords` (se colorean en el subtítulo), `chapters`, `transition` (`zoom` | `fade`), `sfx` (false para silenciar), `sfxVolume`, `ambientVolume`, `lexico` (agregados al léxico).

Marcado en la narración: `**término**` (color en subtítulos y acento hablado), `__palabra__` (solo acento hablado), `{{visible|hablado}}` (el subtítulo muestra lo primero y la voz lee lo segundo). Las siglas de `lexico.json` se pronuncian solas (CPK → "ce pe ka").

## Control de calidad

- El motor imprime `QA escena N: ...` si un elemento se sale del cuadro, invade la zona de subtítulos o corta texto. Corrige todo aviso.
- Revisa los fotogramas: textos encimados, etiquetas que tapan lo que señalan, personajes con poses raras, escenas vacías.
- Escucha la `--narracion`: que la voz lea bien las siglas nuevas (si no, agrégalas a `lexico.json`) y que el tono cambie con el momento. Las preguntas suben, el impacto baja y la clave se detiene. En el resumen del render el motor imprime `Prosodia: explicar 35 · narrar 17 · …`; si casi todo cae en un solo rol, el guion está plano: reescribe.
- Verifica cifras y dosis contra la fuente; cita las guías en la escena `end`.
