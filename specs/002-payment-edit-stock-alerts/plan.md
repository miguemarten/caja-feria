# Plan 002 — Cambio de medio de pago y alertas visuales de stock

- Spec: [spec.md](spec.md)
- Estado: aprobado
- Actualizado: 2026-12-16

## 1. Enfoque
Para habilitar la edición rápida del medio de pago en ventas confirmadas y el sistema de alertas visuales de stock bajo y agotado manteniendo **cero dependencias externas**, se extenderán de forma incremental los módulos ES nativos existentes (`src/pos-domain.mjs` y `src/pos-sheets.mjs`), la hoja de estilos (`styles.css`) y la shell PWA (`index.html`), manteniendo la arquitectura modular definida en la Spec 001 y el [ADR 0001](../../docs/decisiones/0001-pwa-estatica-sin-dependencias.md).

Se reutiliza el núcleo contable, de stock y de exportación ya validado en `index.html` (`summarize`, `expectedCash`, `soldUnits`, `cartUnits`, `remaining`, `reportSheets`, `esc`, `xmlEsc`, `openNestedConfirm`, `cancelSheet`): al actualizar una venta dentro de `state.sales` con una función pura de dominio, todos los cálculos derivados (ventas netas en `#daychip`, efectivo esperado y desgloses en `Caja` y arqueo, métricas de `Reportes` y hojas de `.xlsx`) se recalculan automáticamente en cada renderizado y exportación sin duplicar fórmulas.

Para preservar al 100 % la compatibilidad con los contratos y pruebas vigentes de la Spec 001 (`DEFAULT_SETTINGS`, `state.settings` con `{ eventName, theme }` y `getTileState`), el umbral general de stock bajo (`lowStockThreshold`, por defecto `5`) se almacena en la raíz de `state` —análogo a `lastBackup`— y los cálculos de alertas visuales se exponen como funciones puras independientes para productos, combos y `Stock del día` en `Caja`.

## 2. Verificación contra la constitución
| Artículo | ¿Cumple? | Nota |
| :-- | :-- | :-- |
| I — Spec primero | ✔ | `spec.md` está en estado `aprobada`; todo diseño, archivo y tarea aquí deriva directamente de `RF-002.1`..`RF-002.29` y `RNF-002.1`..`RNF-002.3` |
| II — Pruebas (TDD, trazabilidad) | ✔ | Cada tarea `T1`..`T6` escribe primero pruebas `node --test` citando IDs `RF-002.x`/`RNF-002.x`, verificadas con `check_traceability.py 002` sin debilitar ningún test previo |
| III — Dependencias | ✔ | Sin dependencias nuevas; 100 % HTML5/CSS3/ES2022 vanilla + Node.js/Python estándar (ADR 0001) |
| IV — Arquitectura y mínima superficie | ✔ | Grafo acíclico: `index.html` → `src/pos-sheets.mjs` → `src/pos-domain.mjs`; estilos aislados en `styles.css` y caché offline en `sw.js` |
| V — Seguridad y datos | ✔ | Validación estricta en el borde para umbral (`0..999`) y transiciones de medio de pago; escape obligatorio con `esc()`/`xmlEsc()`, cero secretos y cero peticiones externas |
| VI — Contenido externo | ✔ | Los valores provenientes de respaldos JSON se normalizan con límites seguros (`normalizeStoredLowStockThreshold`) antes de integrarse a `state` |
| VII — Reglas propias | ✔ | Montos CLP enteros, compatibilidad retroactiva de `cajaFeria.v1`, cortesías (`total = 0`, `courtesyValue = subtotal`), exclusión de anuladas, arqueo intacto y actualización de caché PWA a `caja-feria-v4` |

## 3. Dependencias nuevas
Sin dependencias nuevas (100 % HTML5/CSS3/ES2022 vanilla + Node.js/Python estándar según [ADR 0001](../../docs/decisiones/0001-pwa-estatica-sin-dependencias.md) y Constitución Art. III).

