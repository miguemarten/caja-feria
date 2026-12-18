# Plan 003 — Modificación unificada de pedidos, fila compacta de acciones y comisiones Point Smart 2

- Spec: [spec.md](spec.md)
- Estado: aprobado
- Actualizado: 2026-12-17

## 1. Enfoque
Para implementar las tres mejoras manteniendo **cero dependencias externas** en cliente y herramientas de verificación (conforme al [ADR 0001](../../docs/decisiones/0001-pwa-estatica-sin-dependencias.md)), se amplían de manera incremental los módulos ES existentes (`src/pos-domain.mjs` y `src/pos-sheets.mjs`), la hoja de estilos (`styles.css`), la shell PWA (`index.html`) y el Service Worker (`sw.js`), manteniendo el grafo acíclico `index.html` → `src/pos-sheets.mjs` → `src/pos-domain.mjs`.

El selector de cambio de pago de la Spec 002 (`createPaymentEditSheet` / `case 'edit-payment':`) evoluciona hacia un **panel deslizable unificado de modificación** que conserva intactos sus puntos de entrada y transiciones de pago (`previewSalePaymentChange`) e incorpora un borrador editable de líneas (`draftLines`) para intercambiar `1` o más unidades por productos o combos visibles de idéntico precio unitario (`> $0`). En `Pedidos`, cada tarjeta no anulada reorganiza su botonera en una sola fila sin salto (`.order-actions` con botón principal flexible `"Entregado"` / `"Volver a pendiente"` más dos botones compactos de solo ícono `44 × 44 px` para editar y anular con `aria-label`).

Para las comisiones de Point Smart 2, se incorpora `state.pointSubtypes` en la raíz del estado persistido (preservando `state.settings` exactamente como `{ eventName, theme }` para compatibilidad con la Spec 001), permitiendo configurar entre `1` y `8` subtipos en `Ajustes` y capturar el resumen diario opcional en `Arqueo y cierre` con validación previa de `N° de ventas` cuando exista costo fijo `> $0`. Cada cierre guarda su instantánea inmutable en `state.days[k].pointSummary` (sin inyectar la clave en días antiguos que no la tenían durante `migrateState`) y alimenta `Reportes` y la exportación `.xlsx` sin alterar jamás el `Efectivo esperado` físico en caja.

## 2. Verificación contra la constitución
| Artículo | ¿Cumple? | Nota |
| :-- | :-- | :-- |
| I — Spec primero | ✔ | `spec.md` está en estado `aprobada`; todo diseño, archivo y tarea deriva de `RF-003.1`..`RF-003.30` y `RNF-003.1`..`RNF-003.3` |
| II — Pruebas (TDD, trazabilidad) | ✔ | Cada tarea `T1`..`T6` escribe pruebas `node --test` en rojo citando `RF-003.x`/`RNF-003.x` antes del código, verificadas con `check_traceability.py 003` |
| III — Dependencias | ✔ | Sin dependencias nuevas; HTML5/CSS3/ES2022 vanilla + Node.js/Python estándar (ADR 0001) |
| IV — Arquitectura y mínima superficie | ✔ | Reutiliza `src/icons.mjs`, `previewSalePaymentChange`, `openNestedConfirm`, `cancelSheet` y la estructura de módulos existente sin dependencias circulares |
| V — Seguridad y datos | ✔ | Validación de bordes para intercambios, tasas Point Smart 2 y respaldos JSON; todo dato dinámico escapado con `esc()` en HTML y `xmlEsc()` en `.xlsx`; mapas `Object.create(null)` |
| VI — Contenido externo | ✔ | Todo dato proveniente de respaldos JSON (`pointSubtypes`, `pointSummary`) se valida y sanitiza en `migrateState` antes de integrarse |
| VII — Reglas propias | ✔ | Montos y comisiones redondeados a CLP enteros, compatibilidad retroactiva `cajaFeria.v1`, `Efectivo esperado` intacto, anuladas sin acciones y exclusión de ítems ocultos (`active = false`) |

## 3. Dependencias nuevas
Sin dependencias nuevas (100 % HTML5/CSS3/ES2022 vanilla + Node.js/Python estándar según [ADR 0001](../../docs/decisiones/0001-pwa-estatica-sin-dependencias.md) y Constitución Art. III).

