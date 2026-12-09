---
name: presentacion-medica
description: Crea material visual médico con diseño profesional, en dos modos. (1) INFOGRAFÍAS verticales de divulgación científica (póster PNG/PDF de alta resolución, estilo concurso de divulgación, con cifras gigantes, líneas de tiempo, donas, antes/ahora, fondos con trama y tipografía de póster) y (2) PRESENTACIONES PowerPoint (.pptx, láminas 16:9) para exponer en clase, seminarios o casos clínicos. Usar SIEMPRE que el usuario pida una infografía, póster, afiche, lámina de divulgación, presentación, láminas, diapositivas, slides, PPT/PPTX, "un seminario de X", "exponer X" o "presentar el caso de X" sobre cualquier tema médico, aunque no nombre el formato. También para convertir apuntes .md del repo o contenido que el usuario pegue en material visual. Usa los motores propios scripts/infografia.js y scripts/medslides.js en lugar de diseñar desde cero.
---

# Presentación médica — infografías y láminas

Dos modos, con un mismo estándar de diseño y de rigor médico:

| Modo | Salida | Cuándo |
|---|---|---|
| **Infografía** | Póster vertical PNG (2160 px de ancho) + PDF + HTML editable | Divulgación, concursos, redes, afiches, "una lámina que resuma X" |
| **Presentación** | `.pptx` 16:9 editable | Exponer en clase o seminario, presentar casos clínicos |

Si el pedido es ambiguo ("hazme una lámina de X"), pregunta qué modo quiere. Responde siempre en español.

**Antes de diseñar, lee las guías de diseño:** `references/diseno-grafico.md` (jerarquía, recorrido de lectura, retícula, tipografía, imágenes) y `references/colorimetria.md` (armonías, regla 60-30-10, contraste, semántica del color médico). El usuario quiere piezas **impactantes**, no sencillas: fondos con detalle, tipografía con carácter, imágenes de calidad y color con intención.

---

# MODO INFOGRAFÍA

## I-1. Contenido
Igual que en la presentación (ver sección 1): el contenido lo da el usuario o se investiga en guías vigentes. Las cifras siempre van exactas, con unidades y fuente.

## I-2. Planificar
1. Escribe el **mensaje de nivel 1**: título + UNA cifra o imagen que resuma el tema en 3 segundos.
2. Divide en **4-7 secciones**, cada una con un título en forma de pregunta ("¿Qué tan frecuente es?", "¿Qué cambió?").
3. Asigna a cada sección el bloque visual que mejor cuente su dato (`references/infografia.md` → tabla de bloques y recetas). Alterna bloques densos y ligeros.
4. Elige el `theme` según la especialidad (`references/colorimetria.md` §6: cada especialidad tiene su color identitario) y el `style`: `pop` (divulgación, redes) o `editorial` (sobrio, tipo revista científica).
5. Decide qué secciones llevan banda (`tint` o `dark`, alternando con secciones sin banda) y si hay un bloque `hero`. Los datos por color nunca van sobre banda oscura. En infectología, verifica que el título nombre la patología para que el motor elija el patógeno de la cabecera y del fondo, o indícalo con `headerMark` y `motifs`.
6. Decide qué **imágenes** aportan de verdad (retratos, imagen clínica, ilustración del mecanismo) y su forma de recorte.

## I-3. Construir y renderizar
```bash
<skill>/scripts/setup.sh                       # una vez: dependencias y fuentes de póster
node <skill>/scripts/infografia.js spec.json /ruta/salida/nombre
```
Escribe el `spec.json` en el scratchpad, partiendo del ejemplo completo `scripts/ejemplo-infografia.json` (litiasis renal, usa casi todos los bloques). El motor imprime un **CONTROL DE CALIDAD** (desbordes, texto chico, contraste WCAG y ritmo visual: secciones sin ancla o 3 bloques planos seguidos) y avisa si baja una banda oscura: corrige todo aviso. Después revisa el PNG por partes: recórtalo en tramos de unos 1000 px de alto con PIL y mira cada tramo. Busca tarjetas con huecos vacíos, desequilibrios y lo que el control no ve. Corrige el spec y vuelve a renderizar. **Dibuja primero las ilustraciones vectoriales del tema** (ciclo, mecanismo, algoritmo) y deja huecos de foto solo para lo que exige una imagen real.

## I-4. Imágenes: el flujo con el usuario
El motor **no genera ilustraciones**. Usa íconos, gráficos e imágenes reales que aporte el usuario.
1. En la primera versión, cada imagen deseada va como hueco (`"need"` sin `src`). El motor imprime la lista **IMÁGENES PENDIENTES**.
2. Entrega la infografía con los huecos visibles y **pásale al usuario esa lista** en una tabla: número, qué imagen buscar (concreta: "corte axial de TC con cálculo ureteral hiperdenso"), forma, tamaño mínimo, si conviene fondo transparente (PNG) y dónde conseguirla (Canva, Freepik, BioRender, Wikimedia Commons, Radiopaedia, NotebookLM).
3. Cuando el usuario sube las imágenes, cópialas junto al spec, pon `"src"` en cada hueco y vuelve a renderizar.
4. Si el usuario prefiere no poner imágenes, cambia los huecos por íconos grandes (`icon`) o quita el bloque. Nunca entregues la versión final con huecos sin avisar.

## I-5. Entregar
Envía el PNG (y el PDF si lo pide para imprimir), la lista de imágenes pendientes si queda alguna y 2-3 líneas sobre qué cifras conviene verificar. El HTML queda como fuente editable.

---

# MODO PRESENTACIÓN (.pptx)

Genera presentaciones `.pptx` para que David **exponga** un tema o un **caso clínico** frente a un público (clase, seminario, docentes). Las láminas son apoyo visual: poco texto, letra grande y un elemento visual por lámina. La explicación completa va en las **notas del orador**, que es donde David lee el "por qué" mientras expone.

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
