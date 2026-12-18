# Registro de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado [SemVer](https://semver.org/lang/es/).

<!-- Política de versiones (la aplica /publicar-version):
     - PARCHE (0.0.x): solo correcciones.
     - MENOR (0.x.0): funcionalidades nuevas compatibles (normalmente, un hito o una spec terminada).
     - MAYOR (x.0.0): cambios que obligan a cambiar hábitos o datos.
     Cada versión se etiqueta en Git (vX.Y.Z) sobre main. -->

## [Sin publicar]

## [0.4.1] - 2026-12-18

### Corregido
- Ajuste de ancho (`flex: 0 0 auto` / `flex-shrink: 0`) y centrado en `.pill-tabs button`, `header .chip`, `.quick button`, `.sheet-close`, `.qty button`, `.stock-pill` y botones en cabecera `.row.between`, evitando que las píldoras de filtro de `Reportes` y `Pedidos` se compriman o recorten su texto en móvil.

### Cambiado
- Etiquetas visibles genéricas para pagos y comisiones de máquina de tarjeta (`Tarjeta`, `Comisiones por tarjeta`, `Comisión tarjeta`, `Abono neto tarjeta`, `Total declarado tarjeta`) en vistas, cierre de caja y exportación `.xlsx`, manteniendo 100 % de compatibilidad con `localStorage` (`cajaFeria.v1`) y respaldos JSON previos.
- Actualización del Service Worker `sw.js` a caché `caja-feria-v6`.

## [0.4.0] - 2026-12-18

### Agregado
- Panel unificado de modificación de pedidos (desde `Pedidos` y `Venta registrada`) que, además de cambiar el medio de pago, permite intercambiar `1` o más unidades de cualquier producto o combo por otro ítem visible de igual precio unitario (`> $0`) con stock disponible, descontando e integrando el stock del día automáticamente sin alterar el total, número ni metadatos del pedido.
- Configuración en `Ajustes` de `1` a `8` subtipos de tarjeta para Point Smart 2 (`Débito`, `Crédito` y `Prepago / QR` iniciales) con porcentaje de comisión (`0..100%` hasta 2 decimales), costo fijo entero por transacción y opción `+ IVA 19%`, conservada en respaldos JSON.
- Sección opcional de resumen diario Point Smart 2 en `Arqueo y cierre` que calcula en tiempo real la comisión por subtipo, comisión total, abono neto MP y ganancia real del día, valida `N° de ventas` cuando hay costo fijo `> $0` antes de confirmar cierres sin efectivo contado, advierte si el monto declarado difiere de `Tarjeta MP` sin bloquear el cierre, guarda su instantánea inmutable al cerrar sin alterar el efectivo esperado y precarga sus datos al reabrir un día.
- Desglose de `Comisión Point Smart 2`, `Abono neto MP` y `Ganancia real` (`ventas netas − gastos − comisión MP`) en `Reportes` (por día y toda la feria) y en las hojas `Resumen` y `Por día` al exportar a Excel (`.xlsx`).

### Cambiado
- Fila única compacta en cada tarjeta no anulada de `Pedidos`: botón principal ancho `"Entregado"` / `"Volver a pendiente"`, botón compacto solo con ícono de edición y botón compacto solo con ícono de papelera para anular con confirmación.
- Actualización del Service Worker `sw.js` a caché `caja-feria-v5`.

## [0.3.0] - 2026-12-16

### Agregado
- Cambio rápido de medio de pago en ventas confirmadas (desde tarjetas en `Pedidos` y desde el resumen `Venta registrada` recién confirmada) entre `Efectivo` (asumiendo pago exacto), `Transferencia`, `Tarjeta MP` y `Cortesía`, con vista previa de totales, aviso si `Cortesía` anula un descuento previo y recálculo inmediato de ventas netas, caja esperada, arqueo, reportes y exportación `.xlsx`.
- Alertas visuales de stock en `Vender` (productos y combos) y `Stock del día` en `Caja`: chapas de alto contraste y acento cromático en ámbar (`"¡Queda 1!"` / `"¡Quedan N!"` / `"Stock bajo"`) y rojo (`"AGOTADO"`), además de `"0 más · en pedido"` cuando el remanente del día se agota por ítems ya en el pedido actual, conservando la posición de cada tarjeta en la grilla.
- Umbral general configurable de pocas unidades en `Ajustes` (por defecto `5`, `0` para desactivar alerta ámbar, máximo `999`), preservado en respaldos JSON y restablecido a `5` al ejecutar `BORRAR`.
- Actualización del Service Worker `sw.js` a caché `caja-feria-v4`.

## [0.2.0] - 2026-12-15

### Agregado
- Personalización del nombre de evento desde Ajustes (por defecto `"Feria Navideña"`, recorte automático a 40 caracteres y respaldo `"Caja Feria"` si queda vacío) y 4 temas de acento (`carmín`, `esmeralda`, `azul` y `grafito`).
- Iconografía 100 % vectorial SVG de trazo continuo en toda la interfaz, sin emojis funcionales ni peticiones externas.
- Botón directo `−` en tarjetas activas de `Vender` (habilitado incluso al agotar el stock restante con el pedido actual) y panel deslizable unificado para ajustar líneas del pedido y cobrar en un solo paso.
- Paneles deslizables integrados para fondo inicial, stock inicial/adicional, confirmaciones (incluyendo motivo opcional de anulación y retorno al formulario anterior al cancelar), vista previa de respaldo (cantidad de ventas y días) y borrado total confirmado escribiendo `BORRAR`, eliminando diálogos nativos `prompt`/`confirm`.
- Tiempo transcurrido (`< 1 min` / `Hace N min`) en pedidos pendientes e indicador de fecha/hora del último respaldo exportado (`DD-MM-AAAA HH:MM`) visible en `Caja` y `Ajustes`.
- Adopción de Spec-Driven Development (`kit-proyectos-agy`) para Google Antigravity (`AGENTS.md`, `GEMINI.md`, `docs/CONSTITUCION.md`, `docs/`, `specs/`).
- Verificación sin dependencias (`scripts/check_syntax.py`, `scripts/check_traceability.py`) y flujo CI en `.github/workflows/ci.yml`.
- Guardas automáticas `.agents/hooks.json` para proteger `main` y `/data/`.

### Corregido
- Recálculo automático de `Exacto` (vuelto `$0`) al cambiar descuentos o cantidades, y reactivación al vaciar el monto o volver a `Efectivo` desde otro medio de pago.
- Filtrado de `Stock del día` en `Caja` para mostrar únicamente productos visibles para la venta.
- Validación estricta y migración retrocompatible al restaurar respaldos JSON `v1`, conservando ventas y datos previos sin pérdida.
- Actualización del Service Worker `sw.js` a caché `caja-feria-v2` con todos los activos y módulos ES para operación 100 % offline.

### Eliminado
- Archivos metadato `*:Zone.Identifier` rastreados en el repositorio.

## [0.1.0] - 2026-12-14

### Agregado
- Versión inicial `Caja Feria v1` (anterior a SDD): punto de venta PWA offline, combos, cola de pedidos, stock diario, gastos, arqueo, reportes, respaldo JSON y exportación nativa `.xlsx`.