## 4. Archivos
| Archivo | Acción | Responsabilidad |
| :-- | :-- | :-- |
| `src/pos-domain.mjs` | modificar | Funciones puras de cambio de medio de pago (`PAYMENT_METHODS`, `previewSalePaymentChange`, `applySalePaymentChange`), umbral de stock bajo (`DEFAULT_LOW_STOCK_THRESHOLD`, `MAX_LOW_STOCK_THRESHOLD`, `normalizeStoredLowStockThreshold`, `parseLowStockThresholdInput`, extensión de `createInitialState` y `migrateState`) y cálculo de alertas de stock (`formatLowStockBadge`, `getProductTileStockAlert`, `getComboTileStockAlert`, `getCashDayStockAlert`) |
| `src/pos-sheets.mjs` | modificar | Controlador puro del panel deslizable de cambio de medio de pago (`createPaymentEditSheet`, `selectPaymentEditMethod`, `resolvePaymentEditReturn`) con retorno a `Venta registrada` o cierre hacia `Pedidos` |
| `styles.css` | modificar | Estilos de alto contraste para tarjetas y chapas de pocas unidades (ámbar), agotadas (rojo) y tope en pedido (`"0 más · en pedido"`), indicadores en `Stock del día` (`Caja`) y botonera envolvente (`.order-actions`) sin desbordamiento en `390 × 844 px` |
| `index.html` | modificar | Integrar botón y panel de cambio de medio de pago en `Pedidos` y `Venta registrada`, control de umbral en `Ajustes` (`data-raw-num="1"`) y chapas/estados visuales de stock en productos, combos y `Stock del día` |
| `sw.js` | modificar | Subir versión de caché offline de `caja-feria-v3` a `caja-feria-v4` |
| `docs/ARQUITECTURA.md` | modificar | Documentar `lowStockThreshold` en el esquema `cajaFeria.v1`, nuevas responsabilidades de dominio/paneles y versión de caché `caja-feria-v4` |
| `tests/pos-domain.test.mjs` | modificar | Pruebas unitarias TDD de cambio de medio de pago, umbral/migración/reset y cálculo de alertas de stock en productos, combos y `Caja` |
| `tests/pos-sheets.test.mjs` | modificar | Pruebas unitarias TDD del panel integrado de cambio de medio de pago, rechazo de ventas anuladas y retorno contextual (`Venta registrada` vs `Pedidos`) |
| `tests/styles.test.mjs` | modificar | Pruebas estáticas de contratos CSS para estados cromáticos de stock bajo/agotado y botonera adaptable preservando los contratos de `Spec 001` |
| `tests/ui-integration.test.mjs` | modificar | Pruebas de integración sobre `index.html` verificando acciones `data-a`, escape `esc()`, campo `data-raw-num` de umbral, recálculo de pago y renderizado de chapas de stock |
| `tests/sw-assets.test.mjs` | modificar | Verificar versión de caché `caja-feria-v4` y cobertura completa de `ASSETS` |

## 5. Modelo de datos
Extensión retrocompatible sobre el objeto persistido en `localStorage` (`cajaFeria.v1`):
- `state.lowStockThreshold: number`: entero en `0..999` (valor por defecto `5`; `0` desactiva la alerta de pocas unidades manteniendo la alerta de agotado). `state.settings` permanece estrictamente como `{ eventName: string, theme: string }` para compatibilidad exacta con `Spec 001`.
  - En `createInitialState()`: incluye `lowStockThreshold: 5`.
  - En `migrateState()`: normaliza `src.lowStockThreshold` con `normalizeStoredLowStockThreshold` (ausente, negativo, no finito o no entero → `5`; entero `> 999` → `999`).
- `sale` en `state.sales[]`: mantiene el mismo esquema (`id, num, day, ts, lines, subtotal, discount, courtesyValue, total, method, received, change, note, status, deliveredAt, voided, voidReason, voidedAt`); las transiciones actualizan únicamente `method, discount, courtesyValue, total, received, change` conservando intactos `id, num, day, ts, lines, subtotal, note, status, deliveredAt, voided`.
- Estado efímero en memoria (`ui.sheet`): cuando se abre el selector de medio de pago usa `{ kind: 'edit-payment', saleId: string, num: number, currentMethod: string, selectedMethod: string, preview: object, previousSheet: object | null }`.

