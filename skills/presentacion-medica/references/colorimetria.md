# Colorimetría para láminas e infografías médicas impactantes

El color decide si una infografía "salta" o se ve plana. La teoría de abajo explica por qué funcionan las paletas de `infografia.js` y cómo elegir o crear una nueva.

## 1. Armonías: de dónde sale una paleta que funciona

| Armonía | Cómo se arma en el círculo cromático | Efecto | Uso en medicina |
|---|---|---|---|
| **Complementaria** | Dos tonos opuestos (azul ↔ naranja, verde azulado ↔ coral) | Máximo contraste y energía. Es la base de casi todos los pósters de divulgación | Destacar un dato contra el resto. Es la opción por defecto |
| **Complementaria dividida** | Un tono + los dos vecinos de su opuesto (morado + amarillo-naranja + lima) | Contraste alto pero más armonioso | Temas con 3 categorías (3 subtipos) |
| **Triádica** | Tres tonos a 120° | Vibrante, juvenil | Divulgación para público general |
| **Análoga** | 3 tonos vecinos (rojo, rojo-naranja, naranja) | Calma y unidad, poco contraste | Temas delicados (oncología, cuidados paliativos). Exige un acento complementario |
| **Monocromática** | Un tono en varias claridades | Elegante y sobria, pero puede quedar plana | Tablas y gráficos densos, siempre con un acento |

**Regla práctica:** la infografía impactante casi siempre es **complementaria**, con un color frío que domina y estructura, y un color cálido que llama la atención.

## 2. Regla 60-30-10: proporción, no solo tonos

- **60 % dominante** (`p`): cabecera, títulos, estructura, línea de tiempo. Le da identidad a la pieza.
- **30 % secundario** (`s`): títulos de sección, el globo de introducción, contrastes.
- **10 % acento** (`a`): lo que debe mirarse primero, como resaltados, la columna "ahora" o los anillos.
- **Énfasis** (`em`, casi siempre rojo): solo para palabras clave en **negrita** dentro del texto y para alertas.

Si todos los colores pesan lo mismo, nada destaca. Cuando una infografía se ve "desordenada", casi siempre es porque se rompió esta proporción.

## 3. Valor y saturación: la base del impacto

- **Fondo desaturado y claro** (tinte del dominante al 5-8 %) con **elementos saturados** encima. El contraste de saturación hace que los datos destaquen sin gritar.
- **Contraste de valor** (claro/oscuro) antes que contraste de tono. Si conviertes la infografía a blanco y negro, la jerarquía debe seguir leyéndose.
- Usa un **tono oscuro del dominante** (`p2`) en lugar de negro puro para títulos y el pie. El negro puro se ve "sucio" junto a colores vivos.
- Los degradados funcionan entre **tonos vecinos** (verde azulado → verde azulado oscuro). Entre complementarios producen un gris sucio en el medio.

## 4. Contraste legible (WCAG)

- Texto normal: contraste mínimo **4.5:1**; texto grande (≥24 px en negrita): **3:1**.
- Blanco sobre amarillo, lima o celeste **no pasa**. Sobre esos colores usa el tono oscuro (`p2` o `ink`).
- El amarillo y el lima sirven para fondos y resaltados, nunca para texto sobre blanco.
- Verificación rápida: `python3 -c "..."` con la fórmula de luminancia relativa, o confirmar en la imagen renderizada que se lee a 50 % de zoom.

## 5. Semántica del color en medicina

| Color | Se lee como | Úsalo para |
|---|---|---|
| Rojo | Alarma, sangre, urgencia | Alertas, valores anormales, "¡ojo!" |
| Verde | Normal, seguro, sí | Valores normales, rama "sí", prevención |
| Ámbar / amarillo | Precaución, grasa, orina | "Intermedio", lipiduria, advertencias leves |
| Azul | Confianza, ciencia, frío | Estructura general, cardio y neumo |
| Verde azulado | Salud, renal, limpieza | Nefrología, salud pública |
| Morado | Neuro, mente, innovación | Neurología, salud mental |
| Rosa / coral | Calidez, mujer, humano | Ginecología, pediatría, acento cálido |

No uses rojo como color dominante en temas que no son urgencias: todo parecería una alarma. La excepción es cardiología, donde el rojo es identidad; en ese caso las alertas van en ámbar, para no competir con el rojo del tema.

