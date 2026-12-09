# Catálogo de bloques — `infografia.js`

```bash
node <skill>/scripts/infografia.js spec.json /ruta/salida/nombre
# → nombre.png (alta resolución, 2×), nombre.pdf (una página continua), nombre.html (editable)
# → al final imprime la lista de IMÁGENES PENDIENTES
```

Spec mínimo:
```json
{ "title": "Litiasis renal", "theme": "nefro-ambar", "style": "pop", "blocks": [ ... ] }
```
- `theme`: paleta por especialidad, ver `colorimetria.md` §6. `colors` sobrescribe claves sueltas (`p`, `p2`, `s`, `a`, `ink`, `bg`, `em`).
- `style`: `pop` (por defecto: Bebas Neue, cintas inclinadas, sombras sólidas) o `editorial` (títulos en DM Serif, filetes finos, sobrio, tipo revista científica).
- `background`: `motif` (por defecto: siluetas del tema en línea fina, al 9 % y difuminadas hacia el centro), `hex`, `dots`, `grid` o `plain`.
- `motifs`: lista de siluetas para el fondo (ver más abajo). Si no se da, se eligen por la patología del título o por el tema.
- `headerMark`: silueta de la marca de agua de la cabecera. `headerDeco`: `marca` (por defecto) o `trazo` (ECG; por defecto solo en `cardio-rojo`).
- `width`: 1080 por defecto. `scale`: 2 por defecto (PNG de 2160 px de ancho).
- El primer bloque `header` y el último `footer` se colocan a sangre (de borde a borde).

**Control de calidad automático:** al renderizar, el motor imprime `CONTROL DE CALIDAD` con desbordes, textos fuera del borde, texto bajo 14 px y contraste WCAG insuficiente (4,5:1 texto normal, 3:1 texto grande). Corrige todo aviso antes de entregar.

**Marcado de texto** (en cualquier texto): `**énfasis**` (negrita en rojo), `==resaltado==` (marcador), `__subrayado__`, `*cursiva*` y `\n` (salto de línea).

**Colores por ítem:** prefiere los **semánticos del tema** `P` (dominante), `S` (secundario), `A` (acento), `P2` (oscuro) y `EM` (alerta), que cambian solos con el tema. También existen `RED CORAL ORANGE AMBER YELLOW LIME GREEN TEAL CYAN BLUE NAVY PURPLE MAUVE PINK OLIVE BROWN GRAY` o un hex.
- El texto sobre una cinta o bloque de color se elige solo (blanco u oscuro según contraste).
- Un color claro (ámbar, amarillo, lima) usado como texto pasa solo al tono oscuro del tema: los claros son de relleno, nunca de texto.

**Bandas de sección:** `"band": "tint"` o `"dark"` en un bloque `section` pinta un fondo a sangre detrás de esa sección hasta la siguiente, con degradado progresivo arriba y abajo (sin cortes bruscos). Alterna secciones con y sin banda. **Datos codificados por color (`donuts`, `bars`, `chart`, `pictogram`) nunca van sobre banda oscura:** el motor la baja a `tint` y avisa. La banda oscura es para texto, `hero` o `callout`.

**Siluetas (fondo y cabecera):** formas propias en línea fina `rinon calculo gota eritrocito neurona alveolo fasciola huevo lombriz trichinella taenia giardia plasmodio ameba bacilo virus mosquito ascaris quiste`, o cualquier ícono por nombre (`GiKidneys`, `GiBrain`, `GiLungs`...). En infectología la patología del título elige el patógeno (fasciolosis → fasciola, malaria → plasmodio, tuberculosis → bacilo, dengue → mosquito, etc.).

**Íconos:** por prefijo, `Fa*` (FontAwesome 6), `Gi*` (game-icons, que tiene **órganos**: `GiKidneys`, `GiLungs`, `GiBrain`, `GiHeartOrgan`, `GiLiver`, `GiStomach`, `GiBoneKnife`, `GiMedicines`, `GiDna1`, `GiVirus`, `GiMicroscope`), `Tb*` (Tabler), `Lu*` (Lucide), `Md*`, `Bi*`, `Pi*`.

