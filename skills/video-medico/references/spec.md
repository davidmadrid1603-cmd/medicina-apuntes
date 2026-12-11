# Formato del spec de video-medico

```json
{
  "name": "triquinosis", "title": "Triquinosis", "brand": "Triquinosis · Infectología",
  "theme": "carne-musculo",
  "voice": { "engine": "edge", "voice": "es-MX-JorgeNeural", "rate": "+0%" },
  "prosodia": { "intensidad": 1, "respiracion": 1, "acentos": 1, "reenganche": 240 },
  "keywords": ["eosinofilia", "CPK", "Trichinella"],
  "chapters": ["Generalidades", "Ciclo biológico", "Patogenia", "Clínica", "Diagnóstico", "Tratamiento"],
  "transition": "zoom",
  "scenes": [ { "type": "...", "chapter": 0, "title": "...", "beats": ["frase 1", "frase 2"] } ]
}
```

## Reglas comunes a todas las escenas

- `beats`: frases de narración (string, u objeto `{"say": "...", "pause": 5, "tono": "clave"}`). Cada beat es un audio. 1-2 oraciones por beat. `pause` fija la pausa posterior (si no, la pone la prosodia según el rol). `tono` fuerza el rol prosódico: `narrar`, `gancho`, `apertura`, `historia`, `impacto`, `explicar`, `enumerar`, `clave`, `cifra`, `pregunta`, `revelacion`, `alerta`, `enfasis`, `cierre` (ver `prosodia.md`).
- `at`: cuándo aparece un elemento. `2` = inicio de la frase 2 (desde 0); `"2+1.5"` = 1,5 s después; `"end-2"` = 2 s antes del fin. Si se omite, el ítem i aparece con la frase i.
- `until`: cuándo desaparece (mismo formato).
- `chapter`: índice (desde 0) de `chapters`; lo muestra el HUD arriba a la derecha.
- `color`: `P`, `P2`, `S`, `A`, `EM`, `OK`, `BLUE`, `RED`, `GREEN`, `AMBER`, `PURPLE`, `TEAL`, `GRAY` o un hex.
- `icon`: nombre de react-icons (`Fa…` FontAwesome 6, `Gi…` Game Icons, `Tb`, `Lu`, `Md`, `Pi`, `Bi`). Si no existe, el motor avisa.
- `zoomTo: [x, y]` (en % de pantalla): punto donde entra la cámara al final de la escena (transición de zoom continuo). Por defecto, el centro.
- `transition: "fade"` en una escena la cambia a fundido.
- `sfxExtra: [{"at": 1, "name": "alert", "gain": -3}]`: efectos manuales. `ambient: "flow"` o `null` para cambiar o quitar el ambiente.
- Texto: `**negrita**` (color + acento hablado), `__palabra__` (solo acento hablado), `==resaltado==`, `*cursiva*`, `{{visible|hablado}}`.

## Escenas

### cover
`kicker`, `title`, `subtitle`, `image` (ruta, se recorta en círculo) o `icon`, `authors`. Muestra los capítulos como chips.

### chapter
`num`, `title`, `subtitle`, `icon`, `color`.

### illus — escenarios 2.5D animados
Campos: `name`, `stages` (lista de `at`: cuándo empieza cada etapa), `labels`, `marks`, `notes`, `cam`, `title`, `opts`.
- `labels`: `{at, text, x, y, dx, dy | lx, ly, icon, color, dark, until}`. `x, y` = punto señalado en px del mundo (1920×1080); `dx, dy` = desplazamiento de la etiqueta en px de pantalla, o `lx, ly` = posición absoluta. En `cuerpo`, `organ` reemplaza `x, y`.
- `marks`: anillos `{at, x, y, r, color, until}`.
- `notes`: tarjetas `{at, title, text, icon, pos: br|tr|bl|tl, until}`.
- `cam`: `[{at, x, y, zoom, dur}]` con `x, y` en % de pantalla.

