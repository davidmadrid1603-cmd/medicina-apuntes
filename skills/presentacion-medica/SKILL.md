---
name: presentacion-medica
description: Crea presentaciones PowerPoint (.pptx) de medicina con diseño profesional y consistente (estilo claro tipo NotebookLM) para exponer en clase, seminarios o presentar casos clínicos. Usar SIEMPRE que el usuario pida una presentación, láminas, diapositivas, slides, PPT/PPTX, "un seminario de X", "exponer X", "presentar el caso de X" o "hazme una lámina de X" sobre cualquier tema médico, aunque no diga "PowerPoint". También para convertir apuntes .md del repo (revisiones, planes de trabajo) o contenido que el usuario pegue en láminas. Usa la librería propia scripts/medslides.js en lugar de diseñar cada lámina desde cero.
---

# Presentación médica

Genera presentaciones `.pptx` para que David **exponga** un tema o un **caso clínico** frente a un público (clase, seminario, docentes). Las láminas son apoyo visual: poco texto, letra grande y un elemento visual por lámina. La explicación completa va en las **notas del orador**, que es donde David lee el "por qué" mientras expone.

Responde siempre en español.

---

## 1. Antes de construir: aclarar lo mínimo

Pregunta solo lo que falte (en un solo mensaje):

- **Tema y tipo**: ¿seminario de una patología o presentación de un caso clínico?
- **Extensión**: el usuario la define (número de láminas o minutos). Si da minutos, calcula ~1 lámina por minuto. Si no la dio, pregúntala; no la inventes.
- **Fuente del contenido**, según lo que diga el usuario:
  - **Contenido pegado o archivo indicado** → úsalo como fuente principal; no lo contradigas. Si detectas un error médico, señálalo en tu respuesta en vez de corregirlo en silencio.
  - **"Investiga X"** → busca en fuentes de alto estándar (guías vigentes de la sociedad correspondiente con año, Harrison, UpToDate, revisiones en NEJM, Lancet, JAMA o BMJ). Cita cada guía en la lámina de fuentes.
  - **Hay apuntes del tema en el repo** (`*Revision*`, `*Plan de trabajo*`) → ofrécelos como base.

## 2. Planificar el deck (y mostrarlo)

Escribe un esquema breve: una línea por lámina con el **layout** y el **mensaje único** de esa lámina. Muéstraselo al usuario antes de construir si el deck tiene más de 6 láminas. Así corrige el rumbo antes de que se invierta el trabajo.

Cada lámina tiene **un solo mensaje**. El título lo enuncia, y conviene que sea una afirmación o una pregunta ("¿Dónde está la lesión glomerular?") en vez de un rótulo ("Fisiopatología").

### Estructura sugerida: seminario de patología
1. Portada (`titleSlide`)
2. Caso prototipo (`caseSlide`): activa el *illness script* antes de cualquier definición
3. Representación del problema (`oneLiner`)
4. Fisiopatología (`flow` o `iconList`): el mecanismo en 3-5 pasos encadenados
5. Manifestaciones (`iconList`), con el hallazgo sello destacado
6. Subtipos o diferenciales (`compare`): discriminadores, no lo que comparten
7. Plan de trabajo (`flow`) + algoritmo (`decision`, incluido "¿Qué NO se esperaría?")
8. Valores normales vs hallazgo (`table`), siempre con cifra y unidades
9. Urgencias (`alert`) si las hay
10. Para llevar (`takeaways`) + Fuentes (`sources`)

### Estructura sugerida: caso clínico
1. Portada → 2. Presentación del caso (`caseSlide`) → 3. Representación del problema (`oneLiner`) → 4. Diagnósticos diferenciales (`compare` con 2-3 hipótesis y su discriminador) → 5. Plan de trabajo (`flow`) → 6. Resultados (`table` o `stats`, con anormales en rojo) → 7. Razonamiento (`decision`) → 8. Diagnóstico final + discusión (`iconList`) → 9. Perlas (`takeaways`) → 10. Fuentes.

