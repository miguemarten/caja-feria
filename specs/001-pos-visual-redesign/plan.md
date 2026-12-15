# Plan 001 — Rediseño visual POS, ergonomía táctil y blindaje operativo

- Spec: [spec.md](spec.md)
- Estado: aprobado
- Actualizado: 2026-12-15

## 1. Enfoque
Para modernizar la interfaz y corregir las brechas operativas manteniendo **cero dependencias externas**, la lógica nueva y refactorizada se extraerá gradualmente desde `index.html` hacia tres módulos ES nativos (`src/icons.mjs`, `src/pos-domain.mjs` y `src/pos-sheets.mjs`) y una hoja de estilos dedicada (`styles.css`), cargados con rutas relativas (`./`) para conservar la compatibilidad directa con GitHub Pages y Safari iOS en modo `standalone`.

Se reutiliza el núcleo contable y de exportación ya validado en `index.html` (`expandUnits`, `soldUnits`, `remaining`, `canAdd`, `summarize`, `expectedCash`, `buildXlsx`, `reportSheets`, `esc`, `xmlEsc`), eliminando el 100 % de emojis funcionales (incluido el prefijo interno `'🎁 '` en `summarize()` que pasará a `'Combo: '`) y el 100 % de cuadros nativos `window.prompt()` / `window.confirm()`, sustituidos por paneles deslizables integrados con entrada numérica y pila de retorno de un nivel.

Las pruebas automatizadas se escribirán con `node:test`, `node:assert/strict` y `node:fs` en `tests/*.test.mjs` para ejecutarse con `node --test` en local y en CI sin paquetes npm, complementadas con verificación en navegador real (Playwright WebKit en `390 × 844 px`) para los requisitos `[manual]` `RNF-001.3` y `RNF-001.5`.

## 2. Verificación contra la constitución
| Artículo | ¿Cumple? | Nota |
| :-- | :-- | :-- |
| I — Spec primero | ✔ | `spec.md` está en estado `aprobada`; todo contrato aquí deriva directamente de `RF-001.1`..`RF-001.27` y `RNF-001.1`..`RNF-001.5` |
| II — Pruebas (TDD, trazabilidad) | ✔ | Cada tarea `T1`..`T7` escribe primero tests `node --test` citando IDs `RF-001.x`/`RNF-001.x`, verificados con `check_traceability.py 001` |
| III — Dependencias | ✔ | Sin dependencias nuevas; 100 % HTML/CSS/ES2022 vanilla + Node.js/Python estándar (ADR 0001) |
| IV — Arquitectura y mínima superficie | ✔ | Separación clara: `styles.css` + `index.html` (UI) · `src/pos-domain.mjs` y `src/pos-sheets.mjs` (dominio puro) · `src/icons.mjs` (catálogo SVG) · `sw.js` (caché) |
| V — Seguridad y datos | ✔ | Validación estricta de tipos al restaurar JSON (`products`/`sales` arrays, `days` mapa), escape con `esc()`/`xmlEsc()`, cero secretos y cero peticiones externas |
| VI — Contenido externo | ✔ | Archivos importados se parsean exclusivamente como datos validados con límites y tipos antes de mutar estado |
| VII — Reglas propias | ✔ | CLP enteros, compatibilidad retroactiva con `cajaFeria.v1`, cortesías/anuladas/arqueo/no-borrado intactos, offline-first actualizado en `sw.js` (`caja-feria-v2`) |

## 3. Dependencias nuevas
Sin dependencias nuevas (se conserva 100 % vanilla ES2022 + Node.js/Python estándar según [ADR 0001](../../docs/decisiones/0001-pwa-estatica-sin-dependencias.md) y Constitución Art. III).

