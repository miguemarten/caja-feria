# Spec 001 — Rediseño visual POS, ergonomía táctil y blindaje operativo

- Estado: implementada
- Creada: 2026-12-14 · Actualizada: 2026-12-15
- Hito: 1
- Rama: `feat/001-pos-visual-redesign`

<!-- Qué y por qué, nunca cómo: sin librerías, tablas ni frameworks (eso va en plan.md).
     Estados: borrador → clarificada → aprobada → en implementación → implementada | reemplazada por NNN -->

## 1. Contexto y problema
- Problema: La versión inicial usa emojis como iconografía principal, tarjetas sin retroalimentación visual ni resta directa (`−`), dos pasos obligatorios para revisar y cobrar un pedido, cuadros de diálogo nativos del navegador que dificultan el teclado numérico en móvil, falta de indicador de respaldo reciente y cuatro brechas operativas (importación incompleta de respaldos, productos ocultos en stock del día, desfase de "Exacto" al aplicar descuento e identidad fija navideña).
- Valor: Permite cobrar con precisión y menos toques a una mano desde el teléfono en terreno, adaptar el nombre y color del evento para ferias futuras, evitar errores de stock o de restauración y mantener visibilidad clara del último respaldo realizado.

## 2. Usuarios y escenarios
- Como vendedor en terreno, quiero una interfaz táctil limpia, adaptable por evento y libre de cuadros de diálogo nativos para cobrar pedidos, controlar stock y cuadrar caja sin errores ni conexión.
- Escenario principal:
  1. El operador abre la aplicación y ve el título del evento y el tema de color configurados (por defecto `"Feria Navideña"` y tema `carmín`).
  2. Toca productos y combos en `Vender`; las tarjetas seleccionadas muestran borde y acento activos, cantidad y botón `−` para corregir al instante sin salir de la pantalla.
  3. Toca la barra flotante inferior para abrir un único panel deslizable donde ajusta cantidades, elige medio de pago, aplica descuento opcional (recalculando `Exacto` si está activo) y confirma la venta.
  4. Consulta en `Pedidos` el tiempo transcurrido de cada comanda pendiente y gestiona caja, stock visible, respaldos y borrados desde paneles deslizables integrados.

