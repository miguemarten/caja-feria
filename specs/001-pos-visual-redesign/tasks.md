# Tareas 001 — Rediseño visual POS, ergonomía táctil y blindaje operativo

- Plan: [plan.md](plan.md) · Spec: [spec.md](spec.md)
- Progreso: 10/11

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

## Fase 1 — Base
- [x] **T1** — Extender verificador de sintaxis a módulos ES y crear catálogo de iconos vectoriales
  - Requisitos: RF-001.7, RNF-001.4
  - Dependencias: ninguna
  - Archivos: `scripts/check_syntax.py`, `src/icons.mjs`, `tests/icons.test.mjs`
  - Test primero: `tests/icons.test.mjs` importa `ICONS` e `icon()` desde `src/icons.mjs` y verifica que todos los iconos funcionales devuelven `<svg>` válido sin caracteres emoji ni URLs externas (falla en rojo porque `src/icons.mjs` no existe).
  - Comando de comprobación: `node --test tests/icons.test.mjs`
  - Hecho cuando: `node --test tests/icons.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` (validando también `src/*.mjs`, `tests/*.test.mjs` y `<script type="module">` como `.mjs`) pasan con salida `0`.

## Fase 2 — Dominio y paneles (núcleo puro)
- [x] **T2** — Implementar configuración de evento/tema, tiempo de pedidos, stock activo y respaldos seguros en `src/pos-domain.mjs`
  - Requisitos: RF-001.1, RF-001.2, RF-001.3, RF-001.4, RF-001.5, RF-001.6, RF-001.14, RF-001.15, RF-001.18, RF-001.19, RF-001.21, RF-001.22
  - Dependencias: T1
  - Archivos: `src/pos-domain.mjs`, `tests/pos-domain.test.mjs`
  - Test primero: `tests/pos-domain.test.mjs` falla en rojo al probar valores por defecto (`"Feria Navideña"` y `"carmín"`), `trim` + recorte a 40 caracteres y fallback `"Caja Feria"`, normalización de los 4 temas, formato `"< 1 min"` / `"Hace N min"`, filtrado de productos visibles, formato `DD-MM-AAAA HH:MM` / `"Sin respaldos guardados"`, reinicio completo de estado/configuración, migración de respaldos `v1` incompletos y rechazo estricto de respaldos inválidos.
  - Comando de comprobación: `node --test tests/pos-domain.test.mjs`
  - Hecho cuando: `node --test tests/pos-domain.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`.

- [x] **T3** — Implementar estado de tarjetas con resta directa (`−`), denominaciones CLP y recálculo `Exacto` en `src/pos-domain.mjs`
  - Requisitos: RF-001.8, RF-001.9, RF-001.10, RF-001.12, RF-001.13, RF-001.23, RF-001.24
  - Dependencias: T2
  - Archivos: `src/pos-domain.mjs`, `tests/pos-domain.test.mjs`
  - Test primero: ampliar `tests/pos-domain.test.mjs` con pruebas en rojo para resta directa `−1` y eliminación al llegar a `0`, botón `−` habilitado cuando el stock restante llega a `0` por unidades en el pedido, filtrado de denominaciones `$1.000..$20.000 >= total` (solo `Exacto` si `total = $0`), activación inicial/al vaciar de `Exacto` y recálculo automático con vuelto `$0` al cambiar descuento o cantidad.
  - Comando de comprobación: `node --test tests/pos-domain.test.mjs`
  - Hecho cuando: `node --test tests/pos-domain.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`.

- [x] **T4** (P) — Implementar controlador y validadores de paneles deslizables integrados en `src/pos-sheets.mjs`
  - Requisitos: RF-001.11, RF-001.16, RF-001.17, RF-001.18, RF-001.20, RF-001.25, RF-001.26, RF-001.27
  - Dependencias: T1
  - Archivos: `src/pos-sheets.mjs`, `tests/pos-sheets.test.mjs`
  - Test primero: `tests/pos-sheets.test.mjs` falla en rojo probando el panel unificado de pedido+cobro (`createUnifiedOrderCheckoutView`, `applyUnifiedCartAction`), cierre automático y directo al pulsar `Vaciar` o bajar la última línea a `0`, paneles numéricos (`createNumericSheet`, stock inicial vacío → `null`, agregar stock exigiendo entero `>= 1`), confirmaciones integradas (`createConfirmSheet`, `normalizeVoidReason`, `createRestoreConfirmSheet` con conteo de ventas/días), retorno al formulario previo al cancelar una confirmación anidada (`openNestedConfirm`, `cancelSheet`) y habilitación de borrado (`createResetConfirmSheet`, `canConfirmFactoryReset`) solo con `BORRAR`.
  - Comando de comprobación: `node --test tests/pos-sheets.test.mjs`
  - Hecho cuando: `node --test tests/pos-sheets.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`.

