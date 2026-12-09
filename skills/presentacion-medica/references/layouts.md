# Catálogo de layouts — `medslides.js`

Todas las funciones son `async` (usa `await`). Todas aceptan `notes` (notas del orador, texto plano) y, salvo la portada, ponen pie de página y número de lámina automáticamente.

Lienzo de 16:9 (10" × 5.625"). Los límites de texto son orientativos para que nada se desborde; si te pasas, revisa la lámina renderizada.

`color` acepta un nombre (`TEAL`, `RED`, `AMB`, `BLUE`, `GREEN`, `PURPLE`, `ROSE`) o un hex sin `#`. Si se omite, se usa el acento del deck.

---

## Constructor

```js
new Deck({ title, footer, accent = 'TEAL', author })
```
`footer` es el texto del pie de página (por defecto, `title`). Pasa `footer: ''` para quitarlo.

## 1. `titleSlide` — Portada
```js
{ kicker, title, subtitle, author, date, icon = 'FaStethoscope' }
```
- `kicker`: rótulo pequeño en mayúsculas ("Seminario de Nefrología"), máx. ~35 caracteres
- `title`: máx. ~55 caracteres (2 líneas a 38 pt)
- `subtitle`: máx. ~70 caracteres

## 2. `section` — Separador
```js
{ num, title, subtitle }
```
Fondo teñido del color de acento y número grande. Úsalo solo en decks largos (>12 láminas).

## 3. `caseSlide` — Presentación de caso
```js
{ title = 'Caso clínico', subtitle, story: [frases], data: [{ value, label, alert }] }
```
- `story`: 2-4 frases cortas (máx. ~250 caracteres en total). Quién, qué, cuándo, cómo.
- `data`: hasta 5 datos clave (signos vitales, laboratorio). `value` máx. ~10 caracteres ("160/100", "1.8 mg/dL"); `label` máx. ~14. Con `alert: true` el dato aparece en rojo, para marcar valores anormales.

## 4. `oneLiner` — Representación del problema
```js
{ title, text, qualifiers: [{ label, value }] }
```
- `text`: la frase de pasillo, máx. ~140 caracteres
- `qualifiers`: 2-4 calificadores semánticos (Curso: agudo · Síndrome: nefrítico · Perfil: varón joven)

## 5. `compare` — Comparación de 2-3 entidades
```js
{ title, subtitle, takeaway, columns: [{ name, color, icon, where, stat, statLabel, bullets }] }
```
- `name`: nombre en mayúsculas; `where`: localización o mecanismo breve (máx. ~28 caracteres)
- `stat`: el discriminador estrella, máx. ~20 caracteres con 2 columnas y ~14 con 3
- `bullets`: 2-3, máx. ~35 caracteres cada uno
- `takeaway`: frase de cierre en cursiva bajo las tarjetas (opcional)

## 6. `stats` — Cifras grandes (2-4)
```js
{ title, subtitle, takeaway, items: [{ value, label, detail, color }] }
```
- `value`: la cifra con unidad. El tamaño de letra se ajusta solo para caber en una línea; aun así, máx. ~12 caracteres.
- `label`: qué es (máx. ~25); `detail`: el porqué en una línea (máx. ~60)

## 7. `flow` — Proceso / pasos (3-5)
```js
{ title, subtitle, takeaway, steps: [{ title, text, color }] }
```
- Con 5 pasos: `title` máx. ~22 caracteres y `text` máx. ~60. Con 3 pasos cabe aproximadamente el doble.
- Úsalo para el plan de trabajo, una cascada fisiopatológica o el manejo inicial.

## 8. `decision` — Algoritmo diagnóstico
```js
{ title, subtitle, question, yes: { title, text, label, color }, no: {...}, unexpected }
```
- `question`: máx. ~50 caracteres
- `yes` / `no`: rama positiva (verde) y negativa (roja); `text` máx. ~120 caracteres. `label` cambia "SÍ"/"NO" (por ejemplo "BAJO"/"NORMAL").
- `unexpected`: el bloque **"¿Qué NO se esperaría?"**, la singularidad que obliga a replantear el diagnóstico (máx. ~130 caracteres).
- Para un algoritmo de varios niveles, encadena varias láminas `decision`, una por pregunta.

## 9. `iconList` — Lista con íconos (2-4)
```js
{ title, subtitle, takeaway, items: [{ icon, title, text, color }] }
```
Con 4 ítems se arma una grilla 2×2; con 2-3, filas. `text` máx. ~90 caracteres. Sirve para manifestaciones por sistema, complicaciones y factores de riesgo.

## 10. `table` — Tabla (≤6 filas)
```js
{ title, subtitle, head: [...], rows: [[...]], colW: [...], legend }
```
- Una celda puede ser un texto o `{ text, alert: true }` (rojo y negrita, para el hallazgo anormal) o `{ text, bold: true }`.
- La primera columna va en negrita automáticamente.
- `colW`: anchos en pulgadas; la suma debe ser 9.
- `legend`: leyenda de abreviaturas, obligatoria si la tabla usa siglas.
- Con más de 6 filas, divide la tabla en dos láminas.

## 11. `alert` — Urgencia
```js
{ title, text, action }
```
Tarjeta roja grande con ícono de advertencia. `text` máx. ~150 caracteres; `action` (la conducta inmediata) máx. ~130.

## 12. `image` — Imagen + puntos clave
```js
{ title, subtitle, path | data, caption, bullets }
```
La imagen va a la izquierda (5" × 3.3", sin deformar) y 2-4 viñetas a la derecha. Sin `path` ni `data` aparece un recuadro vacío como espacio reservado. Indica la fuente de la imagen en `caption`.

## 13. `takeaways` — Para llevar
```js
{ title = 'Para llevar', items: [...] }
```
3-5 mensajes numerados, máx. ~90 caracteres cada uno.

## 14. `sources` — Fuentes
```js
{ title = 'Fuentes', items: [...] }
```
Formato: guía o autores, título, revista o editorial, año.

---

## Utilidades exportadas
- `C`: paleta (`C.RED`, `C.INK`, `C.MUTED`...)
- `tint(color, f)`: versión clara de un color (f entre 0 y 1; 0.9 = muy claro)
- `d.pres`: la instancia de `pptxgenjs`, para una lámina a medida que ningún layout cubre. Mantén la misma tipografía (Cambria para títulos, Calibri para el texto) y los mismos márgenes (0.5").