## 4. Archivos
| Archivo | Acción | Responsabilidad |
| :-- | :-- | :-- |
| `scripts/check_syntax.py` | modificar | Extender validación `node --check` a `src/*.mjs` y `tests/*.test.mjs`, y guardar bloques `<script type="module">` como `.mjs` al validarlos |
| `src/icons.mjs` | crear | Catálogo de iconos vectoriales SVG de trazo continuo (`ICONS` e `icon()`) sin emojis ni recursos externos |
| `src/pos-domain.mjs` | crear | Lógica pura de evento/tema, migración y validación de respaldos `v1`, resta directa en tarjetas, cobro `Exacto`/denominaciones CLP, tiempo transcurrido y stock visible |
| `src/pos-sheets.mjs` | crear | Controlador y validadores puros de paneles deslizables integrados (pedido+cobro unificado, entradas numéricas, confirmaciones simples/anidadas, restauración y `BORRAR`) |
| `styles.css` | crear | Sistema visual POS moderno con 4 temas (`carmín`, `esmeralda`, `azul`, `grafito`), cifras tabulares, inputs `>= 16px`, áreas táctiles `>= 44px` y margen dinámico `.has-cartbar` |
| `index.html` | modificar | Integrar `styles.css` y `src/*.mjs`, reemplazar emojis y `prompt`/`confirm`, añadir botón `−` en tarjetas, panel unificado de cobro, ajustes de evento/tema e indicador de respaldo |
| `sw.js` | modificar | Subir versión de caché a `caja-feria-v2` e incluir `./styles.css`, `./src/icons.mjs`, `./src/pos-domain.mjs` y `./src/pos-sheets.mjs` en `ASSETS` |
| `tests/icons.test.mjs` | crear | Pruebas unitarias del catálogo de iconos vectoriales (`RF-001.7`, `RNF-001.4`) |
| `tests/pos-domain.test.mjs` | crear | Pruebas unitarias de configuración, tarjetas/resta directa, `Exacto`/denominaciones, pedidos, stock activo y respaldos |
| `tests/pos-sheets.test.mjs` | crear | Pruebas unitarias del panel unificado, entradas numéricas, confirmaciones anidadas, restauración y `BORRAR` |
| `tests/styles.test.mjs` | crear | Pruebas estáticas de contratos visuales sobre `styles.css` |
| `tests/ui-integration.test.mjs` | crear | Pruebas de integración sobre `index.html` (cero `prompt`/`confirm`, cero emojis funcionales y cableado `data-a`) |
| `tests/sw-assets.test.mjs` | crear | Pruebas de cobertura offline de `sw.js` (`caja-feria-v2` y lista completa de `ASSETS`) |
| `docs/ARQUITECTURA.md` | modificar | Actualizar tabla de capas y estructura de carpetas con `styles.css`, `src/*.mjs` y `tests/*.test.mjs` |

## 5. Modelo de datos
Extensión retrocompatible sobre el objeto persistido en `localStorage` (`cajaFeria.v1`):
- `settings`: `{ eventName: string, theme: 'carmín' | 'esmeralda' | 'azul' | 'grafito' }`
  - Valores iniciales por defecto: `{ eventName: 'Feria Navideña', theme: 'carmín' }`.
  - Si `eventName` tras `trim()` queda vacío al guardar o mostrar, el título de cabecera mostrado es `'Caja Feria'`; si supera 40 caracteres tras `trim()`, se trunca a 40.
- `lastBackup`: `number | null` (marca temporal en ms del último respaldo JSON exportado; `null` si nunca se exportó o tras ejecutar `BORRAR`).
- Estado efímero en memoria (`ui`):
  - `ui.co`: `{ method: 'cash'|'transfer'|'card'|'courtesy', discount: number, received: number, exactMode: boolean, note: string } | null`
  - `ui.sheet`: `{ view: string, payload: object, previousSheet: object | null } | null` para sostener formularios integrados y confirmaciones anidadas con retorno al cancelar.

## 6. Contratos
- **`src/icons.mjs`**:
  - `ICONS: Record<string, string>` (claves: `'sell'`, `'orders'`, `'cash'`, `'reports'`, `'settings'`, `'paymentCash'`, `'paymentTransfer'`, `'paymentCard'`, `'paymentCourtesy'`, `'emptyDay'`, `'minus'`, `'plus'`, `'check'`, `'undo'`, `'trash'`, `'edit'`, `'backup'`, `'restore'`, `'excel'`, `'warning'`, `'chevronRight'`, `'close'`).
  - `icon(name: string, className?: string): string` → devuelve `<svg ... aria-hidden="true">...</svg>` sin emojis ni URLs externas; lanza `Error` si `name` no existe.
