# Prosodia: cómo cambia la voz a lo largo del video

Motor: `scripts/prosodia.js` (rol, pausas, respiración, elección de palabras) + `scripts/acento.py` (acento local sobre el audio). Se aplica solo a todo video; `"prosodia": false` en el spec lo apaga.

> **Lección del 11 dic (David, al oído):** subir el tono de **toda la frase** suena a **otra voz**, no a la misma persona enfatizando. El énfasis humano es **local**: una palabra, su sílaba tónica alargada, un poco más aguda y más fuerte, a veces con un micro-silencio antes. El resto de la frase va más ágil. Por eso el tono global queda en matices (±5 Hz) y el énfasis lo hace `acento.py`.

## Por qué (lo que dice la investigación)

| Hallazgo | Fuente | Qué hace el motor |
|---|---|---|
| La atención no cae de golpe: va y viene en **ciclos de lapsos cortos** (<1 min), cada vez más seguidos a medida que avanza la clase. Un cambio de actividad o de registro la recupera. | Bunce, Flens y Neiles, *J Chem Educ* 2010 | **Reenganche**: tras ~4 min seguidos de explicación sin un capítulo nuevo, la escena siguiente abre con energía de `gancho`. |
| El hablante marca los "párrafos" orales (**paratonos**): **reinicio de tono alto** al abrir un tema, **declinación** frase a frase y **pausa larga** (a menudo >1 s) al cerrarlo. Entre frases del mismo tema, pausas cortas y sin reinicio. | Brown y Yule 1983; Mayer, Jasinskaja y Kölsch 2006 | Primera frase de cada escena más alta, las siguientes van bajando, la última cierra grave y más lenta. Escena antes de un capítulo: cola de 1,5 s. |
| Las palabras **acentuadas** (más tono, intensidad y duración) se procesan antes y se **recuerdan mejor**, sobre todo cuando el acento es **contrastivo**. La información **nueva** se acentúa y la ya **dada** se desacentúa. | Bock y Mazzella 1983; revisiones en *Mem Cogn* 2019 y 2021 | **Acento local** en 1-2 palabras por frase: el término en `**negrita**` o las palabras de contraste o cantidad (*no, nadie, solo, todos, miles*), con la sílaba tónica más larga, más aguda y más fuerte. Una palabra ya enfatizada en las frases anteriores no se repite. |
| El acento solo funciona por **contraste**: si todo está marcado, nada lo está. | — (principio de prominencia) | Cupo por escena: **máximo 1 frase `clave` y 2 `cifra`**. En roles tranquilos, **1 palabra acentuada por frase**. |
| El entusiasmo vocal del profesor **aumenta la atención y el compromiso** informados en clases grabadas. El efecto sobre la nota del examen es inconsistente. | Marty-Dugas et al., *Front Educ* 2024; Guo, Kim y Rubin, *L@S* 2014 (6,9 M sesiones de edX) | Aperturas y ganchos con más energía (tono +, velocidad +, volumen +). |
| **Principio de voz / positividad**: los alumnos captan la emoción del instructor solo por la voz y la contagian. Una voz sintética **monótona** perjudica. Una voz entusiasta reduce la carga cognitiva percibida. | Mayer 2014 (Social Agency Theory); Horovitz y Mayer 2021; Lawson y Mayer 2021; estudio de voces de Alexa 2022 | Roles emocionales: `historia` cercana, `impacto` grave, `alerta` firme, `cierre` cálido. |
| En la conversación, la comprensión viene de las **pausas entre unidades de idea**, no de hablar lento. | Prosodia del discurso (paratonos, unidades de entonación) | **Respiración**: cada frase se parte tras `. ? ! : ; …` o una raya y se une con silencio real. La articulación sigue ágil. |

## Límite técnico (y cómo se resolvió)

Edge TTS **ya no acepta SSML propio** (Microsoft lo bloqueó desde edge-tts 5.0): no hay `<break>`, `<emphasis>` ni estilos `express-as`. Solo se puede cambiar la **velocidad, el tono y el volumen de cada llamada completa**. Por eso:

- **Un audio por frase** (ya existía) → cada frase tiene su propio tono.
- **Un audio por fragmento** dentro de la frase → silencios reales entre fragmentos. El karaoke se recalcula sumando el desfase de cada fragmento.
- La **ganancia** se aplica en la mezcla con ffmpeg. El volumen de Edge apenas se mueve: +15 % equivale a +1,2 dB.
- **Acento local** (`acento.py`, con **Rubber Band R3**): con los tiempos de cada palabra (WordBoundary de Edge) y la sílaba tónica deducida de la ortografía (tilde → esa; termina en vocal, *n* o *s* → penúltima; si no → última), se arma
  - un **mapa de tiempo**: la tónica ×1,45, el resto de la palabra ×1,1 y las palabras funcionales (*de, que, el…*) ×0,9, que es el *rubato* de una persona;
  - un **mapa de tono con conservación de formantes** (`-F`): sube hasta +2,2 semitonos hacia la tónica y vuelve. **El timbre no cambia**;
  - una **ganancia** suave de +2,5 dB sobre la tónica y, en roles fuertes, un **micro-silencio** (~0,16 s) antes de la palabra.

  Todo se escala por la fuerza del rol. Medido en "algo que nadie vio": *nadie* +31 % de duración y +1,7 st de tono; el resto de la frase, igual. Tarda ~1 min para un video de 15 min.