## 6. Contratos
- **`src/pos-domain.mjs`**:
  - `PAYMENT_METHODS = Object.freeze(['cash', 'transfer', 'card', 'courtesy'])`
  - `DEFAULT_LOW_STOCK_THRESHOLD = 5`
  - `MAX_LOW_STOCK_THRESHOLD = 999`
  - `previewSalePaymentChange(sale, nextMethod): { ok: true, unchanged: boolean, clearsDiscountWarning: boolean, previousDiscount: number, nextSale: object } | { ok: false, error: string }`
    - Rechaza con `{ ok: false, error }` si `!sale || typeof sale !== 'object'`, si `sale.voided === true` o si `!PAYMENT_METHODS.includes(nextMethod)`.
    - Devuelve el objeto `nextSale` resultante sin mutar `sale` junto con `unchanged` (`safeCurrent === nextMethod`) y `clearsDiscountWarning` (`safeCurrent !== 'courtesy' && nextMethod === 'courtesy' && roundClp(sale.discount) > 0`).
  - `applySalePaymentChange(sales, saleId, nextMethod): { ok: true, sale: object, sales: Array<object> } | { ok: false, error: string, sales: Array<object> }`
    - Busca `saleId` en `sales`, valida con `previewSalePaymentChange` y devuelve copia inmutable del arreglo con la venta actualizada.
  - `normalizeStoredLowStockThreshold(raw): number`
    - Devuelve entero en `0..999`; si `raw` está ausente, no es número finito, es negativo o no es entero, devuelve `5`; si es entero `> 999`, devuelve `999`.
  - `parseLowStockThresholdInput(raw): number`
    - Aplica `trim()`; si queda vacío o no cumple `/^\d+$/`, devuelve `5`; si supera `999` (o excede entero seguro), devuelve `999`; en otro caso devuelve el entero `0..999`.
  - `formatLowStockBadge(units): string`
    - Devuelve `'¡Queda 1!'` cuando `units === 1` y `` `¡Quedan ${units}!` `` cuando `units > 1` (o `''` si `units < 1`).
  - `getProductTileStockAlert({ dayRemaining, inCartUnits = 0, cartQty = 0, threshold = DEFAULT_LOW_STOCK_THRESHOLD }): { level: 'untracked' | 'exhausted' | 'in-order-max' | 'low' | 'normal', badgeText: string, neutralText: string, available?: number, canDecrement: boolean }`
  - `getComboTileStockAlert({ items, dayRemainingByProduct, inCartUnitsByProduct = {}, cartQty = 0, threshold = DEFAULT_LOW_STOCK_THRESHOLD }): { level: 'untracked' | 'exhausted' | 'in-order-max' | 'low' | 'normal', badgeText: string, available?: number, canDecrement: boolean }`
  - `getCashDayStockAlert(dayRemaining, threshold = DEFAULT_LOW_STOCK_THRESHOLD): { level: 'untracked' | 'exhausted' | 'low' | 'normal', badgeText: string }`
- **`src/pos-sheets.mjs`** (importa `PAYMENT_METHODS` y `previewSalePaymentChange` desde `./pos-domain.mjs`):
  - `createPaymentEditSheet(sale, previousSheet = null): object | null`
    - Devuelve `null` si `!sale || sale.voided`; en caso contrario construye `{ kind: 'edit-payment', saleId: sale.id, num: sale.num, currentMethod, selectedMethod: currentMethod, preview, previousSheet }`.
  - `selectPaymentEditMethod(sheet, sale, nextMethod): object`
    - Recalcula `preview = previewSalePaymentChange(sale, nextMethod)`; si `preview.ok` devuelve nuevo descriptor con `selectedMethod: nextMethod` y `preview`, y si falla conserva `sheet`.
  - `resolvePaymentEditReturn(sheet, updatedSale = null): object | null`
    - Al confirmar (`updatedSale !== null`): si `sheet?.previousSheet?.kind === 'sale-success'`, devuelve `{ ...sheet.previousSheet, sale: updatedSale }`; si vino de `Pedidos` (`previousSheet === null`), devuelve `null` para cerrar el panel.
    - Al cancelar (`updatedSale === null`): delega en `cancelSheet(sheet)` (regresa a `sale-success` intacto o devuelve `null`).

## 7. Lógica central
1. **Matriz de transiciones de medio de pago (`previewSalePaymentChange`):**
   - Calcular `currentMethod` seguro (`PAYMENT_METHODS.includes(sale.method) ? sale.method : 'cash'`), `subtotal = roundClp(sale.subtotal)` y `prevDiscount = Math.min(subtotal, roundClp(sale.discount))`.
   - **Mismo medio (`nextMethod === currentMethod`):** devuelve copia intacta de `sale` (`unchanged: true`), preservando exactamente `received` y `change` originales si ya era `cash`.
   - **Hacia `courtesy`:** `method: 'courtesy'`, `discount: 0`, `courtesyValue: subtotal`, `total: 0`, `received: null`, `change: null`. Si `prevDiscount > 0`, activa `clearsDiscountWarning: true`.
   - **Desde `courtesy` hacia medio pagado (`cash` | `transfer` | `card`):** `courtesyValue: 0`, `discount: 0`, `total: subtotal`; si `nextMethod === 'cash'`, `received: subtotal, change: 0`; si es `transfer` o `card`, `received: null, change: null`.
   - **Entre medios pagados (`cash`, `transfer`, `card`) con cambio de medio:** conserva `discount: prevDiscount` y `total = Math.max(0, subtotal - prevDiscount)`; si `nextMethod === 'cash'`, fija `received: total, change: 0` (pago exacto); si `nextMethod === 'transfer' | 'card'`, fija `received: null, change: null`.