- **`src/pos-domain.mjs`**:
  - `DEFAULT_SETTINGS = { eventName: 'Feria Navideña', theme: 'carmín' }`
  - `THEMES = ['carmín', 'esmeralda', 'azul', 'grafito']`
  - `CLP_DENOMINATIONS = [1000, 2000, 5000, 10000, 20000]`
  - `normalizeEventName(raw: unknown): string` (`trim`, recorte a `<= 40`; devuelve `''` si vacío/no string)
  - `headerTitle(settings?: { eventName?: string }): string` (devuelve `'Feria Navideña'` si `settings` no existe o `eventName === undefined`, `'Caja Feria'` si `normalizeEventName(settings.eventName) === ''`, o el texto normalizado)
  - `normalizeTheme(theme: unknown): 'carmín' | 'esmeralda' | 'azul' | 'grafito'` (fallback `'carmín'`)
  - `formatLastBackup(ts: unknown): string` (`'DD-MM-AAAA HH:MM'` en horario local o `'Sin respaldos guardados'`)
  - `validateBackupPayload(raw: unknown): { ok: true, data: object, summary: { salesCount: number, daysCount: number } } | { ok: false, error: string }` (exige objeto no nulo, `Array.isArray(raw.products)` y `Array.isArray(raw.sales)`, y si `raw.days !== undefined` exige objeto plano no arreglo)
  - `migrateState(raw: unknown, seedFactory: () => object): object` (completa `version: 1`, `combos: []`, `days: {}`, `expenses: []`, `currentDay: null`, `lastBackup: null` y `settings` con `DEFAULT_SETTINGS` si faltan)
  - `createInitialState(uidFn?: () => string): object` (semilla completa con `settings` por defecto y `lastBackup: null`)
  - `decrementCartItem(cart: Array<{type, refId, qty}>, type: string, refId: string): Array`
  - `getTileState({ type, item, cartQty, remainingStock, canAddMore }): { active: boolean, qty: number, outOfStock: boolean, canDecrement: boolean, canIncrement: boolean }`
  - `visibleStockProducts(products: Array<{active?: boolean}>): Array`
  - `formatElapsedMinutes(createdTs: number, nowTs?: number): string` (`'< 1 min'` si `< 60_000 ms`, `'Hace N min'` si `>= 60_000 ms`)
  - `suggestCashAmounts(total: number): Array<{ kind: 'exact' | 'amount', value: number, label: string }>`
  - `createCheckoutState(subtotal: number): object` (`method: 'cash'`, `discount: 0`, `exactMode: true`, `received: subtotal`, `note: ''`)
  - `recalculateCheckout(co: object, subtotal: number): object` (recalcula `total` y si `method === 'cash' && exactMode` iguala `received = total` y `change = 0`)
  - `selectQuickCash(co: object, subtotal: number, kind: 'exact' | 'amount', value?: number): object`
  - `inputManualCash(co: object, subtotal: number, rawInput: string): object` (si vacío activa `exactMode = true` y `received = total`; si numérico desactiva `exactMode = false` y fija `received`)
- **`src/pos-sheets.mjs`**:
  - `parseOpeningCashInput(raw: string): { ok: true, value: number }`
  - `parseInitialStockInput(raw: string): { ok: true, value: number | null }` (vacío → `null`; entero CLP `>= 0` en otro caso)
  - `parseAddStockInput(raw: string): { ok: true, value: number } | { ok: false, error: string }` (exige entero `>= 1`)
  - `canConfirmFactoryReset(typedText: string): boolean` (`typedText === 'BORRAR'`)
  - `normalizeVoidReason(raw: unknown): string` (`String(raw ?? '').trim()`)
  - `createNumericSheet(kind: 'opening-cash' | 'stock-set' | 'stock-add', data?: object): object`
  - `createConfirmSheet(kind: 'void-sale' | 'del-expense' | 'del-product' | 'del-combo' | 'close-without-count', data?: object): object`
  - `createRestoreConfirmSheet(summary: { salesCount: number, daysCount: number }): object`
  - `createResetConfirmSheet(): object`
  - `createUnifiedOrderCheckoutView(cartLines: Array, co: object): object` (estructura de datos para renderizar el panel unificado)
  - `applyUnifiedCartAction(cart: Array, action: 'inc' | 'dec' | 'clear', index?: number): { cart: Array, shouldCloseSheet: boolean }`
  - `openNestedConfirm(currentSheet: object, confirmSpec: object): object` (almacena `previousSheet: currentSheet`)
  - `cancelSheet(activeSheet: object): object | null` (devuelve `activeSheet.previousSheet` si existe, o `null` para cerrar el panel)

## 7. Lógica central
1. **Máquina de estados de `Exacto` (`exactMode`):** al iniciar cobro en efectivo, `exactMode` arranca en `true` (`received === total`, vuelto `$0`). Mientras `exactMode === true`, cualquier cambio de descuento o de cantidad de líneas en el panel unificado recalcula `total = max(0, subtotal - discount)` e iguala `received = total`. Si el operador pulsa una denominación fija o escribe un monto > 0, `exactMode` pasa a `false`. Si borra el campo o pulsa `Exacto`, `exactMode` vuelve a `true`.
2. **Pila de 1 nivel para confirmaciones anidadas:** al disparar una confirmación desde un panel ya abierto (cerrar día sin monto contado, eliminar/ocultar producto o combo), `openNestedConfirm` guarda la descripción del formulario anterior en `previousSheet` (conservando sus valores editados); si el usuario cancela, `cancelSheet` restaura `previousSheet` en el panel sin perder los cambios escritos.
3. **Validación y migración de respaldos `v1`:** `validateBackupPayload` verifica tipos antes de abrir el panel de confirmación (evitando mutaciones sobre datos corruptos) y `migrateState` normaliza claves opcionales ausentes para restaurar respaldos antiguos sin pérdidas.

