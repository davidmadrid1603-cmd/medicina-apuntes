# Catálogo de bloques — `infografia.js`

```bash
node <skill>/scripts/infografia.js spec.json /ruta/salida/nombre
# → nombre.png (alta resolución, 2×), nombre.pdf (una página continua), nombre.html (editable)
# → al final imprime la lista de IMÁGENES PENDIENTES
```

Spec mínimo:
```json
{ "title": "Tema", "theme": "menta-coral", "background": "hex", "blocks": [ ... ] }
```
- `theme`: ver `colorimetria.md`. `colors` sobrescribe claves sueltas (`p`, `p2`, `s`, `a`, `ink`, `bg`, `em`).
- `background`: `hex` (trama de hexágonos tipo molécula), `dots`, `grid` o `plain`. Siempre lleva además manchas de color y una textura de grano.
- `width`: 1080 por defecto. `scale`: 2 por defecto (PNG de 2160 px de ancho).
- El primer bloque `header` y el último `footer` se colocan a sangre (de borde a borde).

**Marcado de texto** (en cualquier texto): `**énfasis**` (negrita en rojo), `==resaltado==` (marcador), `__subrayado__`, `*cursiva*` y `\n` (salto de línea).

**Colores por ítem:** `RED CORAL ORANGE AMBER YELLOW LIME GREEN TEAL CYAN BLUE NAVY PURPLE MAUVE PINK OLIVE BROWN GRAY` o un hex.

**Íconos:** por prefijo, `Fa*` (FontAwesome 6), `Gi*` (game-icons, que tiene **órganos**: `GiKidneys`, `GiLungs`, `GiBrain`, `GiHeartOrgan`, `GiLiver`, `GiStomach`, `GiBoneKnife`, `GiMedicines`, `GiDna1`, `GiVirus`, `GiMicroscope`), `Tb*` (Tabler), `Lu*` (Lucide), `Md*`, `Bi*`, `Pi*`.

## Imágenes (`image` en cualquier bloque que la acepte)
```json
{ "src": "fotos/jenner.jpg", "need": "Retrato de Edward Jenner (grabado)", "shape": "circle", "size": "600×600 px", "pos": "center top" }
```
- Con `src` existente, la imagen se incrusta. La ruta es relativa al spec.
- Sin `src` (o si el archivo no existe), queda un **hueco marcado "IMAGEN N"** con la descripción y el número entra en la lista de pendientes.
- `shape`: `circle`, `rounded`, `blob` (mancha orgánica) o `hexi` (solo en hexgallery).
- `pos`: `object-position` para encuadrar caras.

---

## Bloques

| Bloque | Campos | Para qué |
|---|---|---|
| `header` | `style` (`diagonal`/`banner`), `kicker`, `pill` (palabra en píldora blanca), `title`, `subtitle` (cinta de color), y uno de: `image`, `bigNumber`+`bigNumberLabel`, `icon` | Cabecera a sangre con rayas, línea de ECG y corte diagonal |
| `intro` | `text`, `icon`, `color` | Globo de color con la idea gancho (1-2 frases) |
| `section` | `num`, `title`, `subtitle`, `color` | Título de sección en cinta inclinada con número en círculo. Mejor si es una pregunta |
| `stats` | `items[{value, label, icon, color}]` (2-4) | Cifras gigantes en tarjetas |
| `pictogram` | `total`, `filled`, `icon`, `big`, `text`, `color` | "1 de cada 4": muñecos llenos y vacíos |
| `donuts` | `items[{value 0-100, display, label, color}]` (2-5) | Proporciones; `display` admite rangos ("70–80%") |
| `bars` | `title`, `items[{label, value, display, color}]`, `max` | Comparar magnitudes (sensibilidades, prevalencias) |
| `chevrons` | `items[{value, label, color}]` (2-5) | Umbrales o escalas en secuencia (tamaño, estadios) |
| `chart` | `title`, `points[[x,y]]`, `xTicks`, `yTicks`, `xLabel`, `yLabel`, `ySuffix`, `zones[{from,to,label,color}]`, `notes[{x,y,text}]` | Curva suave con área (dosis-respuesta, evolución). `zones` sombrea rangos y `notes` pone anotaciones a mano |
| `timeline` | `items[{year, text}]` (4-7) | Historia horizontal (de la guía 1977 a la de 2025) |
| `milestones` | `items[{tag, title, text, color, images[]}]` (3-6) | Eje central en zigzag con números grandes, píldoras de color, fotos y flechas curvas. El bloque estrella |
| `versus` | `left`, `right` (p. ej. "2017"/"2025"), `rows[{label, left, right, changed}]` | Antes/ahora o entidad A/B por criterio. `changed:false` deja la celda sin resaltar |
| `cards` | `cols` (2-3), `items[{icon, title, lines[], tag, color, image}]` | Opciones o tipos (ejercicios, fármacos); `tag` es la cinta inferior |
| `hexgallery` | `items[{image, label, color}]` (3-5) | Galería de imágenes en hexágonos alternados |
| `checklist` | `title`, `items[]` | Recomendaciones o criterios |
| `callout` | `title`, `text`, `icon`, `color` | Alerta o mensaje clave ("No reemplaza el tratamiento") |
| `flow` | `items[]` (2-5) | Cadena corta de pasos en píldoras con flechas |
| `table` | `head[]`, `rows[[]]`, `legend` | Tabla breve (≤6 filas); la primera columna va en negrita |
| `image` | `image`, `side` (true = imagen + texto), `title`, `bullets[]`, `caption` | Imagen destacada |
| `note` | `text`, `align` (`right`) | Anotación manuscrita en rojo (máx. 1-2 por pieza) |
| `wave` | `color`, `opacity` | Separador ondulado entre partes |
| `row` | `cols[bloques]`, `widths[]` | Pone bloques lado a lado (p. ej. `chart` + `checklist`) |
| `footer` | `source`, `authors[]`, `references[]` | Pie oscuro con la fuente en píldora, autores y referencias |

## Recetas según el tipo de tema
- **Historia o descubrimientos:** `header` (imagen o `bigNumber`) → `intro` → `milestones` con retratos → `timeline` → `footer`.
- **Actualización de guía (2017 → 2025):** `header` → `intro` → `timeline` → `versus` → `cards` por comorbilidad → `callout` → `footer`.
- **Enfermedad o salud pública:** `header` → `intro` → `stats` + `pictogram` → `donuts` o `chart` → `milestones` (diagnóstico) → `chevrons` → `callout` → `checklist` → `footer`.
- **Intervención (ejercicio, dieta):** `header` → `stats` → `chart` con zonas (dosis-respuesta) → `cards` con `tag` (tipos y dosis) → `checklist` → `callout` → `footer`.