## Fase 3 — Sistema visual e interfaz
- [x] **T5** (P) — Crear hoja de estilos POS moderna adaptable por tema y ergonomía táctil (`styles.css`)
  - Requisitos: RF-001.2, RF-001.6, RF-001.24, RNF-001.1, RNF-001.2, RNF-001.3, RNF-001.4, RNF-001.5
  - Dependencias: T1
  - Archivos: `styles.css`, `tests/styles.test.mjs`
  - Test primero: `tests/styles.test.mjs` falla en rojo comprobando la definición de los 4 temas (`carmín`, `esmeralda`, `azul`, `grafito`), `font-variant-numeric: tabular-nums`, `font-size: 16px` en `input`/`select`, altura/ancho mínimos `44px` en controles táctiles, estilo interactivo de `.tile-minus` sobre tarjetas agotadas, margen inferior condicionado a `.has-cartbar` y ausencia de `@import` o URLs externas.
  - Comando de comprobación: `node --test tests/styles.test.mjs`
  - Hecho cuando: `node --test tests/styles.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`.

- [x] **T6** — Integrar rediseño visual, iconos vectoriales, tarjetas con `−` y paneles integrados en `index.html`
  - Requisitos: RF-001.1, RF-001.3, RF-001.4, RF-001.5, RF-001.6, RF-001.7, RF-001.8, RF-001.9, RF-001.10, RF-001.11, RF-001.12, RF-001.13, RF-001.14, RF-001.15, RF-001.16, RF-001.17, RF-001.18, RF-001.19, RF-001.20, RF-001.21, RF-001.22, RF-001.23, RF-001.24, RF-001.25, RF-001.26, RF-001.27, RNF-001.3, RNF-001.5
  - Dependencias: T3, T4, T5
  - Archivos: `index.html`, `tests/ui-integration.test.mjs`
  - Test primero: `tests/ui-integration.test.mjs` falla en rojo verificando que `index.html` enlaza `styles.css`, importa `src/*.mjs`, no invoca `prompt(` ni `confirm(`, no contiene emojis funcionales y expone acciones `data-a` y controles para evento/tema, botón `−` en tarjeta, panel unificado pedido+cobro, paneles de stock/confirmación/restauración/`BORRAR`, última copia de respaldo y clase `.has-cartbar`.
  - Comando de comprobación: `node --test tests/ui-integration.test.mjs`
  - Hecho cuando: `node --test tests/ui-integration.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`, y la comprobación en Playwright WebKit (`390 × 844 px`) valida áreas táctiles `>= 44 × 44 px` (`RNF-001.3`), margen inferior dinámico (`RNF-001.5`) y cero diálogos nativos.

- [x] **T7** — Actualizar caché offline `sw.js` (`caja-feria-v2`) y documentación de arquitectura
  - Requisitos: RNF-001.4
  - Dependencias: T6
  - Archivos: `sw.js`, `tests/sw-assets.test.mjs`, `docs/ARQUITECTURA.md`
  - Test primero: `tests/sw-assets.test.mjs` falla en rojo verificando que `sw.js` declara `caja-feria-v2` e incluye en `ASSETS` todos los recursos estáticos de la app (`./`, `./index.html`, `./styles.css`, `./manifest.webmanifest`, `./icon-180.png`, `./icon-512.png`, `./src/icons.mjs`, `./src/pos-domain.mjs`, `./src/pos-sheets.mjs`) sin URLs remotas.
  - Comando de comprobación: `node --test tests/sw-assets.test.mjs`
  - Hecho cuando: `node --test tests/sw-assets.test.mjs`, `node --test` y `python3 scripts/check_syntax.py` pasan en `0`, y `docs/ARQUITECTURA.md` refleja la estructura modular actualizada.