## 3. Requisitos funcionales (EARS)
<!-- Un comportamiento por requisito, observable y verificable. Ver specs/README.md. -->
- **RF-001.1** — DONDE no exista una configuración previa de evento guardada, el sistema DEBERÁ mostrar `"Feria Navideña"` como título en la cabecera superior.
- **RF-001.2** — DONDE no exista una configuración previa de tema guardada, el sistema DEBERÁ aplicar el tema `"carmín"` como color de acento activo.
- **RF-001.3** — CUANDO el operador guarde en Ajustes un nombre de evento con entre 1 y 40 caracteres visibles tras eliminar espacios extremos, el sistema DEBERÁ mostrar ese texto en la cabecera superior y conservarlo al reabrir la aplicación.
- **RF-001.4** — SI el operador guarda en Ajustes un nombre de evento vacío o compuesto únicamente por espacios, ENTONCES el sistema DEBERÁ mostrar `"Caja Feria"` como título en la cabecera superior.
- **RF-001.5** — SI el operador ingresa en Ajustes un nombre de evento que supere los 40 caracteres tras eliminar espacios extremos, ENTONCES el sistema DEBERÁ recortar y almacenar únicamente los primeros 40 caracteres.
- **RF-001.6** — CUANDO el operador seleccione en Ajustes uno de los cuatro temas de color disponibles (`carmín`, `esmeralda`, `azul` o `grafito`), el sistema DEBERÁ aplicar y guardar inmediatamente ese color de acento en cabecera, pestaña activa y acciones primarias, conservándolo al reabrir la aplicación.
- **RF-001.7** — El sistema DEBERÁ representar toda su iconografía funcional (barra de navegación inferior, selector de medios de pago, estado vacío de `Vender` y botones o indicadores de `Pedidos`, `Caja` y `Ajustes`) mediante iconos gráficos vectoriales de trazo continuo, sin mostrar emojis en esos controles.
- **RF-001.8** — MIENTRAS un producto o combo tenga una cantidad mayor o igual a `1` en el pedido actual, el sistema DEBERÁ aplicar el estado visual seleccionado a su tarjeta en `Vender`, mostrando la cantidad actual y un botón independiente para restar una unidad (`−`).
- **RF-001.9** — CUANDO el operador pulse el botón de restar (`−`) en una tarjeta de `Vender`, el sistema DEBERÁ disminuir en `1` la cantidad de ese ítem en el pedido actual sin abrir el panel de cobro.
- **RF-001.10** — CUANDO al restar desde la tarjeta de `Vender` la cantidad de un ítem llegue a `0`, el sistema DEBERÁ eliminar ese ítem del pedido actual y retirar el estado seleccionado y el botón `−` de la tarjeta.
- **RF-001.11** — CUANDO el operador pulse la barra flotante del pedido en `Vender`, el sistema DEBERÁ abrir un único panel deslizable que muestre tanto las líneas editables del pedido (`−`, `+` y `Vaciar`) como los controles de cobro (medio de pago, descuento, referencia y confirmación).
- **RF-001.12** — MIENTRAS el medio de pago seleccionado en el panel de cobro sea `Efectivo`, el sistema DEBERÁ mostrar como botones sugeridos la opción `Exacto` seguida únicamente de las denominaciones (`$1.000`, `$2.000`, `$5.000`, `$10.000`, `$20.000`) mayores o iguales al total a pagar (mostrando solo `Exacto` si el total es `$0`).
- **RF-001.13** — MIENTRAS la opción `Exacto` esté activa en un cobro en efectivo, CUANDO el operador modifique el descuento o las cantidades del pedido, el sistema DEBERÁ recalcular automáticamente el monto recibido igualándolo al nuevo total a pagar con vuelto `$0`.
- **RF-001.14** — MIENTRAS un pedido figure pendiente de entrega en la vista `Pedidos`, el sistema DEBERÁ mostrar en su tarjeta `"< 1 min"` si han transcurrido menos de 60 segundos desde su registro o `"Hace N min"` cuando hayan transcurrido `N` minutos completos.
- **RF-001.15** — MIENTRAS exista un día de ventas abierto, el sistema DEBERÁ mostrar en la lista `Stock del día` de la vista `Caja` únicamente los productos configurados como visibles para la venta, omitiendo los productos ocultos.
- **RF-001.16** — CUANDO el operador solicite editar el fondo inicial de caja o definir el stock inicial de un producto en `Caja`, el sistema DEBERÁ abrir un panel deslizable integrado con entrada numérica, donde guardar vacío en stock inicial desactiva el control de stock de ese producto.
- **RF-001.17** — CUANDO el operador solicite anular un pedido, eliminar un gasto, eliminar u ocultar un producto o combo, o cerrar el día sin monto contado, el sistema DEBERÁ solicitar confirmación (incluyendo campo de motivo opcional al anular) mediante un panel deslizable integrado, sin invocar cuadros de diálogo nativos del navegador.
- **RF-001.18** — CUANDO el operador solicite borrar todos los datos en `Ajustes`, el sistema DEBERÁ abrir un panel deslizable integrado cuya acción de borrado definitivo permanezca deshabilitada mientras el texto ingresado sea distinto de `BORRAR`, y al confirmar restablecerá también el nombre de evento (`"Feria Navideña"`), el tema (`"carmín"`) y el indicador de último respaldo.
- **RF-001.19** — El sistema DEBERÁ mostrar en la vista `Caja` (tanto con día abierto como cerrado) y en `Ajustes` la fecha y hora del último respaldo exportado en formato `DD-MM-AAAA HH:MM`, o el texto `"Sin respaldos guardados"` si nunca se ha exportado uno.
- **RF-001.20** — CUANDO el operador seleccione un archivo de respaldo válido para restaurar, el sistema DEBERÁ abrir un panel deslizable integrado mostrando el número de ventas y de días contenidos en el archivo para confirmar o cancelar el reemplazo de los datos locales.
- **RF-001.21** — CUANDO el operador confirme restaurar un archivo de respaldo válido al que falten colecciones opcionales (`combos`, `days`, `expenses`) o la configuración de evento/tema, el sistema DEBERÁ completar dichas claves faltantes con valores iniciales válidos al reemplazar los datos del dispositivo sin perder las ventas, días ni catálogo contenidos en el respaldo.
- **RF-001.22** — SI el archivo seleccionado para restaurar es ilegible o no cumple la validación de estructura (`products` y `sales` como listas válidas, y `days` como mapa válido si está presente), ENTONCES el sistema DEBERÁ conservar intacto el estado actual y mostrar un mensaje visible de archivo inválido.
- **RF-001.23** — CUANDO el operador seleccione cobro en `Efectivo` con el campo de monto recibido vacío o vacíe dicho campo, el sistema DEBERÁ activar la opción `Exacto`, y DEBERÁ desactivarla si el operador pulsa una denominación sugerida o ingresa un monto numérico manual.
- **RF-001.24** — MIENTRAS un producto o combo tenga cantidad mayor o igual a `1` en el pedido actual y su stock restante disponible llegue a `0`, el sistema DEBERÁ mantener habilitado el botón `−` en su tarjeta de `Vender` para restar unidades mientras tocar el cuerpo de la tarjeta para sumar muestra aviso de falta de stock.
- **RF-001.25** — CUANDO el operador pulse `Vaciar` (sin confirmación adicional) o reduzca a `0` la última línea dentro del panel deslizable unificado de pedido y cobro, el sistema DEBERÁ vaciar el pedido y cerrar automáticamente el panel volviendo a `Vender`.
- **RF-001.26** — CUANDO el operador solicite agregar unidades al stock de un producto en `Caja`, el sistema DEBERÁ abrir un panel deslizable integrado con entrada numérica que únicamente permita guardar cantidades enteras mayores o iguales a `1`, bloqueando o advirtiendo ante valores vacíos o iguales a `0`.
- **RF-001.27** — CUANDO una confirmación se dispare desde otro panel deslizable ya abierto (cierre del día sin monto contado o eliminación/ocultamiento de un producto o combo), el sistema DEBERÁ mostrar la confirmación dentro del mismo panel y regresar al formulario anterior si el operador pulsa cancelar.