Calibración medida con Jorge (es-MX-JorgeNeural, tono base ≈103 Hz): Edge aplica más o menos la mitad del tono pedido (+12 Hz → +1,0 semitonos), pero **cambia el timbre**. Por eso el tono por frase se limita a −5…+6 Hz. La velocidad sí es fiel: −12 % → +13 % de duración.

## Roles (`tono`)

| Rol | Velocidad | Tono | Ganancia | Pausa | Acento | Cuándo se asigna solo |
|---|---|---|---|---|---|---|
| `narrar` | +4 % | 0 | 0 | 0,45 s | 0,8 | por defecto |
| `gancho` | +5 % | +4 Hz | +1,5 dB | 0,60 | 1,2 | portada (1.ª frase); reenganche cada ~4 min |
| `apertura` | +3 % | +3 | +1 | 0,55 | 1 | `chapter`, resto de `cover` |
| `historia` | −1 % | −1 | 0 | 0,50 | 0,9 | `illus` historia, `case` |
| `impacto` | −9 % | −3 | +2 | 0,90 (y 0,9 antes) | 1,3 | frase en la que entra un plano con `fx: "impacto"` |
| `explicar` | 0 | 0 | 0 | 0,50 | 0,8 | `mechanism`, `cycle`, escenarios `illus` |
| `enumerar` | +6 % | 0 | 0 | 0,40 | 0,7 | `bullets`, `cards`, `table` |
| `clave` | −6 % | +2 | +1,5 | 0,75 | 1,15 | frase con `**término**` (máx. 1 por escena), `quote`, `alert` ok |
| `cifra` | −5 % | +1 | +1 | 0,65 | 1 | `stats`; frase con número y unidad (máx. 2 por escena) |
| `pregunta` | −2 % | +3 | 0 | 1,10 | 1 | frase que termina en `?` (la subida final la hace Edge), `quiz` (qAt) |
| `revelacion` | −4 % | +1 | +2 | 0,70 | 1,2 | frase tras una pregunta, `quiz` (revealAt) |
| `alerta` | −6 % | −3 | +2 | 0,75 | 1,1 | `alert` danger/warn |
| `enfasis` | +6 % | +4 | +1,5 | 0,55 | 1,2 | frase con `¡…!` |
| `cierre` | −4 % | −2 | 0 | 0,60 | 0,8 | `end` |

**Acento** = fuerza del acento local. Con 1 o más se acentúan hasta 2 palabras por frase; con menos de 1, una sola. En `impacto`, `clave`, `revelacion` y `gancho`, la palabra fuerte lleva un micro-silencio antes, salvo que ya haya una pausa por puntuación.

Qué palabra se acentúa (en este orden): `__palabra__` (énfasis sin color) › `**término**`, y de un tramo en negrita, la palabra de contraste o cantidad si la tiene, si no la última de contenido; un cuantificador justo antes del tramo se lleva el acento (*"**miles** de larvas"*) › contraste o cantidad (*no, nunca, nadie, solo, siempre, todos, miles, mayor…*; *cada, primera, mismo, ambos* con menos prioridad) › números dichos (prioridad alta en `cifra`) › `keywords` del spec. En roles fuertes sin candidato, la palabra de contenido más larga. No se acentúan *sobre todo*, el segundo número de una cifra compuesta ni una palabra enfatizada en las últimas frases.

Encima de cada rol se suman la **posición en el párrafo** (1.ª frase +2 Hz, última −2 Hz y −3 %) y una **alternancia** leve (±2 % y ±1 Hz) entre frases neutras.

Pausas de respiración dentro de la frase: `.` 0,32 s · `?` 0,40 · `:` 0,38 · `;` 0,28 · `…` 0,50 · `—` 0,25. Se multiplican por rol: `impacto` ×1,5, `historia` ×1,3, `alerta` y `cierre` ×1,2, `clave` ×1,15, `gancho` ×0,9, `enumerar` ×0,8. No se corta si un lado queda con menos de 3 palabras (izquierda) o 2 (derecha), ni tras abreviaturas (`p.`, `Dr.`, `etc.`).

## Configuración en el spec