2. **Clasificación de alertas de stock en productos y `Caja`:**
   - Si `dayRemaining === null || dayRemaining === undefined` → `level: 'untracked'`, sin chapa ni indicador.
   - Si `dayRemaining <= 0` → `level: 'exhausted'`, `badgeText: 'AGOTADO'` (rojo).
   - En `Caja` (`getCashDayStockAlert`): si `dayRemaining > 0 && threshold >= 1 && dayRemaining <= threshold` → `level: 'low'`, `badgeText: 'Stock bajo'` (ámbar); en otro caso `level: 'normal'`.
   - En `Vender` (`getProductTileStockAlert`): calcular `available = dayRemaining - inCartUnits`.
     - Si `available <= 0` (con `dayRemaining > 0`) → `level: 'in-order-max'`, `badgeText: '0 más · en pedido'`, `canDecrement: cartQty > 0`.
     - Si `threshold >= 1 && available >= 1 && available <= threshold` → `level: 'low'`, `badgeText: formatLowStockBadge(available)` (ámbar).
     - Si `available > threshold` (o `threshold === 0 && available >= 1`) → `level: 'normal'`, `neutralText: 'Quedan ' + available`.
3. **Cálculo de cuello de botella para combos (`getComboTileStockAlert`):**
   - Agrupar cantidades requeridas por `productId` sumando `qty` de cada línea válida en `items` (para soportar ingredientes repetidos).
   - Filtrar ingredientes que tienen stock controlado (`dayRemainingByProduct[pid] !== null && !== undefined`). Si no hay ninguno → `level: 'untracked'`, sin chapa.
   - Para cada ingrediente controlado:
     - `dayCombos = Math.floor(Math.max(0, dayRem) / reqQty)`
     - `availCombos = Math.floor(Math.max(0, dayRem - inCart) / reqQty)`
   - Tomar `minDayCombos = Math.min(...)` y `minAvailCombos = Math.min(...)`:
     - Si `minDayCombos <= 0` → `level: 'exhausted'`, `badgeText: 'AGOTADO'`.
     - Si `minAvailCombos <= 0` → `level: 'in-order-max'`, `badgeText: '0 más · en pedido'`, `canDecrement: cartQty > 0`.
     - Si `threshold >= 1 && minAvailCombos <= threshold` → `level: 'low'`, `badgeText: formatLowStockBadge(minAvailCombos)`.
     - Si supera el umbral (o `threshold === 0`) → `level: 'normal'`, `badgeText: ''` (se muestra únicamente la composición habitual).

