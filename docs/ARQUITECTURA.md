# Arquitectura — Caja Feria

> Describe cómo está construido el sistema **hoy**; el porqué de cada elección está en [`docs/decisiones/`](decisiones/). Se actualiza al cerrar specs o cambios estructurales.

## Visión general
`Caja Feria` es una aplicación web progresiva (PWA) estática sin dependencias externas ni backend. La interfaz en `index.html` y `styles.css` importa módulos ES nativos (`src/icons.mjs`, `src/pos-domain.mjs`, `src/pos-sheets.mjs`), persiste los datos en `localStorage` (`cajaFeria.v1`), se cachea offline mediante `sw.js` (`caja-feria-v5`) y genera respaldos `.json` y reportes `.xlsx` (OOXML en ZIP) íntegramente en el cliente.

```mermaid
flowchart LR
    UI["index.html + styles.css"] --> MOD["src/{icons,pos-domain,pos-sheets}.mjs"]
    UI <--> LS["localStorage (cajaFeria.v1)"]
    UI --> Export["navigator.share / descarga (.json, .xlsx)"]
    SW["sw.js (Service Worker offline)"] <--> Cache["Cache Storage (caja-feria-v5)"]
    Browser["Safari iOS / PWA standalone"] --> SW
    SW --> UI
```

## Capas y módulos
| Capa | Ubicación actual | Responsabilidad |
| :-- | :-- | :-- |
| Interfaz | `index.html` (`view*`, `renderSheet`), `styles.css` (`[data-theme]`, layout móvil), `src/icons.mjs` | Renderizado táctil, 4 temas de acento, chapas de alerta de stock, fila compacta en `Pedidos`, panel unificado de modificación, resumen Point Smart 2 al cierre, reportes con ganancia real e iconografía SVG continua |
| Dominio | `src/pos-domain.mjs`, `src/pos-sheets.mjs` y cálculo contable en `index.html` (`expandUnits`, `soldUnits`, `remaining`, `canAdd`, `summarize`, `expectedCash`) | Configuración de evento/tema, umbral de stock bajo y subtipos Point Smart 2; modificación unificada (medio de pago e intercambio equivalente con liberación de ingredientes); alertas de stock; tarjetas con resta directa; máquina `Exacto`/denominaciones CLP; paneles integrados con pila `previousSheet`; cálculo de comisiones Point Smart 2, validación/migración de respaldos y arqueos |
| Datos e integraciones | `index.html` (`load`, `save`, `buildXlsx`, `reportSheets`, `shareOrDownload`) + `sw.js` | Persistencia en `localStorage`, exportación `.json`/`.xlsx` y caché offline |

## Estructura de carpetas
```text
caja-feria/
├── index.html                   # Shell PWA, vistas POS y exportador .xlsx
├── styles.css                   # Sistema visual adaptable a 4 temas y ergonomía táctil
├── sw.js                        # Service worker (caché caja-feria-v5, cache-first + actualización)
├── manifest.webmanifest         # Metadatos PWA para instalación en iPhone
├── icon-180.png / icon-512.png  # Íconos de aplicación
├── src/                         # Módulos ES nativos (icons, pos-domain, pos-sheets)
├── tests/                       # Suite unitaria, CSS, integración UI y SW (node --test)
├── docs/                        # Constitución, producto, arquitectura, roadmap, ADRs y bitácora
├── specs/                       # Especificaciones (EARS), planes y tareas
├── scripts/                     # Verificadores sin dependencias (sintaxis PWA/ES y trazabilidad)
├── .agents/                     # Hooks de protección (main y /data/)
└── .github/workflows/ci.yml     # CI de sintaxis, tests y trazabilidad
```

## Modelo de datos (`localStorage` clave `cajaFeria.v1`)
- `version`: entero de versión del esquema (`1`).
- `settings`: `{ eventName, theme }` (por defecto `"Feria Navideña"` y `"carmín"`).
- `lastBackup`: marca temporal en ms del último respaldo exportado o `null`.
- `lowStockThreshold`: entero en `0..999` (por defecto `5`; `0` desactiva alertas de pocas unidades manteniendo agotado).
- `pointSubtypes[]`: `{ id, name, ratePct, fixedFee, plusVat }` (`1..8` subtipos configurables de Point Smart 2; por defecto `"Débito"`, `"Crédito"` y `"Prepago / QR"` en `0%`, `$0` y sin IVA).
- `products[]`: `{ id, name, price, active }`.
- `combos[]`: `{ id, name, price, items: [{ productId, qty }], active }`.
- `days{}` (indexado por `YYYY-MM-DD`): `{ date, openingCash, nextNum, stock: { [productId]: number|null }, closed, countedCash, expectedAtClose, closedAt, pointSummary? }` (`pointSummary` guarda la instantánea `{ declaredTotal, totalFee, netPayout, appCardTotalAtClose, lines[] }` al cerrar el día).
- `currentDay`: clave del día abierto o `null`.
- `sales[]`: `{ id, num, day, ts, lines, subtotal, discount, courtesyValue, total, method, received, change, note, status, deliveredAt, voided, voidReason, voidedAt }`.
- `expenses[]`: `{ id, day, ts, desc, amount, method }` (`method`: `'cash'` | `'external'`).

## Integraciones externas
- Ninguna. No utiliza APIs remotas, analítica ni CDNs; la única API del navegador usada para compartir archivos es `navigator.share` / `navigator.canShare` con respaldo a descarga estándar.

## Seguridad
- Todo texto ingresado por el usuario se escapa con `esc()` antes de insertarse en `innerHTML` y con `xmlEsc()` al construir las hojas XML de `.xlsx`.
- Al importar respaldos JSON, `validateBackupPayload()` valida tipos de listas y mapas en el borde antes de pedir confirmación en panel integrado y ejecutar `migrateState()`.
- Cero cuadros de diálogo nativos (`prompt`/`confirm`) y cero credenciales ni secretos en el repositorio.

## Pruebas
- Verificación estática: `python3 scripts/check_syntax.py` (valida JSON, `sw.js`, `ASSETS`, `<script type="module">` de `index.html`, `src/*.mjs` y `tests/*.test.mjs`).
- Suite automatizada: `node --test` sobre `tests/*.test.mjs` citando `RF-NNN.x` / `RNF-NNN.x` en el nombre del test.
- Trazabilidad: `python3 scripts/check_traceability.py`.
- Comprobación visual y PWA: Playwright global con motor WebKit en `390 × 844 px` (emulando iPhone/Safari) además de Chromium.