## Fase 4 — Verificación
- [ ] **T8** — Verificar la funcionalidad completa (`/verificar 001`)
  - Requisitos: todos (RF-001.1..RF-001.27, RNF-001.1..RNF-001.5)
  - Dependencias: T1..T7, V1..V3
  - Archivos: ninguno (solo lectura/ejecución; hallazgos se registran abajo)
  - Comando de comprobación: `python3 scripts/check_traceability.py 001`
  - Hecho cuando: `node --test`, `python3 scripts/check_syntax.py` y `python3 scripts/check_traceability.py 001` terminan en `0`, los requisitos `[manual]` (`RNF-001.3`, `RNF-001.5`) quedan comprobados en WebKit y `revisor-sdd` devuelve `APROBADO`.

## Hallazgos de verificación
<!-- Solo se agregan entradas (nunca se borran): las anota /verificar como tareas V1, V2… -->
- [x] **V1** — Activar `Exacto` al regresar a `Efectivo` desde otro medio de pago y ampliar persistencia de evento vacío
  - Requisitos: RF-001.23, RF-001.4
  - Dependencias: T7
  - Archivos: `src/pos-domain.mjs`, `index.html`, `tests/pos-domain.test.mjs`
  - Test primero: `tests/pos-domain.test.mjs` falla en rojo al probar la transición `cash -> transfer -> cash` (al volver a `cash` desde otro medio o con `received === null` debe activar `exactMode: true`, `received: total`, `change: 0`) y `headerTitle(migrateState({ products: [], sales: [], settings: { eventName: '' } }).settings) === 'Caja Feria'`.
  - Comando de comprobación: `node --test tests/pos-domain.test.mjs`
  - Hecho cuando: `node --test tests/pos-domain.test.mjs`, `node --test`, `python3 scripts/check_syntax.py` y la comprobación en WebKit de `cash -> transfer -> cash` pasan en `0`.

- [x] **V2** — Blindar validación interna en `validateBackupPayload`, sanitización en `migrateState` y límites numéricos seguros
  - Requisitos: RF-001.21, RF-001.22, RF-001.26
  - Dependencias: V1
  - Archivos: `src/pos-domain.mjs`, `src/pos-sheets.mjs`, `tests/pos-domain.test.mjs`, `tests/pos-sheets.test.mjs`
  - Test primero: `tests/pos-domain.test.mjs` falla en rojo con respaldos que contengan `combos: [null]`, `expenses: [null]`, `days: { '2026-12-14': null }` y claves desconocidas/prototipo filtradas por `migrateState` (normalizando `lines`/`items` como arreglos); `tests/pos-sheets.test.mjs` falla en rojo rechazando signos negativos (`"-5"`) y valores sobre `Number.isSafeInteger` en `parseAddStockInput` y parsers numéricos.
  - Comando de comprobación: `node --test tests/pos-domain.test.mjs tests/pos-sheets.test.mjs`
  - Hecho cuando: `node --test` y `python3 scripts/check_syntax.py` pasan en `0`.

- [x] **V3** — Escapar todas las interpolaciones provenientes de `state`/respaldos en `index.html` y proteger mapas indexados
  - Requisitos: RF-001.21, RF-001.22
  - Dependencias: V2
  - Archivos: `index.html`, `tests/ui-integration.test.mjs`
  - Test primero: `tests/ui-integration.test.mjs` falla en rojo verificando uso de `Object.create(null)` en acumuladores indexados por ID/nombre (`soldUnits`, `cartUnits`, `summarize`), validación `Object.hasOwn(METHODS, ...)` y escape con `esc()` sobre IDs, claves de día (`dayLabel`), `s.num` y cantidades renderizadas en `innerHTML`.
  - Comando de comprobación: `node --test tests/ui-integration.test.mjs`
  - Hecho cuando: `node --test`, `python3 scripts/check_syntax.py` y `python3 scripts/check_traceability.py 001` pasan en `0`.
