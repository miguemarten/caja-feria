# Producto — Caja Feria

<!-- Visión global del producto: el "para qué" de todo el proyecto.
     El detalle de cada funcionalidad nueva va en specs/NNN-nombre/spec.md. -->

## Visión
- Problema: Llevar el control de ventas, pedidos por entregar, stock, gastos y cuadratura de caja en una feria presencial usando papel o planillas resulta lento y propenso a errores, especialmente sin conexión estable.
- Para quién: Dueño/operador de puesto propio (partiendo por feria navideña y reutilizable en futuras ferias y jornadas de venta).
- Valor que aporta: Permite cobrar rápido a una mano desde el iPhone como PWA instalada desde GitHub Pages, operar 100 % sin internet, controlar stock en tiempo real, cuadrar la caja al cierre del día y exportar un reporte completo a Excel (`.xlsx`) y respaldo JSON.
- Cómo sabremos que funciona: Se usa durante toda la feria navideña sin pérdida de datos, con arqueos cuadrados y exportación de reportes lista al cierre, y queda lista para reutilizarse en futuras ferias.

## Usuarios
| Perfil | Qué necesita | Frecuencia de uso |
| :-- | :-- | :-- |
| Vendedor / cajero en puesto | Registrar ventas rápidas, calcular vuelto, marcar pedidos entregados, revisar stock y cuadrar la caja al cierre | Continua durante cada jornada de feria |

## Catálogo de funcionalidades
<!-- Adopción gradual de SDD: la base v1 queda registrada como implementada (anterior a SDD).
     Cualquier cambio de comportamiento futuro sobre estas áreas se especifica primero con /especificar. -->
| # | Funcionalidad | Hito | Estado | Spec |
| :-- | :-- | :-- | :-- | :-- |
| v1-catalogo-venta | Catálogo de productos y combos, carrito y cobro (efectivo con vuelto, transferencia, tarjeta MP, descuentos y cortesías) | 0 | implementada (anterior a SDD) | — |
| v1-pedidos | Cola de pedidos numerados por día con entrega y anulación con devolución de stock | 0 | implementada (anterior a SDD) | — |
| v1-caja-stock | Apertura/reapertura de día, fondo inicial, control opcional de stock, gastos y cierre con arqueo | 0 | implementada (anterior a SDD) | — |
| v1-reportes-export | Reportes por día y feria completa, respaldo/restauración JSON y exportación offline a Excel (`.xlsx`) | 0 | implementada (anterior a SDD) | — |
| v1-pwa | PWA instalable offline (`manifest.webmanifest` + `sw.js`) preparada para GitHub Pages e iPhone | 0 | implementada (anterior a SDD) | — |
| 001 | Rediseño visual POS, ergonomía táctil y blindaje operativo | 1 | implementada | [001-pos-visual-redesign](../specs/001-pos-visual-redesign/spec.md) |
| 002 | Cambio de medio de pago y alertas visuales de stock | 1 | implementada | [002-payment-edit-stock-alerts](../specs/002-payment-edit-stock-alerts/spec.md) |
| 003 | Modificación unificada de pedidos, fila compacta de acciones y comisiones Point Smart 2 | 1 | implementada | [003-order-edits-and-point-fees](../specs/003-order-edits-and-point-fees/spec.md) |

## Fuera de alcance del producto
- Sincronización multi-dispositivo en tiempo real o cuentas de usuario en la nube.
- Emisión de boletas electrónicas ante SII ni integración directa con pasarelas de pago/POS bancarios.

## Datos
- Qué se guarda: Productos, combos, días de venta (fondo inicial, stock inicial y arqueo), ventas con sus líneas y medios de pago, y gastos.
- ¿Datos sensibles? (personas, estudiantes, finanzas, contenido con derechos): Finanzas operativas propias del puesto y referencias opcionales de retiro de pedido (sin datos personales sensibles ni backend externo).
- Dónde se guardan y quién puede verlos: Exclusivamente en el navegador del dispositivo (`localStorage` bajo la clave `cajaFeria.v1`) y en los archivos JSON/Excel que el usuario exporte manualmente.

## Requisitos no funcionales globales
- Funciona 100 % sin conexión tras la primera carga (Service Worker `sw.js`).
- Optimizada para uso móvil a una mano en iPhone (Safari / PWA `standalone`, respetando `safe-area-inset`).
- Moneda y formato chileno (`es-CL`, pesos enteros CLP).

## Publicación
- Inicial: GitHub Pages (`https://miguemarten.github.io/caja-feria/`) para instalar en iPhone (*Agregar a inicio*).
- Futuro: Mantener publicación estática en GitHub Pages salvo que una spec futura apruebe otro esquema.