## 4. Requisitos no funcionales
<!-- Rendimiento, accesibilidad, sin conexión, dispositivos, privacidad. [manual] si no se automatiza. -->
- **RNF-001.1** — El sistema DEBERÁ aplicar espaciado numérico tabular a todos los montos monetarios, contadores de unidades, números de pedido y tablas de reportes.
- **RNF-001.2** — El sistema DEBERÁ mantener un tamaño tipográfico mínimo de `16 px` en todos los campos de entrada y selección para impedir el acercamiento automático de pantalla al enfocarlos en teléfonos móviles.
- **RNF-001.3** — El sistema DEBERÁ garantizar un área interactiva mínima de `44 × 44 px` en los botones de navegación, acciones de tarjetas, botones de acción en `Caja`/`Ajustes` y controles de paneles deslizables. `[manual]` *(Comprobación: inspeccionar en navegador emulando móvil `390 × 844 px` las 5 pestañas y paneles verificando dimensiones calculadas `>= 44 px`).*
- **RNF-001.4** — El sistema DEBERÁ renderizar toda su interfaz, iconografía y temas de color con cero peticiones de red hacia servidores externos.
- **RNF-001.5** — El sistema DEBERÁ reservar el margen inferior adicional para la barra flotante de cobro únicamente mientras dicha barra esté visible en pantalla. `[manual]` *(Comprobación: inspeccionar `Pedidos`, `Caja`, `Reportes`, `Ajustes` y `Vender` con carrito vacío en `390 × 844 px` verificando ausencia de espacio vacío extra sobre la barra de pestañas).*

