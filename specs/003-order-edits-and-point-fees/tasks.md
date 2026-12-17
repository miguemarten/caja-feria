# Tareas 003 — Modificación unificada de pedidos, fila compacta de acciones y comisiones Point Smart 2

- Plan: [plan.md](plan.md) · Spec: [spec.md](spec.md)
- Progreso: 3/7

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
- [x] **T1** — Implementar lógica pura de intercambio por precio equivalente y modificación atómica de ventas en `src/pos-domain.mjs`
  - Requisitos: RF-003.2, RF-003.6, RF-003.7, RF-003.8, RF-003.9, RF-003.10, RF-003.11, RF-003.12, RF-003.13, RF-003.14
  - Dependencias: ninguna
  - Archivos: `src/pos-domain.mjs`, `tests/pos-domain.test.mjs`
  - Test primero: ampliar `tests/pos-domain.test.mjs` con pruebas en rojo verificando `computeMaxSwappableUnits`, `listEquivalentCandidates`, `applyDraftLineSwap`, `previewSaleModification` y `applySaleModification`: rechazo de ventas anuladas; filtrado por productos y combos visibles con igual precio unitario `> $0` excluyendo el ítem origen; estado agotado (`maxSwappable <= 0`), liberación de ingredientes de la línea origen cuando comparte ingredientes con el destino (combo ↔ combo y producto ↔ combo) y manejo de stock negativo; consolidación en línea destino existente y preservación de composición de combos; conservación de metadatos/totales cuando solo cambian líneas y aplicación atómica al combinar intercambio de líneas + cambio de medio de pago.
  - Comando de comprobación: `node --test tests/pos-domain.test.mjs`
  - Hecho cuando: `node --test tests/pos-domain.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`, y las pruebas de `Spec 001` y `Spec 002` siguen intactas en verde.

- [x] **T2** — Implementar dominio puro de subtipos Point Smart 2, cálculo de comisiones, reapertura y ganancia real en `src/pos-domain.mjs`
  - Requisitos: RF-003.17, RF-003.18, RF-003.19, RF-003.20, RF-003.21, RF-003.22, RF-003.23, RF-003.24, RF-003.26, RF-003.27, RF-003.28, RF-003.29, RF-003.30, RNF-003.3
  - Dependencias: T1
  - Archivos: `src/pos-domain.mjs`, `tests/pos-domain.test.mjs`
  - Test primero: ampliar `tests/pos-domain.test.mjs` con pruebas en rojo verificando `createDefaultPointSubtypes`, `normalizeStoredPointSubtypes`, `validatePointSubtypesInput`, `calculatePointSubtypeFee`, `buildCloseDayPointRows`, `evaluatePointSummaryDraft`, `sanitizeStoredPointSummary`, `summarizePointForDays` y extensión de `createInitialState`/`migrateState`: inicialización y migración de los 3 subtipos por defecto (`Débito`, `Crédito`, `Prepago / QR` sin alterar `settings` ni días antiguos sin `pointSummary`); rechazo en `Ajustes` ante `0`/`9` subtipos, nombre vacío/`> 30` chars/duplicado case-insensitive, `%` inválido/`> 100`/`3` decimales y costo fijo decimal/negativo/`> $999.999`; cálculo entero con/sin IVA 19% y costo fijo por transacción; bloqueo cuando `costo fijo > $0`, `monto > $0` y `N° ventas <= 0`; descuadre informativo no bloqueante y cierre vacío con comisión `$0`; precarga al reabrir día (tasas vigentes para existentes y tasa histórica para subtipos eliminados con monto `> $0`); y suma de `pointFee`/`pointDeclared`/`pointNetPayout` en alcance diario y total (conservando la instantánea previa de un día reabierto temporalmente con `closed: false` hasta su nuevo cierre).
  - Comando de comprobación: `node --test tests/pos-domain.test.mjs`
  - Hecho cuando: `node --test tests/pos-domain.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`.

## Fase 2 — Controladores de paneles y sistema visual
- [x] **T3** — Extender controladores de paneles en `src/pos-sheets.mjs` para modificación unificada de pedido y cierre con Point Smart 2
  - Requisitos: RF-003.2, RF-003.3, RF-003.6, RF-003.10, RF-003.11, RF-003.15, RF-003.16, RF-003.24, RF-003.25
  - Dependencias: T2
  - Archivos: `src/pos-sheets.mjs`, `tests/pos-sheets.test.mjs`
  - Test primero: ampliar `tests/pos-sheets.test.mjs` con pruebas en rojo verificando la evolución de `createPaymentEditSheet` y `selectPaymentEditMethod` más `openOrderLineSwap`, `closeOrderLineSwap`, `selectOrderSwapCandidate`, `setOrderSwapQty`, `commitOrderLineSwap`, `createCloseDaySheet`, `updateCloseDayPointRow` y `validateCloseDaySubmission`: rechazo de ventas anuladas, tolerancia a ventas legacy sin `lines` (`Spec 002`), preservación de `draftLines` al cambiar medio de pago con `selectPaymentEditMethod`, descarte al cancelar y retorno contextual a `Venta registrada` o `Pedidos`, flujo de selección `qty = 1` vs `qty >= 2`, precedencia de validación `RF-003.24` antes de `close-without-count`, y preservación de montos/cantidades de Point Smart 2 al cancelar la confirmación anidada.
  - Comando de comprobación: `node --test tests/pos-sheets.test.mjs`
  - Hecho cuando: `node --test tests/pos-sheets.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`.