Usa `section` como separador solo en decks de más de 12 láminas.

## 3. Construir con la librería

Ejecuta `scripts/setup.sh` una vez por sesión: instala las dependencias en `~/.cache/medslides` y no hace nada si ya están.

Escribe un script `.js` en el scratchpad (no en el repo) que use la librería:

```js
const { Deck } = require('<ruta-skill>/scripts/medslides.js');
(async () => {
  const d = new Deck({ title: 'Glomerulopatías · Seminario', accent: 'TEAL' });
  await d.titleSlide({ kicker: 'Seminario de Nefrología', title: '...', subtitle: '...', author: 'David', date: '...', icon: 'FaFilter' });
  await d.compare({ title: '...', columns: [...], notes: 'Explicación para el orador...' });
  // ...
  await d.finish('/ruta/salida.pptx');
})();
```

- **Catálogo completo de layouts, parámetros y límites de texto:** `references/layouts.md`. Léelo antes de escribir el script.
- **Ejemplo funcional con los 14 layouts:** `scripts/ejemplo.js`. Cópialo como punto de partida.
- **Acento de color** según la especialidad, para que cada tema tenga identidad: nefrología `TEAL`, cardiología `RED`, neurología `PURPLE`, endocrinología `AMB`, neumología e infectología `BLUE`, gastroenterología `GREEN`, reumatología `ROSE`. Dentro de un deck, usa los colores con significado constante: `RED` = urgente/anormal, `GREEN` = sí/normal, `AMB` = precaución.
- **Íconos**: nombres de `react-icons/fa` (FontAwesome 5): `FaHeartbeat`, `FaLungs`, `FaBrain`, `FaTint`, `FaVial`, `FaXRay`, `FaPills`, `FaUserInjured`, `FaFilter`, `FaBone`, `FaVirus`, `FaMicroscope`, `FaStethoscope`, `FaSyringe`, `FaProcedures`. Un nombre que no existe no rompe nada, pero el círculo queda vacío.

## 4. Reglas de contenido médico

Son las que hacen que la presentación sirva frente a docentes:

- **Cifras exactas con unidades** ("<3.0 g/dL", no "albúmina baja"). Un docente pregunta "¿cuánto?", y la lámina debe responderlo.
- **El "por qué" va en las notas del orador**: mecanismo, valor de corte e implicación terapéutica, en un párrafo por lámina. La lámina muestra el qué; las notas preparan a David para explicar el porqué. Todas las láminas de contenido llevan `notes`.
- **Fuentes**: guía con nombre y año en la lámina de fuentes. Si el contenido vino de los apuntes del usuario, cita las guías que esos apuntes citan.
- **Discriminadores, no generalidades**: en comparaciones, muestra lo que diferencia a las entidades, no lo que comparten.
- Si el usuario dio el contenido, no agregues datos inventados para "rellenar". Si falta algo importante, dilo.

## 5. Control de calidad visual (obligatorio)

```bash
<ruta-skill>/scripts/render.sh /ruta/salida.pptx   # genera lamina-N.jpg junto al pptx
```

Mira todas las láminas. Lo más frecuente:
- **Texto desbordado o cortado** (sobre todo en `flow` con 5 pasos y en `compare` con 3 columnas). Acorta el texto; no bajes de 12 pt.
- Una cifra o palabra partida entre dos líneas ("26" en una línea y "mg" en la siguiente).
- Láminas con demasiado texto: si una lámina tiene más de unas 40 palabras visibles, divídela o pasa texto a las notas.

Corrige en el script, vuelve a generar y revisa solo las láminas cambiadas.

## 6. Entregar

- Guarda el `.pptx` final donde el usuario pueda abrirlo: el scratchpad, o el repo si lo pide (`Presentaciones/<Tema>.pptx`).
- Envía el `.pptx` y, para que la vea de inmediato, una imagen de 2-4 láminas representativas.
- Resume en 2-3 líneas: número de láminas, estructura y qué revisar (por ejemplo, cifras que conviene confirmar).