| `name` | Etapas (`stages`) | Ambiente |
|---|---|---|
| `estomago` | 0 llega la carne con quistes · 1 digestión pepsina + HCl · 2 larvas se desenrollan y van al duodeno | burbujas |
| `intestino` | 0 llegan L1 · 1 invaden el epitelio · 2 adultos · 3 larvas recién nacidas → vénula · 4 expulsión (Th2, mastocitos, moco) | peristalsis |
| `capilar` | 0 larvas en la sangre · 1 eosinófilos y vasculitis · 2 fuga capilar (edema) · 3 una larva sale al músculo | flujo |
| `fibra` | 0 la larva sale del capilar · 1 penetra la fibra · 2 se enrolla · 3 célula nodriza (cápsula, capilares, núcleos) · 4 calcificación | zumbido |
| `cuerpo` | sin etapas: `hot: [{organ, at, color}]` (puntos calientes) y `route: at` (ruta intestino → corazón → pulmón → músculos) | latido |
| `historia` | mini película: `shots` (ver abajo) | — |
| `frotis` | 0 campo normal · 1 aumentan los eosinófilos (contador 3 → 35 %) · 2 foco en un eosinófilo | — |
| `elisa` | 0 placa con sueros · 1 sustrato: los pozos positivos viran a amarillo · 2 entra la tira de Western blot · 3 bandas de 45, 49 y 55 kDa | — |
| `farmaco` | 0 adultos en la mucosa liberando larvas · 1 llega el albendazol · 2 se une al parásito: se paraliza y palidece · 3 expulsión, ya no nacen larvas | — |

Órganos de `cuerpo`: `cerebro, ojos, maseteros, lengua, corazon, pulmones, diafragma, estomago, intestino, deltoides, biceps, cuadriceps, unas, piel, cara`.

### illus · historia (mini película del caso clínico)
```json
{ "type": "illus", "name": "historia", "zoomTo": [50, 30], "beats": ["...", "..."],
  "shots": [
    { "at": 0, "bg": "patio", "label": "Domingo, 2 p. m.", "caption": "Parrillada", "push": [1, 1.06], "focus": [960, 540], "fx": "impacto",
      "props": [ { "type": "parrilla", "x": 1380 } ],
      "actors": [ { "x": 1080, "sex": "m|f", "kid": false, "scale": 1, "skin": "#E8B48F", "shirt": "#5C6B3A", "pants": "#4B3B2B", "hair": "#3A2418",
                    "acts": [ { "at": 0, "action": "cocinar", "mood": "feliz" }, { "at": "0+3", "action": "comer", "x": 900 } ] } ] } ] }
```
- Un plano dura hasta que empieza el siguiente. `push` = zoom lento del plano [inicio, fin]; `focus` = centro del zoom; `fx: "impacto"` = destello, sacudida y golpe sonoro.
- Fondos (`bg`): `bosque`, `patio`, `cuarto`, `laboratorio`, `espejo` (primer plano frente al espejo; usar actor con `y` ≈ 1250 y `scale` 1,25), `consultorio`, `oscuro`.
- Utilería (`props`): `parrilla {x}`, `mesa {x, w}`, `icono {icon, x, y, size, color, flip}` (cualquier ícono: `GiBoar`, `GiPig`, `GiCow`, `GiMosquito`…), `termometro {x, y, from, to, at, min, max}` (escala; por defecto 35–41 °C), `calendario {x, y, from, to, label, at, dur}`, `texto {text, x, y, size, color, at}`, `corte {x, y, r, at}` (corte del alimento con larvas enquistadas).
- Actor: `x`, `y`, `sex: "f"`, `kid`, `scale`, `skin`, `shirt`, `pants`, `hair`, `shoes`, `bata: true` (médico: bata con solapas, bolsillos y corbata; `shirt` = camisa de abajo), `mangas: "largas" | "cortas"`, `look` (giro de cabeza inicial, −1 izquierda … 1 derecha), `flip`, `hold`, `holdL`.
- `acts`: `{at, action, mood, x, look, hold, holdL, flip}`. Cada campo cambia solo lo que nombra.
- **Caminar**: basta con cambiar `x` en un `act`. El personaje camina (piernas con rodilla, brazos opuestos, rebote, cabeza girada hacia donde va) a ~260 px/s, mínimo 1,2 s. El último actor de la lista se dibuja delante: el que cruza la escena va al final.
- Acciones: `idle`, `comer` (el chorizo llega a la boca, mordiscos que lo acortan, masticación), `cocinar` (pinza), `saludar`, `reir`, `abdomen`, `ojos` (toca el párpado hinchado sin taparlo), `mandibula`, `mialgia`, `termometro`, `escalofrio`, `caderas` (manos en la cintura, codos afuera), `mostrar`, `senalar` (índice extendido), `explicar` (mano abierta que acompaña), `asentir` (cabeza), `tomar` (lleva algo a la boca: pastillas), `abrazar`, `estirarse`. `hold` / `holdL`: `chorizo`, `termometro`, `pinza`, `plato`, `carpeta`, `pastillas`, `jeringa`.
- Estados de ánimo (`mood`): `neutro`, `feliz`, `risa`, `preocupado`, `enfermo`, `fiebre` (rubor, sudor, temblor), `dolor`, `edema` (párpados hinchados), `sorpresa`, `triste`, `cansado`, `alivio`, `atento`, `serio`. Cambian con transición suave.
- Siempre vivos: parpadeo con párpado, respiración visible (más rápida con fiebre o dolor), cejas y boca marcadas (dientes y lengua al reír o masticar), sombras suaves en el cuerpo y en el suelo. Cuando la mano sube a la cara, el brazo pasa delante de la cabeza.

