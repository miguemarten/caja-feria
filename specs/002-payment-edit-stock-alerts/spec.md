# Spec 002 — Cambio de medio de pago y alertas visuales de stock

- Estado: implementada
- Creada: 2026-12-16 · Actualizada: 2026-12-16
- Hito: 1
- Rama: `feat/002-payment-edit-stock-alerts`

<!-- Qué y por qué, nunca cómo: sin librerías, tablas ni frameworks (eso va en plan.md).
     Estados: borrador → clarificada → aprobada → en implementación → implementada | reemplazada por NNN -->

## 1. Contexto y problema
- Problema: Actualmente, cuando se registra una venta con el medio de pago equivocado, no existe opción para corregirlo y el operador debe anular el pedido completo y volver a ingresarlo desde cero, lo que retrasa la atención en fila y puede alterar la numeración correlativa. Además, en la pantalla de venta y en la lista de stock del día las unidades restantes se muestran con un texto neutro que no distingue visualmente cuándo quedan pocas unidades ni cuándo un producto o combo está agotado, provocando que el vendedor ofrezca ítems sin disponibilidad o pase por alto la reposición.
- Valor: Permite corregir el medio de pago de una venta en pocos toques (tanto recién confirmada como desde la lista de pedidos del día) recalculando automáticamente totales, cortesías, arqueo y reportes sin anular el pedido, y destaca de forma inmediata en tono ámbar los ítems con pocas unidades y en tono rojo los agotados en productos, combos y control de stock diario.

## 2. Usuarios y escenarios
- Como vendedor en terreno, quiero corregir el medio de pago de una venta ya registrada y distinguir visualmente los ítems con pocas unidades o agotados para atender sin retrasos ni ofrecer productos sin stock.
- Escenario principal (cambio de medio de pago):
  1. El operador confirma una venta o revisa la lista en `Pedidos` (en `Por entregar` o `Todas las ventas de hoy`) y nota que registró `Efectivo` en lugar de `Transferencia`.
  2. Toca la acción para cambiar el medio de pago en el resumen `Venta registrada` o en la tarjeta del pedido.
  3. Elige el medio correcto entre `Efectivo`, `Transferencia`, `Tarjeta MP` o `Cortesía`, revisa la vista previa del total resultante y confirma.
  4. El sistema actualiza la venta conservando su número, líneas, referencia y estado de entrega, y refleja de inmediato el cambio en ventas netas, caja esperada, reportes y exportación.
- Escenario principal (alertas visuales de stock):
  1. El operador configura en `Ajustes` el umbral general de stock bajo (por defecto `5` unidades) y pulsa `Guardar`.
  2. Al vender productos o combos con control de stock activo, las tarjetas cuya disponibilidad para agregar al pedido actual baja hasta el umbral muestran acento ámbar y chapa `"¡Quedan N!"` (o `"¡Queda 1!"`).
  3. Cuando un producto o combo ya no tiene stock disponible en el día, su tarjeta permanece en su misma posición de la grilla con acento rojo y chapa `"AGOTADO"`; si todavía existe stock en el día pero las unidades restantes disponibles para agregar son `<= 0` por unidades en el pedido actual, muestra `"0 más · en pedido"` manteniendo activo el botón `−` cuando ese ítem figure en el pedido.
  4. En `Caja`, la sección `Stock del día` resalta con indicador ámbar `"Stock bajo"` y con indicador rojo `"AGOTADO"` según corresponda.

