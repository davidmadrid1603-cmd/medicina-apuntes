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

1. ✅ **Personajes más expresivos** (hecho el 10 dic, falta el visto bueno de David con `ejemplos/ronda4-personajes.json`): caminan al cambiar `x`, giran la cabeza (`look`), ropa con cuello, botonera, cinturón, pliegues, mangas y sombras; párpados, cejas, boca, respiración; el chorizo llega a la boca; `caderas` con codos afuera; bata de médico y acciones nuevas (`senalar`, `explicar`, `asentir`, `tomar`, `abrazar`).
2. **Cierre del caso**: escena final animada en la que Carlos y su familia reciben diagnóstico, exámenes y tratamiento, y mejoran (nuevos planos de `historia`: consultorio con médico, laboratorio, recuperación).
3. ✅ Preguntas solo al final: `ask` quitado de los ejemplos; el motor imprime `AVISO` si aparece `ask` o un `quiz` antes del final.
4. Escenarios que faltan para diagnóstico y tratamiento: frotis con eosinófilos, biopsia o triquinoscopía, placa de ELISA o Western blot, fármaco actuando sobre los adultos intestinales.
5. Opcional, cuando se pida: formato vertical 9:16.

## Siguiente paso de producción

Escribir el **guion completo de triquinosis** (`Infectologia/video-triquinosis/spec.json`) con la fuente `Infectologia/Triquinosis - Resumen Grupo 2.pdf` (CDC, Gottstein 2009, ICT 2002), estructura:
caso animado → 6 partes → resumen final → cierre del caso → ronda de preguntas. Luego `--preview`, revisión con David y render completo (~25 min).

## Ejemplos ya aprobados como dirección (en `ejemplos/`)
- `muestrario-triquinosis.json`: los 12 tipos de escena con contenido real.
- `ronda2-caso-y-repaso.json`: voz Jorge, karaoke, efectos, caso en tarjeta y pregunta de repaso.
- `ronda3-caso-animado.json`: mini película del caso (8 planos), zoom continuo, capilar y célula nodriza.
- `ronda4-personajes.json`: personajes nuevos (caminata, doctora con bata, señalar, asentir, comer). Pendiente de aprobación.
Las rutas de imágenes son relativas a la carpeta del spec (`../../../Infectologia/...`).