## 5. Casos límite y errores
| Caso | Comportamiento esperado | Requisito |
| :-- | :-- | :-- |
| Nombre de evento vacío o solo espacios | Muestra `"Caja Feria"` en la cabecera superior | RF-001.4 |
| Nombre de evento con más de 40 caracteres tras `trim` | Recorta a los primeros 40 caracteres al guardar | RF-001.5 |
| Restar (`−`) ítem con cantidad 1 en tarjeta | Remueve el ítem del pedido y restaura tarjeta normal | RF-001.10 |
| Stock restante llega a `0` por unidades en pedido | Tocar cuerpo de tarjeta avisa sin stock; botón `−` sigue activo | RF-001.24 |
| Descuento mayor o igual al total con `Exacto` | Recalcula monto recibido a `$0` y vuelto `$0`; solo botón `Exacto` | RF-001.12, RF-001.13 |
| Vaciar o llevar última línea a `0` en panel unificado | Limpia el pedido directamente y cierra el panel volviendo a `Vender` | RF-001.25 |
| Pedido con menos de 60 s desde su creación | Muestra `"< 1 min"` en lugar de `"Hace 0 min"` | RF-001.14 |
| Stock inicial vacío vs agregar stock con `0`/vacío | Stock inicial vacío desactiva control; agregar stock exige `>= 1` | RF-001.16, RF-001.26 |
| Cancelar confirmación dentro de un panel abierto | Regresa al formulario anterior sin perder lo ingresado | RF-001.27 |
| Todos los productos ocultos con día abierto | Lista `Stock del día` no muestra ocultos | RF-001.15 |
| Texto distinto de `BORRAR` al limpiar datos | Botón de borrado definitivo permanece deshabilitado | RF-001.18 |
| Sin respaldos exportados previamente | Muestra `"Sin respaldos guardados"` en `Caja` y `Ajustes` | RF-001.19 |
| Respaldo `v1` sin `expenses`, `combos` ni tema | Completa colecciones vacías y tema `"carmín"` sin error | RF-001.21 |
| Archivo corrupto o sin tipos válidos (`products`/`sales`) | Rechaza importación con aviso y conserva estado actual | RF-001.22 |
| Sin conexión a internet | Toda la UI, iconos vectoriales y temas funcionan offline | RNF-001.4 |

## 6. Criterios de aceptación verificables
<!-- Contrato observable para /verificar: qué evidencia demuestra que cada bloque de requisitos está cumplido. -->
| ID | Escenario observable (Dado / Cuando / Entonces) | Evidencia esperada (test automatizado o comprobación `[manual]`) | Requisitos |
| :-- | :-- | :-- | :-- |
| CA-1 | Dado estado inicial o evento editado en Ajustes, cuando se guarda vacío, >40 chars o un tema nuevo, entonces cabecera y tema se actualizan al instante y persisten | Tests unitarios citando `RF-001.1`..`RF-001.6` en verde | RF-001.1..RF-001.6 |
| CA-2 | Dado pedido con ítems (incluso agotando stock restante), cuando se pulsa `−` en tarjeta o `Vaciar` en el panel unificado, entonces ajusta o cierra el panel sin diálogos extras | Tests / Playwright citando `RF-001.7`..`RF-001.11`, `RF-001.24`, `RF-001.25` en verde | RF-001.7..RF-001.11, RF-001.24, RF-001.25 |
| CA-3 | Dado cobro en efectivo con `Exacto` activo o monto manual, cuando cambia descuento, cantidad o campo vacío, entonces recalcula `Exacto` y filtra denominaciones CLP | Tests unitarios citando `RF-001.12`, `RF-001.13`, `RF-001.23` en verde | RF-001.12, RF-001.13, RF-001.23 |
| CA-4 | Dado pedido pendiente y productos ocultos, cuando se muestran `Pedidos` y `Caja`, entonces muestra tiempo transcurrido y omite productos ocultos | Tests unitarios citando `RF-001.14` y `RF-001.15` en verde | RF-001.14, RF-001.15 |
| CA-5 | Dado entradas numéricas, confirmaciones anidadas o borrado `BORRAR`, cuando se ejecutan, entonces operan en paneles integrados sin eventos `dialog` nativos | Verificación Playwright WebKit/Chromium citando `RF-001.16`..`RF-001.18`, `RF-001.26`, `RF-001.27` | RF-001.16..RF-001.18, RF-001.26, RF-001.27 |
| CA-6 | Dado respaldo previo, archivo `v1` incompleto o archivo inválido, cuando se consulta o restaura, entonces muestra fecha, migra claves o rechaza con aviso | Tests unitarios citando `RF-001.19`..`RF-001.22` en verde | RF-001.19..RF-001.22 |
| CA-7 | Dada emulación móvil `390 × 844 px` sin red externa, cuando se recorren vistas y paneles, entonces botones miden `>= 44 px`, inputs `>= 16 px`, cifras tabulares, sin margen extra y 0 requests externos | Comprobación `[manual]` / Playwright en WebKit + validación estática | RNF-001.1..RNF-001.5 |