## 4. Archivos
| Archivo | Acción | Responsabilidad |
| :-- | :-- | :-- |
| `src/pos-domain.mjs` | modificar | Funciones puras de intercambio equivalente (`computeMaxSwappableUnits`, `listEquivalentCandidates`, `applyDraftLineSwap`, `previewSaleModification`, `applySaleModification`) y dominio Point Smart 2 (`DEFAULT_POINT_SUBTYPES`, `createDefaultPointSubtypes`, `normalizeStoredPointSubtypes`, `validatePointSubtypesInput`, `calculatePointSubtypeFee`, `buildCloseDayPointRows`, `evaluatePointSummaryDraft`, `sanitizeStoredPointSummary`, `summarizePointForDays`, extensión de `createInitialState` y `migrateState`) |
| `src/pos-sheets.mjs` | modificar | Extender `createPaymentEditSheet` y `selectPaymentEditMethod` al panel unificado con borrador de líneas (`openOrderLineSwap`, `closeOrderLineSwap`, `selectOrderSwapCandidate`, `setOrderSwapQty`, `commitOrderLineSwap`) y controlador puro de cierre con precedencia Point Smart 2 (`createCloseDaySheet`, `updateCloseDayPointRow`, `validateCloseDaySubmission`) |
| `styles.css` | modificar | Fila única horizontal sin salto en `.order-actions` (`.btn-deliver-main` flexible + `.btn-icon-only` `44 × 44 px`), estilos del selector integrado de intercambio equivalente y filas/resumen de Point Smart 2 en `Ajustes` y `Arqueo y cierre` sin desbordamiento en `390 × 844 px` |
| `index.html` | modificar | Renderizar fila compacta con `aria-label` en `Pedidos`, botón de modificación en `Venta registrada`, panel unificado en `case 'edit-payment'`, subtipos Point Smart 2 en `Ajustes`, sección Point Smart 2 en `Arqueo y cierre`, precarga al reabrir día y métricas `Comisión Point Smart 2`, `Abono neto MP` y `Ganancia real` en `Reportes` y `.xlsx` |
| `sw.js` | modificar | Subir versión de caché offline de `caja-feria-v4` a `caja-feria-v5` |
| `docs/ARQUITECTURA.md` | modificar | Documentar `pointSubtypes` y `day.pointSummary` en `cajaFeria.v1`, nuevas responsabilidades modulares y versión de caché `caja-feria-v5` |
| `tests/pos-domain.test.mjs` | modificar | Pruebas unitarias TDD de intercambio equivalente (incluyendo ingredientes compartidos y stock negativo), subtipos Point Smart 2, fórmula de comisión con/sin IVA y costo fijo, reapertura y agregación de ganancia real |
| `tests/pos-sheets.test.mjs` | modificar | Pruebas unitarias TDD del panel unificado de modificación (pago + líneas, cancelar/confirmar y retorno contextual) y precedencia de validación en `Arqueo y cierre` con preservación en confirmación anidada |
| `tests/styles.test.mjs` | modificar | Pruebas estáticas de contratos CSS para `.order-actions` en una sola fila (`flex-wrap: nowrap`), botones `.btn-icon-only` `>= 44 × 44 px` y controles de intercambio/Point Smart 2 |
| `tests/ui-integration.test.mjs` | modificar | Pruebas de integración sobre `index.html` verificando fila compacta con `aria-label`, panel unificado, controles `data-raw-num="1"` en Point Smart 2, `Ganancia real` en reportes/planillas y escape `esc()` |
| `tests/sw-assets.test.mjs` | modificar | Verificar actualización de `CACHE` a `caja-feria-v5` y cobertura local de `ASSETS` |

## 5. Modelo de datos
Extensión retrocompatible sobre el objeto persistido en `localStorage` (`cajaFeria.v1`):
- `state.pointSubtypes`: arreglo de `1..8` objetos `{ id: string, name: string, ratePct: number, fixedFee: number, plusVat: boolean }`.
  - Por defecto en `createInitialState()` (con IDs fijos para no alterar el generador `uidFn` en pruebas previas):
    1. `{ id: 'debit', name: 'Débito', ratePct: 0, fixedFee: 0, plusVat: false }`
    2. `{ id: 'credit', name: 'Crédito', ratePct: 0, fixedFee: 0, plusVat: false }`
    3. `{ id: 'prepaid', name: 'Prepago / QR', ratePct: 0, fixedFee: 0, plusVat: false }`
  - En `migrateState()`: normalizado mediante `normalizeStoredPointSubtypes(src.pointSubtypes)` (si falta, está vacío o es inválido, vuelve a los 3 subtipos por defecto). `state.settings` permanece intacto como `{ eventName, theme }`.