### figure
`image` (SVG o imagen), `cam`, `marks` y `labels` con `x, y` en **% de la imagen**, `caption`.

### mechanism (patogenia → clínica)
`rows: [{at, atClin, color, mech: {icon, title, text}, clin: {icon, title, text}}]` (máximo 4), `left`, `right` (encabezados).

### timeline
`points: [{value, title, text, at, pos (0-100), color}]`. El cursor viaja de punto en punto.

### cycle
`nodes: [{icon, title, when, text, at, color}]`, `closed` (cierra el círculo), `rx`, `ry`. `text` aparece en el centro mientras se narra ese nodo.

### bullets
`items: [{icon, title, text, at, color}]`, `side: {image | icon, caption, shape: "circle", at}`, `focus: false` para no atenuar los demás.

### cards
`cols`, `items: [{icon, title, lines: [], tag, at, color}]`.

### stats
`items: [{value: "400 mg", label, icon, at, count: false}]`. Si el valor empieza con número, cuenta hacia arriba.

### table
`columns: []`, `rows: [[...]] | [{cells: [], at}]`, `hl`: índice de columna destacada.

### alert
`heading`, `text` o `lines: ["..." | {text, at}]`, `icon`, `tone: danger | warn | ok`, `at`.

### quote
`kicker`, `text`, `foot`, `at`, `footAt`.

### case (tarjeta estática)
`patient: {icon, title, sub, chips: []}`, `items: [{icon, title, text, tone: "em", at}]`, `question: {text, at}`.

### quiz (solo en la ronda final)
El motor avisa (`AVISO`) si hay un `quiz` seguido de contenido o una escena con `ask`: David no quiere preguntas durante la explicación. `ask` queda solo por compatibilidad; no usarlo.
`question`, `options` (4), `answer` (índice), `explain`, `qAt` (frase de la pregunta), `revealAt` (frase de la respuesta). La frase de la pregunta lleva `"pause": 5`: esa pausa es la cuenta regresiva.

### end
`items: [{text, at}]` (puntos clave), `sources: []`, `sourcesAt`.

## Efectos de sonido (`scripts/sfx.py`)
Puntuales: `pop`, `tick`, `swish`, `whoosh`, `chime`, `alert`, `reveal`, `thump`. Ambientes: `flow`, `bubbles`, `gurgle`, `heartbeat`, `hum`.
Se disparan solos según la animación (aparición de etiquetas, flechas, capítulos, cambios de plano, impacto). Volumen: `sfxVolume` (−12 dB por defecto) y `ambientVolume` (−24 dB).

## Léxico (`scripts/lexico.json`)
- `neutro`: regionalismo → forma neutra (cambia voz y subtítulo; el motor imprime cada reemplazo).
- `pronunciacion`: sigla o unidad → cómo la lee la voz (el subtítulo conserva la sigla).
Ampliable por video con `"lexico": {"pronunciacion": {"TSH": "te ese hache"}}` en el spec.