## Imágenes (`image` en cualquier bloque que la acepte)
```json
{ "src": "fotos/jenner.jpg", "need": "Retrato de Edward Jenner (grabado)", "shape": "circle", "size": "600×600 px", "pos": "center top" }
```
- Con `src` existente, la imagen se incrusta. La ruta es relativa al spec.
- Sin `src` (o si el archivo no existe), queda un **hueco marcado "IMAGEN N"** con la descripción y el número entra en la lista de pendientes.
- `shape`: `circle`, `rounded`, `blob` (mancha orgánica), `hexi` (solo en hexgallery) o `full`: la imagen entera, sin recortar y con su propio alto. Úsalo para ilustraciones vectoriales propias (ciclos, esquemas): con `rounded` el bloque `image` las corta a 380 px.
- `pos`: `object-position` para encuadrar caras.

---

## Bloques

| Bloque | Campos | Para qué |
|---|---|---|
| `header` | `style` (`diagonal`/`banner`), `kicker`, `pill` (palabra en píldora blanca), `title`, `subtitle` (cinta de color), y uno de: `image`, `bigNumber`+`bigNumberLabel`, `icon` | Cabecera a sangre con rayas, línea de ECG y corte diagonal |
| `hero` | `value`, `kicker`, `text`, `icon`, `color` | Cifra gigante a todo el ancho (230 px). **Una vez por pieza**, como golpe de escala |
| `intro` | `text`, `icon`, `color` | Globo de color con la idea gancho (1-2 frases) |
| `section` | `num`, `title`, `subtitle`, `color` | Título de sección en cinta inclinada con número en círculo. Mejor si es una pregunta |
| `stats` | `items[{value, label, icon, color}]` (2-4) | Cifras gigantes en tarjetas |
| `pictogram` | `total`, `filled`, `icon`, `big`, `text`, `color` | "1 de cada 4": muñecos llenos y vacíos |
| `donuts` | `items[{value 0-100, display, label, color}]` (2-5) | Proporciones; `display` admite rangos ("70–80%"). Sin `color`, cada dona toma su color de la **paleta categórica validada del tema**, en orden; la cifra va en tinta oscura y la etiqueta lleva un cuadrito del color |
| `bars` | `title`, `items[{label, value, display, color}]`, `max` | Comparar magnitudes (sensibilidades, prevalencias) |
| `chevrons` | `items[{value, label, color}]` (2-5) | Umbrales o escalas en secuencia (tamaño, estadios) |
| `chart` | `title`, `points[[x,y]]`, `xTicks`, `yTicks`, `xLabel`, `yLabel`, `ySuffix`, `zones[{from,to,label,color}]`, `notes[{x,y,text}]` | Curva suave con área (dosis-respuesta, evolución). `zones` sombrea rangos y `notes` pone anotaciones a mano |
| `timeline` | `items[{year, text}]` (4-7) | Historia horizontal (de la guía 1977 a la de 2025) |
| `milestones` | `items[{tag, title, text, color, images[]}]` (3-6) | Eje central en zigzag con números grandes, píldoras de color, fotos y flechas curvas. El bloque estrella |
| `versus` | `left`, `right` (p. ej. "2017"/"2025"), `rows[{label, left, right, changed}]` | Antes/ahora o entidad A/B por criterio. `changed:false` deja la celda sin resaltar |
| `cards` | `cols` (2-3), `items[{icon, title, lines[], tag, color, image}]` | Opciones o tipos (ejercicios, fármacos); `tag` es la cinta inferior |
| `hexgallery` | `items[{image, label, color}]` (3-5) | Galería de imágenes en hexágonos alternados |
| `checklist` | `title`, `items[]` | Recomendaciones o criterios |
| `callout` | `title`, `text`, `icon`, `color`, `variant` | Alerta o mensaje clave. `variant`: `barra` (por defecto: tarjeta blanca con barra lateral gruesa e ícono en círculo), `solido` (bloque rojo, solo para una emergencia vital), `etiqueta` (sello lateral con `label`), `franjas`, `linea` |
| `rueda` | `center{kicker, title, text, color}`, `items[{title, text, icon, color}]` (3-6; 4 queda en diagonales) | Síndrome o concepto central (tétrada, criterios, pilares del tratamiento): círculo oscuro con anillo punteado y círculos grandes de color con ícono; el texto va afuera. `text` admite una lista de líneas. Dibujo aprobado (triquinosis) |
| `embudo` | `items[{label, tag, text}]` (3-7), `groups[{label, text, from, to, color}]`, `footer` | De la sospecha a la confirmación: niveles que se estrechan y se oscurecen. `groups` dibuja llaves a la derecha sobre los niveles `from`–`to` (índices desde 0), p. ej. caso probable/confirmado; usa `
` o listas para partir líneas. Dibujo aprobado (triquinosis) |
| `flow` | `items[]` (2-5) | Cadena corta de pasos en píldoras con flechas |
| `table` | `head[]`, `rows[[]]`, `legend` | Tabla breve (≤6 filas); la primera columna va en negrita |
| `image` | `image`, `side` (true = imagen + texto), `title`, `bullets[]`, `caption` | Imagen destacada |
| `note` | `text`, `align` (`right`) | Anotación manuscrita, horizontal (máx. 1-2 por pieza) |
| `wave` | `color`, `opacity` | Separador ondulado entre partes |
| `row` | `cols[bloques]`, `widths[]` | Pone bloques lado a lado (p. ej. `chart` + `checklist`) |
| `footer` | `source`, `authors[]`, `references[]` | Pie oscuro con la fuente en píldora, autores y referencias |