- `state.days[key].pointSummary` (opcional en días cerrados):
  - Solo se crea al cerrar el día cuando se guarda la instantánea (`{ declaredTotal: number, totalFee: number, netPayout: number, appCardTotalAtClose: number, lines: Array<{ subtypeId: string, name: string, ratePct: number, fixedFee: number, plusVat: boolean, amount: number, txCount: number, fee: number }> }`).
  - En `migrateState()`: si `cleanDay.pointSummary === undefined`, **se omite la propiedad** para mantener igualdad exacta de objetos en migración de respaldos v1; si está presente, se sanitiza con `sanitizeStoredPointSummary` (o se descarta si es inválida).
- Estado efímero de paneles en `ui.sheet`:
  - `edit-payment` (evolucionado): `{ kind: 'edit-payment', saleId, num, currentMethod, selectedMethod, preview, originalLines, draftLines, activeLineIndex: number | null, selectedCandidateKey: string | null, selectedQty: number, previousSheet }`.
  - `close-day-form`: `{ kind: 'close-day-form', dayKey, countedRaw, pointRows: Array<CloseDayPointRow>, previousSheet: null }`.

## 6. Contratos
- **`src/pos-domain.mjs`**:
  - `DEFAULT_POINT_SUBTYPES` (congelado), `MAX_POINT_SUBTYPES = 8`, `MAX_POINT_SUBTYPE_NAME_LENGTH = 30`, `MAX_POINT_FIXED_FEE = 999999`.
  - `createDefaultPointSubtypes(): Array<PointSubtype>`
  - `computeMaxSwappableUnits({ sourceLine, candidate, draftLines, originalLines, dayRemainingByProduct, combos = [] }): number`
  - `listEquivalentCandidates({ sourceLine, draftLines, originalLines, products = [], combos = [], dayRemainingByProduct = {} }): Array<EquivalentCandidate>`
  - `applyDraftLineSwap({ draftLines, lineIndex, candidate, qty = 1, originalLines, dayRemainingByProduct = {}, combos = [] }): { ok: true, lines: Array<object> } | { ok: false, error: string }`
  - `previewSaleModification(sale, { nextMethod, nextLines } = {}): { ok: true, unchanged: boolean, linesChanged: boolean, paymentChanged: boolean, clearsDiscountWarning: boolean, previousDiscount: number, nextSale: object } | { ok: false, error: string }` (si `nextLines === undefined` o `!Array.isArray(sale.lines)`, omite la comprobación de suma de líneas y delega directamente el pago en `previewSalePaymentChange`)
  - `applySaleModification(sales, saleId, { nextMethod, nextLines } = {}): { ok: true, sale: object, sales: Array<object> } | { ok: false, error: string, sales: Array<object> }`
  - `validatePointSubtypesInput(rawList, uidFn?): { ok: true, subtypes: Array<PointSubtype> } | { ok: false, error: string }`
  - `normalizeStoredPointSubtypes(raw): Array<PointSubtype>`
  - `calculatePointSubtypeFee({ amount, txCount = 0, ratePct = 0, fixedFee = 0, plusVat = false }): number`
  - `buildCloseDayPointRows(configuredSubtypes, previousPointSummary = null): Array<CloseDayPointRow>`
  - `evaluatePointSummaryDraft(rows, appCardTotal = 0): { ok: true, declaredTotal: number, totalFee: number, netPayout: number, cardDiff: number, hasCardMismatch: boolean, rows: Array<object>, snapshot: object } | { ok: false, error: string, missingTxSubtypeName: string }`
  - `sanitizeStoredPointSummary(raw): object | null`
  - `summarizePointForDays(daysMap, dayKeys = null): { pointDeclared: number, pointFee: number, pointNetPayout: number }` (agrega `d.pointSummary` sanitizado siempre que exista en `d`, incluso si `d.closed` es `false` temporalmente por reapertura)