## 3. Requisitos funcionales (EARS)
<!-- Un comportamiento por requisito, observable y verificable. Ver specs/README.md. -->
- **RF-002.1** — MIENTRAS exista un día de ventas abierto, el sistema DEBERÁ mostrar una acción para cambiar el medio de pago en cada venta no anulada (tanto en estado pendiente como entregado) dentro de la vista `Pedidos` (en los filtros `Por entregar` y `Todas las ventas de hoy`).
- **RF-002.2** — MIENTRAS esté abierto el panel de resumen `Venta registrada` inmediatamente después de confirmar una venta, el sistema DEBERÁ mostrar en ese panel una acción para cambiar el medio de pago de dicha venta sin cerrarla ni anularla.
- **RF-002.3** — MIENTRAS una venta se encuentre en estado anulada, el sistema DEBERÁ omitir cualquier acción para cambiar su medio de pago.
- **RF-002.4** — CUANDO el operador active la acción para cambiar el medio de pago de una venta desde `Pedidos` o desde `Venta registrada`, el sistema DEBERÁ abrir un panel deslizable integrado (sin cuadros de diálogo nativos del navegador) con los cuatro medios disponibles (`Efectivo`, `Transferencia`, `Tarjeta MP` y `Cortesía`), preseleccionando el medio vigente de la venta y mostrando una vista previa del total resultante (junto con un aviso de que el descuento pasará a `$0` y el valor de cortesía igualará al subtotal si tenía descuento mayor a `$0` y se selecciona `Cortesía`).
- **RF-002.5** — CUANDO el operador confirme cambiar una venta pagada (`Efectivo`, `Transferencia` o `Tarjeta MP`) hacia `Transferencia` o `Tarjeta MP`, el sistema DEBERÁ actualizar el medio de pago conservando el número de pedido, fecha y hora, líneas, subtotal, descuento, total, estado de entrega y referencia, dejando la venta sin monto recibido ni vuelto en efectivo.
- **RF-002.6** — CUANDO el operador confirme cambiar una venta desde `Transferencia` o `Tarjeta MP` hacia `Efectivo`, el sistema DEBERÁ actualizar el medio de pago a `Efectivo` conservando el número de pedido, fecha y hora, líneas, subtotal, descuento, total, estado de entrega y referencia, registrando monto recibido igual al total (pago exacto) y vuelto `$0`.
- **RF-002.7** — CUANDO el operador confirme guardar en el selector el mismo medio de pago que la venta ya tenía registrado, el sistema DEBERÁ mantener intactos todos los datos de la venta, incluidos el monto recibido y el vuelto originales cuando el medio ya era `Efectivo`.
- **RF-002.8** — CUANDO el operador confirme cambiar una venta hacia `Cortesía`, el sistema DEBERÁ fijar su total en `$0`, su descuento en `$0` y su valor de cortesía igual al subtotal de la venta, dejando sin monto recibido ni vuelto, conservando número de pedido, fecha y hora, líneas, estado de entrega y referencia, y manteniendo sin cambios las unidades descontadas del stock del día.
- **RF-002.9** — CUANDO el operador confirme cambiar una venta registrada como `Cortesía` hacia un medio pagado (`Efectivo`, `Transferencia` o `Tarjeta MP`), el sistema DEBERÁ fijar su valor de cortesía en `$0`, su descuento en `$0` y su total igual al subtotal (registrando monto recibido igual al total y vuelto `$0` si el nuevo medio es `Efectivo`), conservando número de pedido, fecha y hora, líneas, estado de entrega y referencia.
- **RF-002.10** — CUANDO se confirme un cambio de medio de pago, el sistema DEBERÁ reflejar de inmediato los nuevos montos en las ventas netas de la cabecera, en el efectivo esperado y desgloses de `Caja` y arqueo, en `Reportes` y en la exportación de planillas.
- **RF-002.11** — CUANDO se confirme o cancele el panel de cambio de medio de pago, el sistema DEBERÁ regresar al panel `Venta registrada` (con los datos vigentes de la venta) si se abrió desde allí, o cerrar el panel hacia `Pedidos` si se abrió desde una tarjeta (descartando cambios si se canceló).
- **RF-002.12** — DONDE no exista un umbral de stock bajo válido guardado previamente (incluyendo carga inicial o restauración de un respaldo sin dicho ajuste o con un valor negativo, no entero o no numérico), el sistema DEBERÁ aplicar un umbral de stock bajo de `5` unidades (y acotar a `999` si el respaldo trae un entero mayor que `999`).
- **RF-002.13** — CUANDO el operador guarde en `Ajustes` mediante el botón `Guardar` un umbral de stock bajo con un número entero entre `1` y `999`, el sistema DEBERÁ almacenar ese valor, actualizar los indicadores de stock y conservarlo al reabrir la aplicación y al exportar o restaurar respaldos.
- **RF-002.14** — CUANDO el operador guarde en `Ajustes` mediante el botón `Guardar` un umbral de stock bajo igual a `0`, el sistema DEBERÁ desactivar la alerta de pocas unidades manteniendo activa únicamente la alerta de agotado cuando las unidades disponibles sean menores o iguales a `0`.
- **RF-002.15** — SI el operador guarda vacío o con contenido sin dígitos válidos el campo de umbral de stock bajo al pulsar `Guardar` en `Ajustes`, ENTONCES el sistema DEBERÁ restablecer y almacenar el valor por defecto de `5` unidades.
- **RF-002.16** — SI el operador guarda en `Ajustes` mediante el botón `Guardar` un umbral de stock bajo entero mayor que `999`, ENTONCES el sistema DEBERÁ acotarlo y almacenar `999`.
- **RF-002.17** — CUANDO el operador confirme borrar todos los datos (`BORRAR`) en `Ajustes`, el sistema DEBERÁ restablecer también el umbral de stock bajo a `5` unidades.
- **RF-002.18** — MIENTRAS un producto visible tenga control de stock activo y sus unidades restantes del día sean menores o iguales a `0`, el sistema DEBERÁ conservar su tarjeta en su posición habitual dentro de la grilla de `Vender`, aplicarle estado visual de peligro en tono rojo y mostrar la chapa `"AGOTADO"`.
- **RF-002.19** — MIENTRAS un producto visible tenga control de stock activo, sus unidades restantes del día sean mayores que `0` y las unidades adicionales disponibles para agregar al pedido actual sean menores o iguales a `0` (por unidades de ese producto o de un combo en el pedido actual), el sistema DEBERÁ mostrar en su tarjeta de `Vender` la chapa `"0 más · en pedido"` manteniendo habilitado el botón de restar (`−`) únicamente cuando ese producto tenga cantidad mayor o igual a `1` en el pedido actual.
- **RF-002.20** — MIENTRAS un producto visible tenga control de stock activo, el umbral de stock bajo sea mayor o igual a `1` y las unidades disponibles para agregar al pedido actual estén entre `1` y dicho umbral (`1 <= disponibles <= umbral`), el sistema DEBERÁ conservar su tarjeta en su posición habitual dentro de la grilla de `Vender`, aplicarle estado visual de advertencia en tono ámbar y mostrar la chapa `"¡Queda 1!"` si queda `1` unidad o `"¡Quedan N!"` si quedan `N` unidades.
- **RF-002.21** — MIENTRAS un producto visible tenga control de stock activo y sus unidades disponibles para agregar al pedido actual superen el umbral de stock bajo vigente (`disponibles > umbral`), el sistema DEBERÁ mostrar `"Quedan N"` sin estado de advertencia ni de peligro.
- **RF-002.22** — MIENTRAS un producto visible no tenga control de stock activo en el día abierto, el sistema DEBERÁ mostrar su tarjeta en `Vender` sin chapa de unidades ni estados de pocas unidades o agotado.
- **RF-002.23** — MIENTRAS un combo visible incluya únicamente productos sin control de stock activo en el día abierto, el sistema DEBERÁ mostrar su tarjeta en `Vender` únicamente con el detalle de su composición habitual, sin chapa de unidades ni estados de pocas unidades o agotado.
- **RF-002.24** — MIENTRAS un combo visible incluya al menos un producto con control de stock activo y el stock restante del día no alcance para armar `1` combo completo, el sistema DEBERÁ conservar su tarjeta en su posición habitual dentro de `Vender` (manteniendo el detalle de su composición), aplicarle estado visual de peligro en tono rojo y mostrar la chapa `"AGOTADO"`.
- **RF-002.25** — MIENTRAS un combo visible incluya al menos un producto con control de stock activo, el stock restante del día alcance para armar `>= 1` combo completo pero los combos adicionales armables tras descontar los ítems del pedido actual sean menores o iguales a `0`, el sistema DEBERÁ mostrar en su tarjeta de `Vender` la chapa `"0 más · en pedido"` manteniendo habilitado el botón de restar (`−`) únicamente cuando ese combo tenga cantidad mayor o igual a `1` en el pedido actual.
- **RF-002.26** — MIENTRAS un combo visible incluya al menos un producto con control de stock activo, el umbral de stock bajo sea mayor o igual a `1` y la cantidad de combos completos adicionales armables tras descontar el pedido actual esté entre `1` y dicho umbral (`1 <= disponibles <= umbral`), el sistema DEBERÁ conservar su tarjeta en su posición habitual dentro de `Vender` (manteniendo el detalle de su composición), aplicarle estado visual de advertencia en tono ámbar y mostrar la chapa `"¡Queda 1!"` si queda `1` o `"¡Quedan N!"` si quedan `N`.
- **RF-002.27** — MIENTRAS un combo visible incluya al menos un producto con control de stock activo y la cantidad de combos completos adicionales armables tras descontar el pedido actual supere el umbral de stock bajo vigente (`disponibles > umbral`), el sistema DEBERÁ mostrar únicamente el detalle de su composición habitual sin chapa de unidades ni estado de advertencia o peligro.
- **RF-002.28** — MIENTRAS exista un día de ventas abierto, el sistema DEBERÁ destacar en la lista `Stock del día` de la vista `Caja` cada producto visible con control de stock cuyo remanente del día sea menor o igual a `0` con indicador rojo y chapa `"AGOTADO"`.
- **RF-002.29** — MIENTRAS exista un día de ventas abierto y el umbral de stock bajo vigente sea mayor o igual a `1`, el sistema DEBERÁ destacar en la lista `Stock del día` de la vista `Caja` cada producto visible con control de stock cuyo remanente del día esté entre `1` y el umbral (`1 <= remanente <= umbral`) con indicador ámbar y chapa `"Stock bajo"`.

