# Tareas 002 — Cambio de medio de pago y alertas visuales de stock

- Plan: [plan.md](plan.md) · Spec: [spec.md](spec.md)
- Progreso: 0/7

<!-- Leyenda:
     [ ] pendiente · [~] en curso · [x] hecha · [!] bloqueada (requiere replanificación)
     (P) ejecutable en paralelo con la anterior SOLO si sus archivos y estado son estrictamente disjuntos.
     Cada tarea: un comportamiento, una sesión corta, un commit. El test se escribe primero (rojo)
     y es parte de la misma tarea. -->

## Reglas de parada y replanificación (Orchestrator)
- **No improvisar fuera de contrato:** marca la tarea `[!]`, anota causa/evidencia y devuelve el control al usuario si:
  1. hace falta modificar un archivo no listado en la tarea → volver a `/planificar`;
  2. un requisito de `spec.md` contradice el código o la constitución → volver a `/especificar`;
  3. se necesita una dependencia nueva o cambiar un contrato de `plan.md` → volver a `/planificar`;
  4. fallan 2 intentos consecutivos de pasar el comando de comprobación sin reducir la causa raíz (o falla un test ajeno) → detener y diagnosticar;
  5. surge solapamiento entre tareas `(P)` → cancelar paralelismo y serializar.

## Fase 1 — Base y dominio puro
- [ ] **T1** — Implementar lógica pura de cambio de medio de pago y umbral de stock bajo en `src/pos-domain.mjs`
  - Requisitos: RF-002.3, RF-002.4, RF-002.5, RF-002.6, RF-002.7, RF-002.8, RF-002.9, RF-002.12, RF-002.13, RF-002.14, RF-002.15, RF-002.16, RF-002.17
  - Dependencias: ninguna
  - Archivos: `src/pos-domain.mjs`, `tests/pos-domain.test.mjs`
  - Test primero: ampliar `tests/pos-domain.test.mjs` con pruebas en rojo verificando `previewSalePaymentChange` y `applySalePaymentChange` (rechazo de ventas anuladas, preservación de metadatos/referencia, pago exacto al pasar a `Efectivo`, preservación de vuelto original al guardar el mismo medio `Efectivo`, transiciones hacia/desde `Cortesía` con advertencia de descuento previo), además de `normalizeStoredLowStockThreshold`, `parseLowStockThresholdInput`, `createInitialState().lowStockThreshold === 5` y `migrateState` (vacío/ausente/negativo/inválido → `5`, `0` desactiva alerta baja, `> 999` → `999`).
  - Comando de comprobación: `node --test tests/pos-domain.test.mjs`
  - Hecho cuando: `node --test tests/pos-domain.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`, y las pruebas de `Spec 001` siguen intactas en verde.

- [ ] **T2** — Implementar cálculo puro de alertas de stock bajo y agotado para productos, combos y `Stock del día` en `src/pos-domain.mjs`
  - Requisitos: RF-002.14, RF-002.18, RF-002.19, RF-002.20, RF-002.21, RF-002.22, RF-002.23, RF-002.24, RF-002.25, RF-002.26, RF-002.27, RF-002.28, RF-002.29, RNF-002.1
  - Dependencias: T1
  - Archivos: `src/pos-domain.mjs`, `tests/pos-domain.test.mjs`
  - Test primero: ampliar `tests/pos-domain.test.mjs` con pruebas en rojo para `formatLowStockBadge`, `getProductTileStockAlert`, `getComboTileStockAlert` y `getCashDayStockAlert`: stock sin control (`untracked`), agotado real del día (`AGOTADO`), agotado por pedido actual o combo (`"0 más · en pedido"` con `canDecrement` solo cuando `cartQty >= 1`), pocas unidades (`"¡Queda 1!"` / `"¡Quedan N!"`), sobre umbral (`"Quedan N"` en productos y sin chapa en combos), umbral `0` desactivando alerta ámbar pero manteniendo `"AGOTADO"`, e indicadores `"AGOTADO"` / `"Stock bajo"` en `Caja`.
  - Comando de comprobación: `node --test tests/pos-domain.test.mjs`
  - Hecho cuando: `node --test tests/pos-domain.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`.

## Fase 2 — Controlador de paneles y sistema visual
- [ ] **T3** — Implementar controlador del panel deslizable de cambio de medio de pago y retorno contextual en `src/pos-sheets.mjs`
  - Requisitos: RF-002.3, RF-002.4, RF-002.11
  - Dependencias: T1
  - Archivos: `src/pos-sheets.mjs`, `tests/pos-sheets.test.mjs`
  - Test primero: ampliar `tests/pos-sheets.test.mjs` con pruebas en rojo para `createPaymentEditSheet` (devuelve `null` en ventas anuladas y preselecciona el medio vigente), `selectPaymentEditMethod` (actualiza selección y vista previa del total/aviso de cortesía) y `resolvePaymentEditReturn` (regresa a `sale-success` actualizado al confirmar o intacto al cancelar si vino de `Venta registrada`, o devuelve `null` si vino de `Pedidos`).
  - Comando de comprobación: `node --test tests/pos-sheets.test.mjs`
  - Hecho cuando: `node --test tests/pos-sheets.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`.