- **`src/pos-sheets.mjs`** (importa helpers desde `./pos-domain.mjs`, sin ciclos):
  - Conserva `createPaymentEditSheet(sale, previousSheet = null)`, `selectPaymentEditMethod(sheet, sale, nextMethod)` y `resolvePaymentEditReturn(sheet, updatedSale = null)`, añadiendo soporte de borrador de líneas en `edit-payment`: cuando `sale.lines` está ausente (compatibilidad con tests legacy de Spec 002), `originalLines` y `draftLines` quedan en `[]`; `selectPaymentEditMethod` evalúa `previewSaleModification(sale, { nextMethod, nextLines: Array.isArray(sale?.lines) ? sheet.draftLines : undefined })` para no descartar líneas ya editadas en el borrador.
  - `openOrderLineSwap(sheet, lineIndex): object` — selecciona una línea para reemplazo y reinicia `selectedCandidateKey = null`, `selectedQty = 1`.
  - `closeOrderLineSwap(sheet): object` — vuelve a la lista de líneas del pedido sin alterar `draftLines`.
  - `selectOrderSwapCandidate(sheet, candidateKey, maxSwappable): object` — preselecciona candidato disponible con `selectedQty = 1` (o aplica directo si la línea origen tiene `qty === 1` desde el controlador/acción).
  - `setOrderSwapQty(sheet, qty, maxSwappable): object` — acota la cantidad entera en `1..maxSwappable`.
  - `commitOrderLineSwap(sheet, params): { ok: true, sheet: object } | { ok: false, error: string }` — ejecuta `applyDraftLineSwap`, actualiza `draftLines`, recalcula `preview` con `previewSaleModification` y cierra el subselector.
  - `createCloseDaySheet({ dayKey, configuredSubtypes, previousPointSummary = null, countedRaw = '' }): object`
  - `updateCloseDayPointRow(sheet, index, patch): object` — actualiza `amountRaw` o `txCountRaw` de una fila en `pointRows`.
  - `validateCloseDaySubmission(sheet, appCardTotal): { ok: true, needsConfirmNoCount: boolean, evaluation: object } | { ok: false, error: string }` — valida primero `evaluatePointSummaryDraft` (`RF-003.24`) antes de comprobar si falta el efectivo contado (`RF-003.25`).

## 7. Lógica central
1. **Disponibilidad en intercambios con ingredientes compartidos (`computeMaxSwappableUnits`):**
   - Expandir el consumo por `1` unidad de `sourceLine` (`sourcePerUnit`) y `1` unidad de `candidate` (`candPerUnit`) en mapas con `Object.create(null)`.
   - Calcular `origUnits` (de `originalLines`) y `draftUnits` (de `draftLines`) por `productId`.
   - Para cada ingrediente controlado `pid` de `candPerUnit` (`dayRemainingByProduct[pid]` numérico finito):
     - `freeInDraft = Math.floor(Number(dayRemainingByProduct[pid])) + (origUnits[pid] || 0) - (draftUnits[pid] || 0)`.
     - Al intercambiar `k` unidades (`1 <= k <= sourceQty`), el stock resultante es `freeInDraft + k * ((sourcePerUnit[pid] || 0) - candPerUnit[pid])`.
     - Si `candPerUnit[pid] <= (sourcePerUnit[pid] || 0)`: exigir `freeInDraft + ((sourcePerUnit[pid] || 0) - candPerUnit[pid]) >= 0` para `k = 1` (si el stock del día es negativo y ni liberando la línea queda `>= 0`, retorna `0`).
     - Si `candPerUnit[pid] > (sourcePerUnit[pid] || 0)`: `netNeed = candPerUnit[pid] - (sourcePerUnit[pid] || 0)`; si `freeInDraft <= 0`, retorna `0`; si no, `maxK = Math.min(maxK, Math.floor(freeInDraft / netNeed))`.