## 4. Requisitos no funcionales
<!-- Rendimiento, accesibilidad, sin conexión, dispositivos, privacidad. [manual] si no se automatiza. -->
- **RNF-002.1** — El sistema DEBERÁ distinguir los estados de stock normal, pocas unidades y agotado combinando simultáneamente acento cromático (borde y fondo) y etiqueta textual explícita (`"¡Queda 1!"`, `"¡Quedan N!"`, `"Stock bajo"`, `"0 más · en pedido"`, `"AGOTADO"`), sin depender únicamente del color.
- **RNF-002.2** — El sistema DEBERÁ mantener un área táctil mínima de `44 × 44 px` en los botones de cambio de medio de pago y guardado de umbral, y tamaño tipográfico mínimo de `16 px` en el campo de umbral de stock bajo. `[manual]` *(Comprobación: inspeccionar en navegador emulando móvil `390 × 844 px` las tarjetas de `Pedidos`, el panel `Venta registrada`, el selector de medio de pago y `Ajustes`, verificando dimensiones `>= 44 px` y tipografía `>= 16 px`).*
- **RNF-002.3** — El sistema DEBERÁ renderizar las chapas de stock y controles de cambio de pago en `Vender`, `Pedidos` y `Caja` sin provocar desbordamiento horizontal en un ancho de pantalla móvil de `390 × 844 px`. `[manual]` *(Comprobación: verificar en navegador móvil `390 × 844 px` con ítems en estado normal, pocas unidades, en pedido y agotado que el ancho de desplazamiento no supere el ancho visible).*