```json
"prosodia": { "intensidad": 1, "respiracion": 1, "acentos": 1, "reenganche": 240,
              "roles": { "clave": { "rate": -8, "acento": 1.3 } } }
```
- `intensidad`: 0,5 = más sobrio y documental; 1,3 = más expresivo. Escala tono, velocidad, ganancia y pausas.
- `respiracion`: multiplica las pausas internas. `false` = sin fragmentar.
- `acentos`: multiplica la fuerza del acento local. `false` = sin acentos. Requiere `rubberband-cli`, que instala `setup.sh`; sin él, se omite.
- `reenganche`: segundos de explicación continua antes de forzar un `gancho`.
- `roles`: sobrescribe los valores de un rol.
- Por frase: `{"say": "...", "tono": "impacto"}` fuerza el rol. `pause` sigue mandando sobre la pausa automática.
- `voice.rate` y `voice.pitch` siguen valiendo como ajuste global y se suman al de cada frase.

## Escribir para el oído (el guion hace la mitad del trabajo)

El motor solo puede respirar donde el texto lo permite. Al escribir los `beats`:

1. **Una idea por oración.** Mejor dos oraciones cortas en el mismo beat que una larga con tres comas.
2. **Dos puntos para el suspenso**: planteamiento, pausa, respuesta. *"La fiebre no viene del parásito: viene de la respuesta inmune."*
3. **Puntos suspensivos para el giro**: *"El chorizo quedó jugoso… y un poco crudo por dentro."*
4. **Pregunta retórica que se responde enseguida** para abrir un tema (sube el tono y deja pensar). La respuesta va en la frase siguiente, que sale sola como `revelacion`. No es una pregunta de evaluación: esas siguen yendo solo al final.
5. **Un solo término en negrita por escena** si quieres que suene como clave. El resto, sin negrita o en `keywords`, que solo colorea el subtítulo.
6. **`__palabra__`** para forzar el acento en una palabra sin colorearla. Úsalo cuando el sentido depende de esa palabra: *"no es __el__ parásito: es la respuesta inmune"*. Uno por frase, como máximo.
7. Los números van escritos como se dicen ("ciento sesenta y seis casos"). Si son dosis o valores, deja que la escena sea `stats` o pon `"tono": "cifra"`.

## Verificar

- `--narracion` genera solo el audio (`<nombre>-narracion.mp3`) en segundos o minutos, sin renderizar imagen. Escúchalo antes del render.
- `guion.md` muestra el rol, los ajustes y las palabras acentuadas de cada frase: `*[impacto -9% -3Hz +2 dB · énfasis: nadie, miles]*`. Si una elección suena rara, corrígela con `__palabra__` o `"tono"`.
- `_build/prosodia.json`: rol, velocidad, tono, ganancia, pausa y fragmentos de cada frase.
- La duración crece ~8-10 % por las respiraciones. Para 15 min, planifica **~100-105 frases** (antes eran 110-115).

## Fuentes

- Bunce DM, Flens EA, Neiles KY. How long can students pay attention in class? A study of student attention decline using clickers. *J Chem Educ*. 2010;87(12):1438-43. [PDF](https://wikicap.ulb.be/images/5/57/Bunce_Flens_et_al_2010.pdf)
- Guo PJ, Kim J, Rubin R. How video production affects student engagement: an empirical study of MOOC videos. *ACM Learning at Scale*. 2014. [PDF](https://up.csail.mit.edu/other-pubs/las2014-pguo-engagement.pdf)
- Marty-Dugas J, et al. Entusiasmo vocal del instructor y compromiso en clases en línea (dos experimentos, clase de 22 min). *Front Educ*. 2024. [Artículo](https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2024.1339815/pdf)
- Lawson AP, Mayer RE. ¿Basta la voz para transmitir el tono emocional del instructor? *Int J Artif Intell Educ*. 2021. [Artículo](https://link.springer.com/article/10.1007/s40593-021-00282-y)
- Estudio de voces entusiastas de Alexa (244 alumnos), *Educ Inf Technol*. 2022. [Artículo](https://link.springer.com/10.1007/s10639-022-11255-6)
- Prosodia emocional en videoclases, *Eur J Psychol Educ*. 2023. [Artículo](https://link.springer.com/10.1007/s10212-023-00715-3)
- Mayer J, Jasinskaja K, Kölsch U. Rango tonal y pausas como marcadores de la jerarquía del discurso. Univ. Potsdam, SFB 632. 2006. [PDF](https://www.sfb632.uni-potsdam.de/downloads/publications/A3_Mayer_2006.pdf)
- Liu et al. Reinicios de tono y pausas como señales de límite del discurso (inglés y mandarín). *J Second Lang Pronunc*. [Artículo](https://www.jbe-platform.com/content/journals/10.1075/jslp.18047.liu)
- Prominencia prosódica y memoria: [Mem Cogn 2019](https://link.springer.com/content/pdf/10.3758/s13421-019-00945-1.pdf), [Mem Cogn 2021](https://link.springer.com/article/10.3758/s13421-021-01174-1), [PMC2935187](https://pmc.ncbi.nlm.nih.gov/articles/PMC2935187)
- edge-tts: SSML propio eliminado desde 5.0. [PyPI](https://pypi.python.org/pypi/edge-tts)
- Rubber Band Library 3.3 (motor R3, mapas de tiempo y de tono, conservación de formantes). [breakfastquay.com/rubberband](https://breakfastquay.com/rubberband/)