2. **Consolidación de líneas e integridad contable (`applyDraftLineSwap`, `previewSaleModification`):**
   - Al intercambiar `qty` unidades de `lineIndex` hacia `candidate`: descuenta `qty` de `lines[lineIndex]` (la elimina si queda en `0`). Busca una línea coincidente (`type`, `refId`, `unitPrice` y misma receta normalizada si es `combo`): si existe suma `qty`, si no agrega `{ type, refId, name, unitPrice, qty, ...(items ? { items } : {}) }`.
   - Al guardar (`applySaleModification`): si `nextLines` se provee y `Array.isArray(sale.lines)`, exige que `sum(unitPrice * qty)` de `nextLines` sea exactamente igual a `roundClp(sale.subtotal)` (impidiendo alterar totales fuera de cortesía) y aplica `previewSalePaymentChange` sobre el medio de pago elegido de manera atómica; si `nextLines === undefined` (solo cambio de medio de pago o ventas legacy sin `lines`), delega en `previewSalePaymentChange` conservando compatibilidad exacta con `Spec 002`. En `index.html`, el manejador `pe-save` invoca `applySalePaymentChange` cuando no hubo cambios en las líneas y `applySaleModification` cuando `preview.linesChanged` es `true`.
3. **Cálculo de comisiones Point Smart 2 y precedencia de cierre (`calculatePointSubtypeFee`, `evaluatePointSummaryDraft`, `validateCloseDaySubmission`):**
   - Si `amount <= 0`: comisión `$0`. Si `amount > 0`: `Math.round(((amount * (ratePct / 100)) + (fixedFee * txCount)) * (plusVat ? 1.19 : 1))`.
   - Si `fixedFee > 0 && amount > 0 && txCount < 1`: rechaza el cierre con aviso explícito *antes* de evaluar `needsConfirmNoCount`.
   - Si todos los montos son `0` o vacíos: `declaredTotal = 0`, `totalFee = 0`, `netPayout = 0`, cierre válido.
   - Si `declaredTotal > 0 && declaredTotal !== appCardTotal`: `hasCardMismatch = true` con `cardDiff = declaredTotal - appCardTotal` (aviso informativo sin bloquear cierre).
   - Al cerrar (`finalizeCloseDay` en `index.html`): guarda `d.pointSummary = evaluation.snapshot`, mantiene intacto `d.expectedAtClose = expectedCash(k)` y en `summarize` / `reportSheets` usa `summarizePointForDays` (que conserva la instantánea previa de un día reabierto hasta que vuelva a cerrarse) para calcular `realProfit = net - expenses - pointFee` (reemplazando la etiqueta `Ganancia` por `Ganancia real`). Al reabrir (`do-open-day`), preserva `d.pointSummary` existente sin sobrescribirlo.
   - En `Ajustes` y `Arqueo y cierre`: todos los campos numéricos de porcentaje, costo fijo, cantidad de reemplazo, monto Point y N° de ventas que requieran entrada sin `$` automático o con formato propio usan `data-raw-num="1"` o el formateador CLP explícito sin romper el listener global de `index.html`.

## 8. Estrategia de pruebas
| Requisito | Tipo de prueba | Archivo de test |
| :-- | :-- | :-- |
| RF-003.1 | estática CSS + integración estática | `tests/styles.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.2 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.3 | unitaria + integración estática | `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.4 | integración estática | `tests/ui-integration.test.mjs` |
| RF-003.5 | integración estática | `tests/ui-integration.test.mjs` |
| RF-003.6 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.7 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.8 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.9 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.10 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.11 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.12 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.13 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.14 | unitaria + integración estática + offline | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs`, `tests/sw-assets.test.mjs` |
| RF-003.15 | unitaria + integración estática | `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.16 | unitaria + integración estática | `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.17 | unitaria + verificación offline | `tests/pos-domain.test.mjs`, `tests/sw-assets.test.mjs` |
| RF-003.18 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.19 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.20 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.21 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.22 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.23 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.24 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.25 | unitaria + integración estática | `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.26 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.27 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.28 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.29 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-003.30 | unitaria + integración estática + offline | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs`, `tests/sw-assets.test.mjs` |
| RNF-003.1 | integración estática | `tests/ui-integration.test.mjs` |
| RNF-003.2 | manual (Playwright WebKit `390 × 844 px` comprobando fila única `.order-actions` sin salto ni desbordamiento, áreas táctiles `>= 44 × 44 px` e inputs `>= 16 px` en `Pedidos`, panel unificado, `Ajustes` y `Arqueo y cierre`) + estática CSS | `tests/styles.test.mjs` |
| RNF-003.3 | unitaria + integración estática + offline | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs`, `tests/sw-assets.test.mjs` |