## Ritmo visual (lo revisa el control de calidad)
- **Cada sección necesita al menos un ancla visual:** una ilustración (`image`), un gráfico (`chart`, `bars`, `donuts`, `embudo`, `rueda`), una cifra (`hero`, `stats`, `chevrons`) o una banda de color. Si no la tiene, el motor avisa: `Ritmo: la sección … no tiene ancla visual`.
- **No más de 2 bloques planos seguidos** (`cards` sin imagen, `checklist`, `table`, `flow`, `note`, `versus`, `timeline`). Al tercero el motor avisa.
- **Primero las ilustraciones, después los huecos de foto.** Antes de dejar un hueco "IMAGEN N", dibuja como SVG lo que sí se puede dibujar: el ciclo de vida, el mecanismo, el algoritmo diagnóstico, la tétrada. Los huecos quedan para lo que solo una foto real muestra: lesiones, frotis, biopsias, imágenes radiológicas.
- La mitad inferior de un póster tiende a apagarse (diagnóstico y tratamiento son listas). Reparte desde el inicio: `embudo` en diagnóstico; `stats` con las dosis y `chevrons` en tratamiento; `wave` entre secciones.

## Recetas según el tipo de tema
- **Historia o descubrimientos:** `header` (imagen o `bigNumber`) → `intro` → `milestones` con retratos → `timeline` → `footer`.
- **Actualización de guía (2017 → 2025):** `header` → `intro` → `timeline` → `versus` → `cards` por comorbilidad → `callout` → `footer`.
- **Enfermedad o salud pública:** `header` → `intro` → `stats` + `pictogram` → `donuts` o `chart` → `milestones` (diagnóstico) → `chevrons` → `callout` → `checklist` → `footer`.
- **Enfermedad infecciosa o parasitaria (ciclo, patogenia, clínica, diagnóstico, tratamiento):** `header` con la silueta del agente → `intro` → ciclo de vida como `image` `full` + `chevrons` con los tiempos → patogenia en `cards` por fase + esquema `full` + `callout` → clínica con `hero` (incubación) y `rueda` (síndrome) + `cards` con fotos → diagnóstico con `embudo` + `milestones` con fotos → tratamiento con `stats` (dosis) + `cards` + `chevrons` (eficacia por fase) + `callout` → `footer`. `wave` entre secciones. Ejemplo resuelto: triquinosis (Infectología, dic 2026).
- **Intervención (ejercicio, dieta):** `header` → `stats` → `chart` con zonas (dosis-respuesta) → `cards` con `tag` (tipos y dosis) → `checklist` → `callout` → `footer`.