## 5. Casos límite y errores
| Caso | Comportamiento esperado | Requisito |
| :-- | :-- | :-- |
| Venta en estado anulada en `Pedidos` | No muestra acción para cambiar medio de pago | RF-002.3 |
| Guardar el mismo medio cuando ya era `Efectivo` con vuelto | Mantiene intactos monto recibido y vuelto originales | RF-002.7 |
| Cambiar de `Efectivo` (con vuelto y descuento) a `Transferencia` o `Tarjeta MP` | Conserva descuento, total, referencia y metadatos; elimina monto recibido y vuelto | RF-002.5 |
| Cambiar de `Transferencia` o `Tarjeta MP` a `Efectivo` | Conserva referencia y metadatos; fija monto recibido igual al total y vuelto `$0` | RF-002.6 |
| Cambiar venta con descuento a `Cortesía` y luego de vuelta a medio pagado | Vista previa advierte que descuento pasa a `$0`; en `Cortesía` total `$0` y valor cortesía = subtotal; al volver a pagado total = subtotal | RF-002.4, RF-002.8, RF-002.9 |
| Cancelar o confirmar cambio de medio de pago desde `Venta registrada` o desde `Pedidos` | Vuelve a `Venta registrada` (actualizada o intacta) o cierra hacia `Pedidos` | RF-002.11 |
| Umbral guardado vacío, sin dígitos válidos o respaldo sin umbral / inválido | Aplica y almacena valor por defecto `5` | RF-002.12, RF-002.15 |
| Umbral guardado en `0` | Desactiva alerta ámbar de pocas unidades y mantiene `"AGOTADO"` al llegar a `<= 0` | RF-002.14 |
| Umbral ingresado mayor que `999` en `Ajustes` o en respaldo | Acota y almacena `999` | RF-002.12, RF-002.16 |
| Borrado total (`BORRAR`) en `Ajustes` | Restablece el umbral de stock bajo a `5` | RF-002.17 |
| Producto con stock restante `> 0` pero agotado por sí mismo o por un combo en el pedido actual | Muestra `"0 más · en pedido"` y mantiene `−` solo si ese producto tiene `>= 1` en el pedido | RF-002.19 |
| Producto sin control de stock activo o con stock sobre el umbral | Sin control: sin chapa ni alerta; sobre umbral: `"Quedan N"` neutro | RF-002.21, RF-002.22 |
| Combo sin control, sobre umbral, bloqueado por pedido actual o con stock del día insuficiente | Sin control o `> umbral`: solo composición; bloqueado por pedido: `"0 más · en pedido"`; insuficiente en el día: rojo `"AGOTADO"` | RF-002.23..RF-002.27 |
| Producto en `Stock del día` (`Caja`) en `<= 0` o en `1..umbral` | `<= 0`: indicador rojo `"AGOTADO"`; `1..umbral`: indicador ámbar `"Stock bajo"` | RF-002.28, RF-002.29 |
| Sin conexión a internet | Todo cambio de medio de pago, cálculo y alerta visual opera sin conexión | RF-002.10, RNF-002.1 |

