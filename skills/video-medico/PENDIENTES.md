# video-medico — decisiones y pendientes

Estado al 10 dic 2026 (sesión de creación del motor con David). Leer antes de trabajar.

## Decisiones de David (no volver a preguntar)

| Tema | Decisión |
|---|---|
| Estilo | **2.5D**: ilustración con profundidad (sombras en capas, parallax, cámara). Ni ultrarrealista ni 3D. |
| Detalle de los escenarios | Como están (esquemático limpio); no agregar texturas. |
| Personajes de la mini película | **Más expresivos** → PENDIENTE (ver abajo). |
| Voz | **Jorge (es-MX-JorgeNeural)**, velocidad normal. |
| Idioma | **Español neutro de doblaje**: sin regionalismos (léxico en `scripts/lexico.json`). |
| Subtítulos | **Karaoke**: la palabra dicha se ilumina; términos clave en color. |
| Sonido | **Sin música**. Sí efectos de sonido (ayudan a fijar) y voz. |
| Cámara | Moderada: zooms puntuales a los detalles + respiración leve. |
| Transición | **Zoom continuo**: la cámara entra en un detalle y la escena siguiente nace de ahí. |
| Ritmo | Como en los clips: pausas de ~0,45 s entre frases. |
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
5. Opcional, cuando se pida: formato vertical 9:16.

## Producción

- **Triquinosis**: guion completo en `Infectologia/video-triquinosis/spec.json` (37 escenas, 14:34). Estructura: caso animado → 6 partes → puntos clave → cierre del caso → 4 preguntas. Fuente: `Infectologia/Triquinosis - Resumen Grupo 2.pdf`. Para recortar a 12-15 min se quitaron especies, tamaños, "dónde aparece hoy", gravedad, poblaciones especiales y la línea de tiempo de positivización (están en el PDF si David las quiere de vuelta).
- Regla aprendida: con la voz de Jorge una frase dura ~7 s; 15 min ≈ 110-115 frases en total. Escribir frases cortas desde el principio.

## Ejemplos ya aprobados como dirección (en `ejemplos/`)
- `muestrario-triquinosis.json`: los 12 tipos de escena con contenido real.
- `ronda2-caso-y-repaso.json`: voz Jorge, karaoke, efectos, caso en tarjeta y pregunta de repaso.
- `ronda3-caso-animado.json`: mini película del caso (8 planos), zoom continuo, capilar y célula nodriza.
- `ronda4-personajes.json`: personajes nuevos (caminata, doctora con bata, señalar, asentir, comer). Pendiente de aprobación.
Las rutas de imágenes son relativas a la carpeta del spec (`../../../Infectologia/...`).