- [ ] **T4** (P) — Actualizar estilos de fila única compacta en `Pedidos` y controles de intercambio / Point Smart 2 en `styles.css`
  - Requisitos: RF-003.1, RNF-003.2
  - Dependencias: T2
  - Archivos: `styles.css`, `tests/styles.test.mjs`
  - Test primero: actualizar `tests/styles.test.mjs` en rojo verificando que `.order-actions` usa `flex-wrap: nowrap`, define `.btn-deliver-main` flexible (`flex: 1 1 auto; min-width: 0`) y `.btn-icon-only` compacto (`flex: 0 0 44px; min-width: 44px; min-height: 44px; padding: 0`), junto con las clases del selector de intercambio (`.swap-option`, `.swap-qty-row`) y filas Point Smart 2 (`.point-row`, `.point-summary`), conservando todos los contratos de `Spec 001` y `Spec 002` (excepto el reemplazo explícito de `wrap` por `nowrap` en `.order-actions`) y cero URLs externas.
  - Comando de comprobación: `node --test tests/styles.test.mjs`
  - Hecho cuando: `node --test tests/styles.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`.

## Fase 3 — Integración en interfaz y caché PWA
- [ ] **T5** — Integrar fila compacta en `Pedidos`, panel unificado, configuración/cierre Point Smart 2, `Reportes` y `.xlsx` en `index.html`
  - Requisitos: RF-003.1, RF-003.2, RF-003.3, RF-003.4, RF-003.5, RF-003.6, RF-003.7, RF-003.8, RF-003.9, RF-003.10, RF-003.11, RF-003.12, RF-003.13, RF-003.14, RF-003.15, RF-003.16, RF-003.18, RF-003.19, RF-003.20, RF-003.21, RF-003.22, RF-003.23, RF-003.24, RF-003.25, RF-003.26, RF-003.27, RF-003.28, RF-003.29, RF-003.30, RNF-003.1, RNF-003.2, RNF-003.3
  - Dependencias: T3, T4
  - Archivos: `index.html`, `tests/ui-integration.test.mjs`
  - Test primero: ampliar `tests/ui-integration.test.mjs` con pruebas en rojo verificando en `index.html`: fila de 3 acciones en `saleCard` con `.btn-deliver-main`, dos `.btn-icon-only` con `aria-label` explícito y omisión en anuladas; acceso en `sale-success`; integración del panel unificado (líneas, alternativas, `"Sin alternativas de igual precio"`, `"AGOTADO"`, selector `1..máx`, `pe-save` invocando `applySalePaymentChange` cuando no cambian líneas y `applySaleModification` cuando cambian); sección editable de subtipos Point Smart 2 en `Ajustes` con `data-raw-num="1"` en porcentaje y costo fijo, validación y reset; sección Point Smart 2 en `close-day-form` con `data-raw-num="1"` en `N° ventas`, precedencia de validación y preservación de `pointSummary` en `finalizeCloseDay` / `do-open-day`; métricas `Comisión Point Smart 2`, `Abono neto MP` y `Ganancia real` en `viewReports` y `reportSheets` (`.xlsx`); y escape `esc()`/`xmlEsc()` en interpolaciones nuevas.
  - Comando de comprobación: `node --test tests/ui-integration.test.mjs`
  - Hecho cuando: `node --test tests/ui-integration.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`, y la comprobación en Playwright WebKit (`390 × 844 px`) valida fila única sin desbordamiento en `Pedidos`, panel unificado, subtipos en `Ajustes`, cierre Point Smart 2, áreas táctiles `>= 44 × 44 px` e inputs `>= 16 px` (`RNF-003.2`).

- [ ] **T6** — Actualizar versión de caché offline `sw.js` (`caja-feria-v5`) y documentación de arquitectura
  - Requisitos: RF-003.14, RF-003.17, RF-003.30, RNF-003.3
  - Dependencias: T5
  - Archivos: `sw.js`, `tests/sw-assets.test.mjs`, `docs/ARQUITECTURA.md`
  - Test primero: actualizar `tests/sw-assets.test.mjs` en rojo exigiendo `const CACHE = 'caja-feria-v5';` en `sw.js` y la presencia completa de recursos locales en `ASSETS` con cero URLs remotas.
  - Comando de comprobación: `node --test tests/sw-assets.test.mjs`
  - Hecho cuando: `node --test tests/sw-assets.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`, y `docs/ARQUITECTURA.md` refleja `pointSubtypes`, `day.pointSummary` y `caja-feria-v5`.

## Fase 4 — Verificación
- [ ] **T7** — Verificar la funcionalidad completa (`/verificar 003`)
  - Requisitos: todos (`RF-003.1`..`RF-003.30`, `RNF-003.1`..`RNF-003.3`)
  - Dependencias: T1..T6
  - Archivos: ninguno (solo lectura/ejecución; hallazgos se registran abajo)
  - Comando de comprobación: `python3 scripts/check_traceability.py 003`
  - Hecho cuando: `node --test`, `python3 scripts/check_syntax.py` y `python3 scripts/check_traceability.py 003` terminan en `0`, el requisito `[manual]` (`RNF-003.2`) está comprobado en WebKit `390 × 844 px` y `revisor-sdd` devuelve `APROBADO`.

## Hallazgos de verificación
<!-- Solo se agregan entradas (nunca se borran): las anota /verificar como tareas V1, V2… -->
