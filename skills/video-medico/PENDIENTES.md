# video-medico — decisiones y pendientes

Estado al 10 dic 2026 (sesión de creación del motor con David). Leer antes de trabajar.

## Decisiones de David (no volver a preguntar)

| Tema | Decisión |
|---|---|
| Estilo | **2.5D**: ilustración con profundidad (sombras en capas, parallax, cámara). Ni ultrarrealista ni 3D. |
| Detalle de los escenarios | Como están (esquemático limpio); no agregar texturas. |
| Personajes de la mini película | **Más expresivos** → PENDIENTE (ver abajo). |
| Voz | **Jorge (es-MX-JorgeNeural)**, velocidad normal. Le gusta el tono documental, pero **no plano**: debe sonar como una persona que explica, con tiempos de conversación (11 dic). |
| Prosodia | **Automática** (`prosodia.js`, 11 dic): rol por frase (velocidad, volumen, pausa), párrafos con arranque alto y cierre grave, reenganche cada ~4 min y respiración dentro de la frase. Investigación en `references/prosodia.md`. |
| Énfasis | **Local, nunca global** (11 dic): David oyó que subir el tono de toda la frase "suena como otra voz". El énfasis va en 1-2 palabras (`acento.py`): sílaba tónica más larga, algo más aguda con el mismo timbre, más fuerte y, en momentos fuertes, un micro-silencio antes. Palabras funcionales más rápidas. |
| Idioma | **Español neutro de doblaje**: sin regionalismos (léxico en `scripts/lexico.json`). |
| Subtítulos | **Karaoke**: la palabra dicha se ilumina; términos clave en color. |
| Sonido | **Sin música**. Sí efectos de sonido (ayudan a fijar) y voz. |
| Cámara | Moderada: zooms puntuales a los detalles + respiración leve. |
| Transición | **Zoom continuo**: la cámara entra en un detalle y la escena siguiente nace de ahí. |
| Ritmo | Pausas de ~0,45 s entre frases neutras. Más largas tras la clave, la pregunta y el impacto, y al cerrar capítulo. Respiraciones de 0,25-0,5 s dentro de la frase. **Más pausas, no hablar más lento.** |
| Formato | Horizontal 16:9, 1920×1080, 30 fps. |
| Duración (triquinosis) | 12-15 min, 6 partes: generalidades, ciclo biológico, patogenia, clínica (conectada con la patogenia), diagnóstico, tratamiento. |
| Caso clínico | **Al inicio, como mini película animada** (cotidiano → impacto → síntomas). "Súper importante". Se resuelve al final. |
| Evaluación | **Todo al final del video**: ronda de preguntas (`quiz`). **Sin preguntas durante la explicación** (cortan el flujo). |
| Resumen | Solo uno, al final del video (puntos clave). Sin resúmenes por parte. |
| Mnemotecnias | No. |

## Pendientes del motor (en orden)

1. ✅ **Personajes más expresivos** (aprobados por David el 10 dic): caminan al cambiar `x`, giran la cabeza (`look`), ropa con cuello, botonera, cinturón, pliegues, mangas y sombras; párpados, cejas, boca, respiración; el chorizo llega a la boca; `caderas` con codos afuera; bata de médico y acciones nuevas (`senalar`, `explicar`, `asentir`, `tomar`, `abrazar`).
2. ✅ **Cierre del caso**: fondo `laboratorio`, doctora con bata, utilería (`carpeta`, `pastillas`, `jeringa`), termómetro con escala configurable (`min`, `max`) para los 71 °C.
3. ✅ Preguntas solo al final: `ask` quitado de los ejemplos; el motor imprime `AVISO` si aparece `ask` o un `quiz` antes del final.
4. ✅ Escenarios de diagnóstico y tratamiento en `scripts/diagnostico.js`: `frotis` (eosinofilia), `elisa` (placa + Western blot 45/49/55 kDa), `farmaco` (albendazol sobre los adultos). La biopsia usa la figura `triquinoscopia.svg`.
5. ✅ **Prosodia** (11 dic): la voz cambia según el momento (`scripts/prosodia.js`, `--narracion` para escuchar). 1.ª versión (tono global por frase) rechazada: "suena a otra voz". 2.ª versión con acento local (`scripts/acento.py`): **pendiente de aprobación de David al oído**. Si suena exagerada o sobria, ajustar `acentos`/`intensidad` o `estirar`, `semitonos` y `ganancia_db` en `acento.py`.
6. Opcional, cuando se pida: formato vertical 9:16.

## Producción

- **Triquinosis**: guion completo en `Infectologia/video-triquinosis/spec.json` (37 escenas, 14:34). Estructura: caso animado → 6 partes → puntos clave → cierre del caso → 4 preguntas. Fuente: `Infectologia/Triquinosis - Resumen Grupo 2.pdf`. Para recortar a 12-15 min se quitaron especies, tamaños, "dónde aparece hoy", gravedad, poblaciones especiales y la línea de tiempo de positivización (están en el PDF si David las quiere de vuelta).
- Regla aprendida: con la voz de Jorge una frase dura ~7 s. Con la prosodia y la respiración (+8-10 %), **15 min ≈ 100-105 frases** en total. Escribir frases cortas desde el principio.
- La narración de triquinosis con prosodia dura 15:53 (antes 14:34). El spec de triquinosis no se modificó; si David quiere volver a ≤15 min, quitar ~6 frases.

- **Triquinosis · problemario (11 dic)**: `Infectologia/video-triquinosis-problemario/spec.json` (66 escenas, 199 frases, ~29 min). Responde el problemario `Infectologia/Problemario Triquinosis - Preguntas y Respuestas.md` en 9 partes: Venezuela, riesgo local, biología, clínica, diagnóstico, tratamiento, prevención, diferenciales, trampas; cierre con 4 pasos, puntos clave y 5 `quiz`. Decisión de David: **sin caso clínico** en este video (ya está en el video principal); hasta 30 min está bien. Reutiliza escenarios del spec principal (estómago, intestino, cuerpo, fibra, capilar, frotis, elisa, fármaco). Render en `<scratchpad>/vid-prob` (MP4 no va a git).

## Ejemplos ya aprobados como dirección (en `ejemplos/`)
- `muestrario-triquinosis.json`: los 12 tipos de escena con contenido real.
- `ronda2-caso-y-repaso.json`: voz Jorge, karaoke, efectos, caso en tarjeta y pregunta de repaso.
- `ronda3-caso-animado.json`: mini película del caso (8 planos), zoom continuo, capilar y célula nodriza.
- `ronda4-personajes.json`: personajes nuevos (caminata, doctora con bata, señalar, asentir, comer). Pendiente de aprobación.
Las rutas de imágenes son relativas a la carpeta del spec (`../../../Infectologia/...`).