## 8. Estrategia de pruebas
| Requisito | Tipo de prueba | Archivo de test |
| :-- | :-- | :-- |
| RF-001.1 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.2 | unitaria + estática CSS | `tests/pos-domain.test.mjs`, `tests/styles.test.mjs` |
| RF-001.3 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.4 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.5 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.6 | unitaria + estática CSS + integración estática | `tests/pos-domain.test.mjs`, `tests/styles.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.7 | unitaria + integración estática | `tests/icons.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.8 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.9 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.10 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.11 | unitaria + integración estática | `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.12 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.13 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.14 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.15 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.16 | unitaria + integración estática | `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.17 | unitaria + integración estática | `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.18 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.19 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.20 | unitaria + integración estática | `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.21 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.22 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.23 | unitaria + integración estática | `tests/pos-domain.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.24 | unitaria + estática CSS + integración estática | `tests/pos-domain.test.mjs`, `tests/styles.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.25 | unitaria + integración estática | `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.26 | unitaria + integración estática | `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RF-001.27 | unitaria + integración estática | `tests/pos-sheets.test.mjs`, `tests/ui-integration.test.mjs` |
| RNF-001.1 | estática CSS | `tests/styles.test.mjs` |
| RNF-001.2 | estática CSS | `tests/styles.test.mjs` |
| RNF-001.3 | manual (Playwright WebKit `390×844` midiendo `getBoundingClientRect() >= 44×44` en botones y controles de 5 vistas y paneles) + estática CSS (`tests/styles.test.mjs`) | — |
| RNF-001.4 | unitaria / estática offline | `tests/icons.test.mjs`, `tests/styles.test.mjs`, `tests/sw-assets.test.mjs` |
| RNF-001.5 | manual (Playwright WebKit `390×844` comprobando ausencia de `padding-bottom` adicional cuando `.has-cartbar` no aplica) + estática CSS (`tests/styles.test.mjs`, `tests/ui-integration.test.mjs`) | — |

## 9. Riesgos y seguridad
- **Inyección HTML/XML desde `eventName` o `voidReason`:** el nombre de evento editado en Ajustes y el motivo opcional de anulación en el panel integrado deben pasar siempre por `esc()` al renderizarse en el DOM y por `xmlEsc()` si se incluyen en reportes.
- **Estado corrupto al importar respaldos:** validar tipos y estructuras antes de mostrar el panel de confirmación; en caso de JSON inválido o campos faltantes críticos, no modificar `state` ni `localStorage`.
- **Caché desactualizada en iPhone PWA:** si se agrega `styles.css` y `src/*.mjs` sin subir `CACHE` a `'caja-feria-v2'` ni listar los archivos en `ASSETS` de `sw.js`, los dispositivos instalados quedarían con estilos o scripts rotos offline. Se blinda con `tests/sw-assets.test.mjs` y `scripts/check_syntax.py`.
- **Degradación de flujos existentes:** conservar intactos los cálculos contables de `summarize()`, `expectedCash()`, cortesías, anuladas y exportación `.xlsx`.

## 10. Condiciones de replanificación y límites de paralelismo (Orchestrator)
- **Superficie permitida:** únicamente los 14 archivos declarados en la sección 4.
- **Paralelismo `(P)`:** permitido únicamente entre `T4` (`src/pos-sheets.mjs`, `tests/pos-sheets.test.mjs`) y `T5` (`styles.css`, `tests/styles.test.mjs`), cuyos archivos y estado son estrictamente disjuntos respecto a `T2`/`T3` y entre sí.
- **Devolver control a `/planificar` si:**
  - completar una tarea requiere tocar un archivo fuera de la sección 4 (por ejemplo, dividir más módulos o añadir dependencias);
  - hace falta modificar las firmas públicas de la sección 6;
  - `revisor-sdd` emite `REPLANIFICAR` o dos tareas `(P)` entran en conflicto;
  - una tarea falla 2 intentos consecutivos sin reducir la causa raíz.
- **Devolver control a `/especificar` si:** algún requisito de `spec.md` resulta ambiguo, inviable o contradice `docs/CONSTITUCION.md`.

## 11. Decisiones
- Se extraen `src/icons.mjs`, `src/pos-domain.mjs` y `src/pos-sheets.mjs` como módulos ES nativos sin bundler ni build, preservando el [ADR 0001](../../docs/decisiones/0001-pwa-estatica-sin-dependencias.md) y habilitando pruebas unitarias reales con `node --test`.
- En `summarize()`, la etiqueta de combos `'🎁 ' + l.name` se reemplaza por `'Combo: ' + l.name` para cumplir `RF-001.7` (cero emojis en UI funcional) manteniendo compatibilidad con `reportSheets()`.