## 7. Fuera de alcance
- Modo oscuro automático o selector de tema claro/oscuro.
- Cambio de medio de pago o edición de líneas en una venta ya confirmada.
- Gestión de múltiples ferias o campañas archivadas en paralelo desde la interfaz.
- Sincronización en la nube o envío de comprobantes digitales.

## 8. Condiciones de reespecificación
- Si durante `/planificar` o `/implementar` un requisito resulta ambiguo, contradice `docs/CONSTITUCION.md` o discrepa del código existente, se detiene la ejecución y se actualiza esta spec primero (registrando el cambio en el historial y volviendo a aprobación).

## 9. Clarificaciones
| # | Pregunta | Resolución | Fecha |
| :-- | :-- | :-- | :-- |
| 1 | Alcance de la Spec 001 | Rediseño visual (Opción A POS iOS Nativo & Adaptable) + mejoras táctiles + los 4 arreglos operativos (JSON seguro, stock activo, `Exacto` con descuento y fecha de último respaldo) | 2026-12-14 |
| 2 | Personalización de evento y paleta | Nombre de evento editable (por defecto `"Feria Navideña"`, `trim` y máx. 40 chars, fallback `"Caja Feria"`) + 4 temas de acento (`carmín`, `esmeralda`, `azul`, `grafito`) | 2026-12-14 |
| 3 | Flujo de pedido y cobro | Botón directo `−` en tarjetas activas de `Vender` + un único panel deslizable unificado con líneas del pedido y cobro | 2026-12-14 |
| 4 | Reemplazo de diálogos nativos | Reemplazar todos los `prompt`/`confirm` (fondo inicial, stock, anulación, eliminaciones, cierre sin conteo, restauración y borrado `BORRAR`) por paneles deslizables propios | 2026-12-14 |
| 5 | Alcance iconográfico (`revisor-sdd` #1) | Iconos vectoriales continuos en toda la iconografía funcional (barra inferior, medios de pago, estado vacío y acciones de `Pedidos`/`Caja`/`Ajustes`), sin emojis | 2026-12-14 |
| 6 | Mecánica de `Exacto` y denominaciones (`revisor-sdd` #2) | Denominaciones `$1.000, $2.000, $5.000, $10.000, $20.000` (`>= total`, solo `Exacto` si `$0`); `Exacto` inicia activo y se reactiva al vaciar el campo | 2026-12-14 |
| 7 | Botón `−` sin stock y `Vaciar` (`revisor-sdd` #3) | Botón `−` sigue activo si el stock restante llega a `0` por el pedido; `Vaciar` es directo y cierra el panel al quedar el pedido vacío | 2026-12-14 |
| 8 | Entradas numéricas y confirmaciones anidadas (`revisor-sdd` #4) | Stock inicial vacío desactiva control; agregar stock exige `>= 1`; confirmaciones dentro de otro panel vuelven al formulario anterior al cancelar | 2026-12-14 |
| 9 | Bordes de configuración, `BORRAR` y respaldo (`revisor-sdd` #5) | `trim` antes de 40 chars; tema guarda al instante; `BORRAR` reinicia también evento, tema y respaldo; restauración valida tipos de listas y mapas | 2026-12-14 |

## 10. Historial de cambios
| Fecha | Cambio | Motivo |
| :-- | :-- | :-- |
| 2026-12-14 | Versión inicial (`borrador`) | Rediseño visual POS moderno, ergonomía táctil y blindaje operativo |
| 2026-12-14 | Clarificación (`clarificada`) | Incorporados hallazgos de `revisor-sdd` y 5 resoluciones confirmadas por el usuario |
| 2026-12-15 | Aprobación (`aprobada`) | Spec 001 aprobada por el usuario para pasar a planificación |
| 2026-12-15 | Verificación final (`implementada`) | Suite (46/46), sintaxis PWA, trazabilidad (30/30), WebKit 390×844 y auditoría revisor-sdd (convergencia + seguridad) aprobadas tras resolver V1..V3 |
