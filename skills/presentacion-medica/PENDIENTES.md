# Pendientes del modo infografía

Estado al 9 dic 2026. El motor (`scripts/infografia.js`) ya incluye:
- Tokens de diseño.
- Estilos `pop` y `editorial`.
- Paletas por especialidad y paletas categóricas validadas.
- Texto automático sobre color.
- Control de calidad (desbordes, tamaño mínimo, contraste WCAG).
- Bandas con degradado y bloque `hero`.
- Fondo de motivos por tema y por patología.
- Marca de agua en la cabecera (ECG solo en cardio).
- Alertas en 5 variantes (`barra` por defecto).
- Bloques `rueda` y `embudo` (copian los dibujos aprobados de la infografía de triquinosis) e imagen `full` (sin recorte).
- Control de ritmo visual en el control de calidad (sección sin ancla, 3 bloques planos seguidos).
- Siluetas nuevas de *Trichinella*: larva enrollada en espiral y adulto.

## Decisiones abiertas (preguntar a David)
1. **Siluetas débiles:** teniasis (el escólex parece un robot) y fasciola (parece una hoja). ¿Se redibujan, o David aporta SVG de BioRender o Wikimedia?
2. **Estilo de motivos de fondo:** solo línea fina (recomendado), solo relleno, o mezcla (estado actual: los íconos de librería, como mosquito y virus, salen rellenos).
3. **Cifras de las donas:** en tinta oscura (estado actual) o del color de cada componente.
4. **Barras de una misma medida** (por ejemplo, sensibilidad por método): un solo color (recomendado por teoría de visualización) o un color por barra (estado actual en el ejemplo).

## Fases aprobadas, aún sin implementar
- **Fase 2:** estilos `ilustrado` y `minimal clínico`; variantes (`variant`) para el resto de los bloques.
- **Fase 4:**
  - Brief visual y boceto previo para aprobar la composición.
  - Galería de referencia (PNG con cada bloque, estilo y tema).
  - Formatos A3/A2 con márgenes de corte, 16:9, cuadrado y carrusel 1080×1350. El carrusel debe recomponerse por lámina; cortar el póster no sirve.

## Descartado
- Gráfico de ventana diagnóstica por semanas (Gantt): a David no le gustó; se reemplazó por el embudo.
- Rueda con tarjetas blancas: la aprobada es la de círculos de color con el texto afuera.
- Estilo `oscuro` (fondo negro): a David no le gustó.
- Trazos de cabecera distintos del ECG (EEG, capnografía, uroflujometría, peristalsis, curva febril, glucemia): se confunden con un ECG o no se entienden.
