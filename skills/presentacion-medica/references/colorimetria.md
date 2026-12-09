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

| Tema | Dominante | Secundario | Acento | Armonía | Ideal para |
|---|---|---|---|---|---|
| `menta-coral` | `#0E7C7B` | `#FF6B4A` | `#FFC93C` | Complementaria | Salud pública, ejercicio, prevención |
| `oceano-mandarina` | `#1458A8` | `#F28C28` | `#3FC1C9` | Complementaria | Historia de la medicina, guías, actualizaciones |
| `cardio-rojo` | `#C1121F` | `#0B8A8F` | `#FFB703` | Complementaria dividida | Cardiología, HTA, hemostasia |
| `neuro-uva` | `#5B2A86` | `#F2A541` | `#7BC950` | Complementaria dividida | Neurología, salud mental |
| `endocrino-sol` | `#E09F3E` | `#2E2A6B` | `#2EC4B6` | Complementaria | Diabetes, tiroides, metabolismo |
| `pulmon-cielo` | `#1D70A2` | `#FF7F51` | `#FFD166` | Complementaria | Neumología, infectología |
| `nefro-lima` | `#00798C` | `#D1495B` | `#EDAE49` | Complementaria | Nefrología, urología |

Para una paleta propia, agrega `"colors": { "p": "...", "p2": "...", "s": "...", "a": "...", "ink": "...", "bg": "...", "em": "..." }` en el spec. Cualquier clave que no indiques se toma del tema base.

## 7. Errores que restan impacto
- Más de 4 colores con peso propio: la pieza se ve infantil y se pierde la jerarquía.
- Un color distinto para cada tarjeta sin que signifique nada. El color debe codificar algo (categoría, gravedad, antes/ahora).
- Fondo blanco plano sin textura. Los ejemplos que funcionan usan tinte, trama o manchas de color.
- Degradados arcoíris y sombras grises difusas. Mejor sombras sólidas desplazadas en un tono del color.