## 6. Criterios de aceptación verificables
<!-- Contrato observable para /verificar: qué evidencia demuestra que cada bloque de requisitos está cumplido. -->
| ID | Escenario observable (Dado / Cuando / Entonces) | Evidencia esperada (test automatizado o comprobación `[manual]`) | Requisitos |
| :-- | :-- | :-- | :-- |
| CA-1 | Dado una venta recién confirmada o listada en `Pedidos` (pendiente o entregada, no anulada), cuando se abre el selector integrado de pago, entonces muestra los 4 medios con vista previa del total (y aviso de descuento en `Cortesía`) y retorna al confirmar o cancelar | Tests unitarios y de integración citando `RF-002.1`..`RF-002.4`, `RF-002.11` en verde | RF-002.1..RF-002.4, RF-002.11 |
| CA-2 | Dado una venta confirmada en cualquier medio, cuando se confirma cambio a `Efectivo`, `Transferencia`, `Tarjeta MP`, `Cortesía` o al mismo medio, entonces actualiza totales, cortesía, vuelto y metadatos reflejándolo en cabecera, caja, reportes y planillas | Tests unitarios y de integración citando `RF-002.5`..`RF-002.10` en verde | RF-002.5..RF-002.10 |
| CA-3 | Dado ausencia de ajuste previo, umbral `0`, `1..999`, vacío, `> 999`, respaldo antiguo/inválido o `BORRAR`, cuando se carga, guarda, restaura o borra, entonces aplica `5`, acota a `999` o desactiva alerta baja en `0` | Tests unitarios citando `RF-002.12`..`RF-002.17` en verde | RF-002.12..RF-002.17 |
| CA-4 | Dado productos con stock `<= 0`, `<= 0` adicional por pedido actual (propio o de combo), `1..umbral`, `> umbral` y sin control, cuando se renderiza `Vender`, entonces muestra chapas y estados rojo/ámbar/neutro conservando posición y botón `−` según corresponda | Tests unitarios y de integración citando `RF-002.18`..`RF-002.22`, `RNF-002.1` en verde | RF-002.18..RF-002.22, RNF-002.1 |
| CA-5 | Dado combos con y sin control de stock y lista `Stock del día` en `Caja`, cuando varía el stock disponible, entonces combos muestran solo composición (`> umbral` o sin control), `"0 más · en pedido"`, `"¡Quedan N!"` o `"AGOTADO"`, y `Caja` muestra `"AGOTADO"` / `"Stock bajo"` | Tests unitarios y de integración citando `RF-002.23`..`RF-002.29`, `RNF-002.1` en verde | RF-002.23..RF-002.29, RNF-002.1 |
| CA-6 | Dada emulación móvil `390 × 844 px`, cuando se recorren `Vender`, `Pedidos`, `Venta registrada`, `Caja` y `Ajustes`, entonces controles miden `>= 44 px`, entrada de umbral `>= 16 px` y no hay desbordamiento horizontal | Comprobación `[manual]` / Playwright WebKit citando `RNF-002.2` y `RNF-002.3` | RNF-002.2, RNF-002.3 |