## 6. Paletas incluidas (`theme` en el spec)

Cada especialidad lleva su **color identitario**, siguiendo la convención de los atlas de anatomía (arteria roja, vena azul, nervio amarillo) o el elemento más reconocible del sistema. Ese color tiene que aparecer en la pieza.

| Tema | Dominante (60 %) | Secundario (30 %) | Acento (10 %) | Alerta (`em`) | Lógica |
|---|---|---|---|---|---|
| `cardio-rojo` | `#B5172A` rojo arterial | `#1F5F8B` azul venoso | `#F4B942` | `#C2410C` naranja oscuro | Arteria/vena; la alerta no compite con el rojo |
| `neuro-oro` | `#2E2A6B` índigo | `#F2B705` amarillo nervio | `#4CC9F0` | `#D62839` | Nervio amarillo |
| `nefro-ambar` | `#00798C` verde azulado | `#E89B2E` ámbar orina | `#E76F51` | `#D62839` | Orina |
| `pulmon-cielo` | `#1D70A2` azul aire | `#F28482` rosa pulmón | `#FFD166` | `#D62839` | Aire y parénquima |
| `gastro-bilis` | `#2D6A4F` verde bilis | `#C8875A` café | `#E9C46A` | `#D62839` | Bilis |
| `infecto-gram` | `#5A2A82` violeta Gram + | `#E5508A` fucsia Gram − | `#7BC950` | `#D62839` | Tinción de Gram |
| `endocrino-sol` | `#E09F3E` | `#2E2A6B` | `#2EC4B6` | `#D62839` | Metabolismo |
| `menta-coral`, `oceano-mandarina` | | | | | Salud pública, historia, guías |

Alias antiguos: `nefro-lima` → `nefro-ambar`, `neuro-uva` → `neuro-oro`.

**Paletas categóricas para datos** (donas y otros gráficos de partes de un todo). Cada componente lleva un color distinto para identificarlo de lejos. El primero es siempre el color del tema. Las 6 pasaron el validador de la skill `dataviz` (separación ΔE ≥ 8 entre vecinos con protanopía y deuteranopía, y ≥ 15 con visión normal):

| Tema | Orden fijo |
|---|---|
| cardio | `#C8102E #257de0 #f2a600 #00b894 #6a4ce2` |
| neuro | `#4B3FA8 #f2a600 #00b894 #ec4647 #257de0` |
| nefro | `#0089A0 #f47230 #6a4ce2 #f2a600 #ee7fac` |
| neumo | `#1F78B4 #f47230 #00b894 #6a4ce2 #f2a600` |
| gastro | `#2E8B57 #6a4ce2 #f2a600 #257de0 #f47230` |
| infecto | `#7B3FA8 #ee7fac #f2a600 #00b894 #257de0` |

Algunos tonos claros quedan bajo 3:1 sobre blanco; por eso la cifra va en tinta oscura y cada componente lleva etiqueta visible. Si cambias una paleta, vuelve a validarla con `validate_palette.js` de `dataviz`: no la juzgues a ojo.

**Reglas que aplica el motor:**
- Los colores claros (amarillo, ámbar, lima) son de relleno, nunca de texto.
- El texto sobre un color se elige solo, blanco u oscuro, según contraste.
- El resaltador usa el color más claro entre `s` y `a`, centrado detrás de las letras.
- Los datos codificados por color no van sobre banda oscura.

Para una paleta propia, agrega `"colors": { "p": "...", "p2": "...", "s": "...", "a": "...", "ink": "...", "bg": "...", "em": "..." }` en el spec. Cualquier clave que no indiques se toma del tema base.

## 7. Errores que restan impacto
- Más de 4 colores con peso propio: la pieza se ve infantil y se pierde la jerarquía.
- Un color distinto para cada tarjeta sin que signifique nada. El color debe codificar algo (categoría, gravedad, antes/ahora).
- Fondo blanco plano sin textura. Los ejemplos que funcionan usan tinte, trama, manchas de color o motivos del tema.
- Datos de distintas categorías pintados todos del mismo color (por ejemplo, donas blancas sobre una banda oscura): se pierde la identidad de cada componente.
- Degradados arcoíris y sombras grises difusas. Mejor sombras sólidas desplazadas en un tono del color.