## 8. Estrategia de pruebas
| Requisito | Tipo de prueba | Archivo de test |
| :-- | :-- | :-- |
| RF-002.1 | integración estática | `tests/ui-integration.test.mjs` |
| RF-002.2 | integración estática | `tests/ui-integration.test.mjs` |
| RF-002.3 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.4 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.5 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.6 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.7 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.8 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.9 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.10 | integración estática + verificación offline | `tests/ui-integration.test.mjs`, `tests/sw-assets.test.mjs` |
| RF-002.11 | unitaria + integración estática | `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.12 | unitaria + verificación offline | `tests/pos-domain.test.mjs`, `tests/sw-assets.test.mjs` |
| RF-002.13 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.14 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.15 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.16 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.17 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.18 | unitaria + estática CSS + integración estática | `tests/pos-domain.test.mjs`, `tests/styles.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.19 | unitaria + estática CSS + integración estática | `tests/pos-domain.test.mjs`, `tests/styles.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.20 | unitaria + estática CSS + integración estática | `tests/pos-domain.test.mjs`, `tests/styles.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.21 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.22 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.23 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.24 | unitaria + estática CSS + integración estática | `tests/pos-domain.test.mjs`, `tests/styles.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.25 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.26 | unitaria + estática CSS + integración estática | `tests/pos-domain.test.mjs`, `tests/styles.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.27 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.28 | unitaria + estática CSS + integración estática | `tests/pos-domain.test.mjs`, `tests/styles.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-002.29 | unitaria + estática CSS + integración estática | `tests/pos-domain.test.mjs`, `tests/styles.test.mjs`, `tests/ui-integration.test.mjs` |
| RNF-002.1 | unitaria + estática CSS + integración estática | `tests/pos-domain.test.mjs`, `tests/styles.test.mjs`, `tests/ui-integration.test.mjs` |
| RNF-002.2 | manual (Playwright WebKit `390 × 844 px` midiendo `>= 44 × 44 px` en botones de cambio de pago y guardar umbral, y `font-size >= 16 px` en el campo de umbral) + integración/CSS | — |
| RNF-002.3 | manual (Playwright WebKit `390 × 844 px` comprobando `scrollWidth <= clientWidth` en `Vender`, `Pedidos` y `Caja` con todos los estados de stock) + estática CSS | — |

## 9. Riesgos y seguridad
- **Trampa del autoformateo monetario (`index.html`):** el listener global `input` formatea con `$` todo `<input inputmode="numeric">` salvo excepciones explícitas. El campo `#low-stock-threshold` llevará `data-raw-num="1"` (igual que `#ns-value` en stock) para no insertar signos `$` ni puntos al editar el umbral.
- **Contraste en tarjetas agotadas vs `Spec 001`:** `tests/styles.test.mjs` exige `.tile.out .tile-main { opacity: 0.45 }` de `Spec 001`; para mantener la chapa roja `"AGOTADO"` con alto contraste sin debilitar ese test, `.tile.stock-exhausted` usará una clase dedicada (`.tile.stock-exhausted .tile-main { opacity: 1 }` o sin `.out` cuando está agotado en el día) destacando borde/fondo rojo suave y la chapa roja sólida `"AGOTADO"`, mientras `.tile.out` se reserva o armoniza para el estado bloqueado con botón `−` activo (`"0 más · en pedido"`).
- **Integridad de respaldos y escape HTML/XML:** validar `lowStockThreshold` al importar respaldos, escapar atributos `data-id` / `data-k` y textos con `esc()`, y mantener `Object.hasOwn(METHODS, ...)` en todo mapa de medios de pago.
- **Caché PWA desactualizada en iPhone:** subir `CACHE` en `sw.js` de `caja-feria-v3` a `caja-feria-v4` para forzar la actualización de `index.html`, `styles.css` y `src/*.mjs` en dispositivos ya instalados.

## 10. Condiciones de replanificación y límites de paralelismo (Orchestrator)
- **Superficie permitida:** únicamente los 11 archivos declarados en la sección 4.
- **Paralelismo `(P)`:** permitido únicamente entre `T3` (`src/pos-sheets.mjs`, `tests/pos-sheets.test.mjs`) y `T4` (`styles.css`, `tests/styles.test.mjs`), cuyos archivos y estado son estrictamente disjuntos respecto entre sí una vez completada `T1`.
- **Devolver control a `/planificar` si:**
  - completar una tarea requiere editar un archivo fuera de la sección 4;
  - hace falta añadir dependencias o modificar las firmas públicas de la sección 6;
  - `revisor-sdd` emite `REPLANIFICAR` o dos tareas `(P)` entran en conflicto;
  - una tarea falla 2 intentos consecutivos sin reducir la causa raíz.
- **Devolver control a `/especificar` si:** algún requisito de `spec.md` resulta ambiguo, inviable o contradice `docs/CONSTITUCION.md`.

## 11. Decisiones
- **`state.lowStockThreshold` en la raíz del estado:** se ubica junto a `lastBackup` en lugar de `state.settings` para conservar sin cambios el objeto `{ eventName, theme }` validado por `Spec 001` y facilitar migraciones y borrado `BORRAR`.
- **Funciones nuevas de alerta sin mutar `getTileState`:** mantener intacta la firma y objeto devuelto por `getTileState()` evita romper pruebas `assert.deepEqual` existentes de `Spec 001` y separa el comportamiento táctil del pedido de las alertas visuales de stock.
- **Grafo acíclico de módulos:** `src/pos-sheets.mjs` importa desde `src/pos-domain.mjs` (nunca al revés) para reutilizar `previewSalePaymentChange` en el selector integrado sin duplicar lógica ni crear ciclos.