## 7. Fuera de alcance
- Edición de productos, cantidades o descuentos en una venta ya confirmada.
- División de una misma venta en pagos mixtos simultáneos.
- Edición de ventas pertenecientes a días cerrados sin reabrir previamente el día desde `Caja`.
- Ingreso manual de monto recibido o cálculo de vuelto distinto al pago exacto al cambiar una venta pasada hacia `Efectivo`.
- Configuración de umbrales de stock bajo individuales distintos por cada producto.
- Reordenamiento automático de tarjetas en `Vender` para mover los ítems agotados al final de la grilla.

## 8. Condiciones de reespecificación
- Si durante `/planificar` o `/implementar` un requisito resulta ambiguo, contradice `docs/CONSTITUCION.md` o discrepa del código existente, se detiene la ejecución y se actualiza esta spec primero (registrando el cambio en el historial y volviendo a aprobación).

## 9. Clarificaciones
| # | Pregunta | Resolución | Fecha |
| :-- | :-- | :-- | :-- |
| 1 | Puntos de acceso para cambiar el medio de pago | Desde las tarjetas en `Pedidos` (pendientes y todas las de hoy, no anuladas) y también desde el panel `Venta registrada` recién confirmada | 2026-12-16 |
| 2 | Medios permitidos y regla de recálculo | Se permiten los 4 medios (`Efectivo`, `Transferencia`, `Tarjeta MP` y `Cortesía`); al pasar a `Efectivo` asume pago exacto (vuelto `$0`), y desde/hacia `Cortesía` ajusta total, descuento y valor de cortesía recalculando caja esperada y reportes | 2026-12-16 |
| 3 | Definición del umbral de pocas unidades | Umbral general único configurable en `Ajustes` con valor por defecto de `5` unidades (`0` desactiva alerta de pocas unidades, tope `999`) | 2026-12-16 |
| 4 | Presentación visual de stock bajo y agotado | Conservar posición en la grilla usando chapas de alto contraste y acento cromático (ámbar `"¡Quedan N!"` / `"Stock bajo"` y rojo `"AGOTADO"`), aplicando también a combos y a `Stock del día` en `Caja` | 2026-12-16 |
| 5 | Combo sobre el umbral (`revisor-sdd` #1) | Cuando un combo con control de stock supera el umbral (`> umbral`) o no tiene ingredientes controlados, muestra únicamente su composición habitual sin chapa de unidades | 2026-12-16 |
| 6 | Bloqueo cruzado producto ↔ combo en el pedido actual (`revisor-sdd` #2) | Cuando el stock del día es `> 0` pero el disponible adicional es `<= 0` por otro ítem del pedido actual, muestra `"0 más · en pedido"` (manteniendo `−` solo si ese ítem tiene `>= 1` en el pedido); `"AGOTADO"` queda reservado para cuando el stock del día es insuficiente | 2026-12-16 |
| 7 | Guardado y bordes del umbral (`revisor-sdd` #3) | Se guarda explícitamente con botón `Guardar` en `Ajustes`; solo admite dígitos enteros (`0..999`, vacío → `5`, `> 999` → `999`); al restaurar respaldos con valores ausentes/negativos/no válidos normaliza a `5` (y `> 999` a `999`) | 2026-12-16 |
| 8 | Metadatos y aviso en vista previa de `Cortesía` (`revisor-sdd` #4) | Se conservan siempre referencia/nota, número, fecha/hora y estado de entrega en las 4 transiciones; en la vista previa se advierte si elegir `Cortesía` anulará un descuento `> $0` | 2026-12-16 |

## 10. Historial de cambios
| Fecha | Cambio | Motivo |
| :-- | :-- | :-- |
| 2026-12-16 | Versión inicial (`borrador`) | Solicitud de ajuste de medio de pago post-venta y alertas visuales de stock bajo y agotado |
| 2026-12-16 | Clarificación (`clarificada`) | Incorporados hallazgos de `revisor-sdd` (#1..#5) y 4 resoluciones confirmadas por el usuario |
| 2026-12-16 | Aprobación (`aprobada`) | Spec 002 aprobada por el usuario para pasar a planificación |
| 2026-12-16 | Verificación final (`implementada`) | Suite (78/78), sintaxis PWA, trazabilidad (30/30), WebKit 390×844 y auditoría revisor-sdd (convergencia + seguridad) aprobadas |
