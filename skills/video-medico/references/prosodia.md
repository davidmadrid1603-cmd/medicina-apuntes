# Prosodia: cómo cambia la voz a lo largo del video

Motor: `scripts/prosodia.js`. Se aplica solo a todo video; `"prosodia": false` en el spec lo apaga.

## Por qué (lo que dice la investigación)

| Hallazgo | Fuente | Qué hace el motor |
|---|---|---|
| La atención no cae de golpe: va y viene en **ciclos de lapsos cortos** (<1 min), cada vez más seguidos a medida que avanza la clase. Un cambio de actividad o de registro la recupera. | Bunce, Flens y Neiles, *J Chem Educ* 2010 | **Reenganche**: tras ~4 min seguidos de explicación sin un capítulo nuevo, la escena siguiente abre con energía de `gancho`. |
| El hablante marca los "párrafos" orales (**paratonos**): **reinicio de tono alto** al abrir un tema, **declinación** frase a frase y **pausa larga** (a menudo >1 s) al cerrarlo. Entre frases del mismo tema, pausas cortas y sin reinicio. | Brown y Yule 1983; Mayer, Jasinskaja y Kölsch 2006 | Primera frase de cada escena más alta, las siguientes van bajando, la última cierra grave y más lenta. Escena antes de un capítulo: cola de 1,5 s. |
| Las palabras **acentuadas** (más tono, intensidad y duración) se procesan antes y se **recuerdan mejor**, sobre todo cuando el acento es **contrastivo**. | Bock y Mazzella 1983; revisiones en *Mem Cogn* 2019 y 2021 | Rol `clave`: la frase con el término en `**negrita**` sube de tono y volumen, va más lenta y deja una pausa para fijarlo. |
| El acento solo funciona por **contraste**: si todo está marcado, nada lo está. | — (principio de prominencia) | Cupo por escena: **máximo 1 frase `clave` y 2 `cifra`**. |
| El entusiasmo vocal del profesor **aumenta la atención y el compromiso** informados en clases grabadas. El efecto sobre la nota del examen es inconsistente. | Marty-Dugas et al., *Front Educ* 2024; Guo, Kim y Rubin, *L@S* 2014 (6,9 M sesiones de edX) | Aperturas y ganchos con más energía (tono +, velocidad +, volumen +). |
| **Principio de voz / positividad**: los alumnos captan la emoción del instructor solo por la voz y la contagian. Una voz sintética **monótona** perjudica. Una voz entusiasta reduce la carga cognitiva percibida. | Mayer 2014 (Social Agency Theory); Horovitz y Mayer 2021; Lawson y Mayer 2021; estudio de voces de Alexa 2022 | Roles emocionales: `historia` cercana, `impacto` grave, `alerta` firme, `cierre` cálido. |
| En la conversación, la comprensión viene de las **pausas entre unidades de idea**, no de hablar lento. | Prosodia del discurso (paratonos, unidades de entonación) | **Respiración**: cada frase se parte tras `. ? ! : ; …` o una raya y se une con silencio real. La articulación sigue ágil. |

## Límite técnico (y cómo se resolvió)

Edge TTS **ya no acepta SSML propio** (Microsoft lo bloqueó desde edge-tts 5.0): no hay `<break>`, `<emphasis>` ni estilos `express-as`. Solo se puede cambiar la **velocidad, el tono y el volumen de cada llamada completa**. Por eso:

- **Un audio por frase** (ya existía) → cada frase tiene su propio tono.
- **Un audio por fragmento** dentro de la frase → silencios reales entre fragmentos. El karaoke se recalcula sumando el desfase de cada fragmento.
- La **ganancia** se aplica en la mezcla con ffmpeg. El volumen de Edge apenas se mueve: +15 % equivale a +1,2 dB.

Calibración medida con Jorge (es-MX-JorgeNeural, tono base ≈103 Hz). **Edge aplica más o menos la mitad del tono pedido**: +12 Hz → +1,0 semitonos reales y +18 Hz → +1,7 st. La velocidad sí es fiel: −12 % → +13 % de duración.

## Roles (`tono`)

| Rol | Velocidad | Tono | Ganancia | Pausa | Cuándo se asigna solo |
|---|---|---|---|---|---|
| `narrar` | +4 % | 0 | 0 | 0,45 s | por defecto |
| `gancho` | +5 % | +18 Hz | +1,5 dB | 0,60 | portada (1.ª frase); reenganche cada ~4 min |
| `apertura` | +3 % | +12 | +1 | 0,55 | `chapter`, resto de `cover` |
| `historia` | −1 % | −4 | 0 | 0,50 | `illus` historia, `case` |
| `impacto` | −9 % | −12 | +2 | 0,90 (y 0,9 antes) | frase en la que entra un plano con `fx: "impacto"` |
| `explicar` | 0 | 0 | 0 | 0,50 | `mechanism`, `cycle`, escenarios `illus` |
| `enumerar` | +6 % | +2 | 0 | 0,40 | `bullets`, `cards`, `table` |
| `clave` | −6 % | +8 | +1,5 | 0,75 | frase con `**término**` (máx. 1 por escena), `quote`, `alert` ok |
| `cifra` | −5 % | +3 | +1 | 0,65 | `stats`; frase con número y unidad (máx. 2 por escena) |
| `pregunta` | −2 % | +16 | 0 | 1,10 | frase que termina en `?`, `quiz` (qAt) |
| `revelacion` | −4 % | +5 | +2 | 0,70 | frase tras una pregunta, `quiz` (revealAt) |
| `alerta` | −6 % | −9 | +2 | 0,75 | `alert` danger/warn |
| `enfasis` | +6 % | +14 | +1,5 | 0,55 | frase con `¡…!` |
| `cierre` | −4 % | −7 | 0 | 0,60 | `end` |

Encima de cada rol se suman la **posición en el párrafo** (1.ª frase +6 Hz, luego −3 Hz por frase hasta −4, última −5 Hz y −3 %) y una **alternancia** leve (±2 % y ±2 Hz) entre frases neutras, para que dos frases seguidas nunca suenen idénticas. Los roles marcados (gancho, apertura, impacto, pregunta, revelación, alerta, cierre) no llevan la capa de posición.

Pausas de respiración dentro de la frase: `.` 0,32 s · `?` 0,40 · `:` 0,38 · `;` 0,28 · `…` 0,50 · `—` 0,25. Se multiplican por rol: `impacto` ×1,5, `historia` ×1,3, `alerta` y `cierre` ×1,2, `clave` ×1,15, `gancho` ×0,9, `enumerar` ×0,8. No se corta si un lado queda con menos de 3 palabras (izquierda) o 2 (derecha), ni tras abreviaturas (`p.`, `Dr.`, `etc.`).

## Configuración en el spec

```json
"prosodia": { "intensidad": 1, "respiracion": 1, "reenganche": 240,
              "roles": { "clave": { "rate": -8, "pitch": 10 } } }
```
- `intensidad`: 0,5 = más sobrio y documental; 1,3 = más expresivo. Escala tono, velocidad, ganancia y pausas.
- `respiracion`: multiplica las pausas internas. `false` = sin fragmentar.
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
6. Los números van escritos como se dicen ("ciento sesenta y seis casos"). Si son dosis o valores, deja que la escena sea `stats` o pon `"tono": "cifra"`.

## Verificar

- `--narracion` genera solo el audio (`<nombre>-narracion.mp3`) en segundos o minutos, sin renderizar imagen. Escúchalo antes del render.
- `guion.md` muestra el rol y los ajustes de cada frase: `*[clave -6% +14Hz +1.5 dB]*`.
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