## 9. Riesgos y seguridad
- **Autoformateo global de `<input inputmode="numeric">` en `index.html`:** el listener global formatea con `fmt()` salvo los selectores excluidos. Por ello, los campos de porcentaje (`ratePct`), costo fijo (`fixedFee` en `Ajustes` para no descartar `-` o `.` antes de validar `RF-003.19`), N° de ventas Point (`txCount`), cantidad a intercambiar (`swap-qty`) y cualquier entrada no monetaria llevarán `data-raw-num="1"`, mientras los montos CLP por subtipo usarán formateo CLP sin interferir con el cálculo en tiempo real.
- **Compatibilidad de tests de `Spec 001` y `Spec 002`:**
  - `tests/icons.test.mjs` valida el conjunto exacto de claves de `ICONS`: no agregar ni renombrar claves en `src/icons.mjs`.
  - `tests/pos-domain.test.mjs` verifica `deepEqual` sobre `state.settings` y `migrated.days`: almacenar `pointSubtypes` en raíz de `state` y no inyectar `pointSummary` en días antiguos que no lo posean.
  - `tests/ui-integration.test.mjs` (`RF-002.1..RF-002.11`) verifica `html.includes('applySalePaymentChange')`: `pe-save` en `index.html` conserva la llamada a `applySalePaymentChange` cuando solo cambia el medio de pago y usa `applySaleModification` cuando además cambiaron líneas.
  - `tests/pos-sheets.test.mjs` (`RF-002.4`, `RF-002.11`) prueba objetos `sale` sin `sale.lines`: `createPaymentEditSheet` y `selectPaymentEditMethod` toleran `sale.lines === undefined` y preservan `sheet.draftLines` cuando sí existen líneas.
  - `tests/styles.test.mjs` (`RF-002.28`, `RF-002.29`) verificaba `.order-actions { flex-wrap: wrap }`: en `T4` se actualizará explícitamente ese contrato CSS a `flex-wrap: nowrap` conforme a `RF-003.1`.
- **Inyección HTML/XML:** escapar nombres de subtipos Point Smart 2 y líneas de productos/combos con `esc()` al renderizar `innerHTML` y con `xmlEsc()` al construir las hojas de `.xlsx`.
- **Caché PWA instalada en iPhone:** incrementar `CACHE` en `sw.js` de `caja-feria-v4` a `caja-feria-v5` para propagar los cambios en producción.

## 10. Condiciones de replanificación y límites de paralelismo (Orchestrator)
- **Superficie permitida:** únicamente los 11 archivos declarados en la sección 4.
- **Paralelismo `(P)`:** permitido únicamente entre `T3` (`src/pos-sheets.mjs`, `tests/pos-sheets.test.mjs`) y `T4` (`styles.css`, `tests/styles.test.mjs`), cuyos archivos y estado son estrictamente disjuntos una vez completadas `T1` y `T2`.
- **Devolver control a `/planificar` si:**
  - completar una tarea requiere tocar un archivo fuera de la sección 4;
  - hace falta agregar dependencias o modificar las firmas públicas de la sección 6;
  - `revisor-sdd` emite `REPLANIFICAR` o dos tareas `(P)` entran en conflicto;
  - una tarea falla 2 intentos consecutivos sin reducir la causa raíz.
- **Devolver control a `/especificar` si:** algún requisito de `spec.md` resulta ambiguo, inviable o contradice `docs/CONSTITUCION.md`.

## 11. Decisiones
- **Evolucionar `edit-payment` en lugar de duplicar paneles:** mantener `kind: 'edit-payment'` y `data-a="edit-payment"` dentro del panel unificado evita fragmentar la UI y conserva intacta la compatibilidad con los flujos y tests de la Spec 002.
- **`state.pointSubtypes` en la raíz del estado y `day.pointSummary` bajo demanda:** sigue el patrón de `lowStockThreshold` y evita alterar `state.settings` o los objetos `day` históricos que no tuvieron cierre con Point Smart 2.
- **Reutilizar los íconos existentes en `src/icons.mjs`:** `edit` y `trash` ya cumplen trazo continuo sin emojis y mantienen estable el contrato de `tests/icons.test.mjs`.
