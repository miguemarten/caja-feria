# Registro de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado [SemVer](https://semver.org/lang/es/).

<!-- Política de versiones (la aplica /publicar-version):
     - PARCHE (0.0.x): solo correcciones.
     - MENOR (0.x.0): funcionalidades nuevas compatibles (normalmente, un hito o una spec terminada).
     - MAYOR (x.0.0): cambios que obligan a cambiar hábitos o datos.
     Cada versión se etiqueta en Git (vX.Y.Z) sobre main. -->

## [Sin publicar]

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