- [ ] **T4** (P) — Agregar estilos de alto contraste para chapas de stock bajo/agotado y botonera de pedidos en `styles.css`
  - Requisitos: RF-002.18, RF-002.19, RF-002.20, RF-002.24, RF-002.26, RF-002.28, RF-002.29, RNF-002.1
  - Dependencias: T1
  - Archivos: `styles.css`, `tests/styles.test.mjs`
  - Test primero: ampliar `tests/styles.test.mjs` con pruebas en rojo comprobando la existencia de estilos diferenciados con borde/fondo y chapa textual para estados de stock (`.tile.stock-low`, `.tile.stock-exhausted`, `.tile.stock-order-max`, `.stock-pill`, `.stock-pill.low`, `.stock-pill.exhausted`, `.stock-pill.order-max`, `.stock-row-low`, `.stock-row-exhausted`) y `.order-actions` envolvente (`flex-wrap: wrap`), manteniendo intactos los contratos CSS de `Spec 001` y cero URLs externas.
  - Comando de comprobación: `node --test tests/styles.test.mjs`
  - Hecho cuando: `node --test tests/styles.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`.

## Fase 3 — Integración en interfaz y caché PWA
- [ ] **T5** — Integrar cambio de medio de pago, ajuste de umbral y alertas visuales de stock en `index.html`
  - Requisitos: RF-002.1, RF-002.2, RF-002.3, RF-002.4, RF-002.5, RF-002.6, RF-002.7, RF-002.8, RF-002.9, RF-002.10, RF-002.11, RF-002.13, RF-002.14, RF-002.15, RF-002.16, RF-002.17, RF-002.18, RF-002.19, RF-002.20, RF-002.21, RF-002.22, RF-002.23, RF-002.24, RF-002.25, RF-002.26, RF-002.27, RF-002.28, RF-002.29, RNF-002.1, RNF-002.2, RNF-002.3
  - Dependencias: T2, T3, T4
  - Archivos: `index.html`, `tests/ui-integration.test.mjs`
  - Test primero: ampliar `tests/ui-integration.test.mjs` con pruebas en rojo verificando la importación e integración en `index.html` de `applySalePaymentChange`, `createPaymentEditSheet`, `selectPaymentEditMethod`, `resolvePaymentEditReturn`, `parseLowStockThresholdInput`, `getProductTileStockAlert`, `getComboTileStockAlert` y `getCashDayStockAlert`, acciones `data-a="edit-payment"`, `data-a="pe-method"`, `data-a="pe-save"` y `data-a="save-low-stock"`, atributo `data-raw-num="1"` en el campo de umbral, omisión en ventas anuladas y escape con `esc()` en atributos dinámicos.
  - Comando de comprobación: `node --test tests/ui-integration.test.mjs`
  - Hecho cuando: `node --test tests/ui-integration.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`, y la comprobación en Playwright WebKit (`390 × 844 px`) valida cambio de pago desde `Pedidos` y `Venta registrada`, actualización de caja/reportes, alertas ámbar/rojo en productos, combos y `Stock del día`, áreas táctiles `>= 44 px` (`RNF-002.2`), input `>= 16 px` y cero desbordamiento horizontal (`RNF-002.3`).

- [ ] **T6** — Actualizar versión de caché offline `sw.js` (`caja-feria-v4`) y documentación de arquitectura
  - Requisitos: RF-002.10, RF-002.12
  - Dependencias: T5
  - Archivos: `sw.js`, `tests/sw-assets.test.mjs`, `docs/ARQUITECTURA.md`
  - Test primero: actualizar `tests/sw-assets.test.mjs` en rojo exigiendo `const CACHE = 'caja-feria-v4';` en `sw.js` y la presencia completa de los recursos locales en `ASSETS` sin URLs externas.
  - Comando de comprobación: `node --test tests/sw-assets.test.mjs`
  - Hecho cuando: `node --test tests/sw-assets.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`, y `docs/ARQUITECTURA.md` refleja `lowStockThreshold` y `caja-feria-v4`.

## Fase 4 — Verificación
- [ ] **T7** — Verificar la funcionalidad completa (`/verificar 002`)
  - Requisitos: todos (`RF-002.1`..`RF-002.29`, `RNF-002.1`..`RNF-002.3`)
  - Dependencias: T1..T6
  - Archivos: ninguno (solo lectura/ejecución; hallazgos se registran abajo)
  - Comando de comprobación: `python3 scripts/check_traceability.py 002`
  - Hecho cuando: `node --test`, `python3 scripts/check_syntax.py` y `python3 scripts/check_traceability.py 002` terminan en `0`, los requisitos `[manual]` (`RNF-002.2`, `RNF-002.3`) están comprobados en WebKit `390 × 844 px` y `revisor-sdd` devuelve `APROBADO`.

## Hallazgos de verificación
<!-- Solo se agregan entradas (nunca se borran): las anota /verificar como tareas V1, V2… -->
