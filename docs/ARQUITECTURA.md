# Arquitectura — Caja Feria

> Describe cómo está construido el sistema **hoy**; el porqué de cada elección está en [`docs/decisiones/`](decisiones/). Se actualiza al cerrar specs o cambios estructurales.

## Visión general
`Caja Feria` es una aplicación web progresiva (PWA) estática sin dependencias externas ni backend. Todo el flujo operativo corre en el navegador del usuario sobre `index.html`, persiste en `localStorage` (`cajaFeria.v1`), se cachea offline mediante `sw.js` y genera respaldos `.json` y reportes `.xlsx` (OOXML en ZIP) íntegramente en el cliente.

```mermaid
flowchart LR
    UI["index.html (UI, dominio y generador XLSX)"] <--> LS["localStorage (cajaFeria.v1)"]
    UI --> Export["navigator.share / descarga (.json, .xlsx)"]
    SW["sw.js (Service Worker offline)"] <--> Cache["Cache Storage (caja-feria-v1)"]
    Browser["Safari iOS / PWA standalone"] --> SW
    SW --> UI
```

## Capas y módulos
| Capa | Ubicación actual | Responsabilidad |
| :-- | :-- | :-- |
| Interfaz | `index.html` (`<style>`, vistas `view*`, `*Sheet`, eventos) | Renderizado, captura de entrada y navegación por pestañas |
| Dominio | `index.html` (`expandUnits`, `soldUnits`, `remaining`, `canAdd`, `summarize`, `expectedCash`) | Cálculos contables CLP, stock, descuentos, cortesías y arqueos |
| Datos e integraciones | `index.html` (`load`, `save`, `buildXlsx`, `reportSheets`, `shareOrDownload`) + `sw.js` | Persistencia en `localStorage`, exportación `.json`/`.xlsx` y caché offline |

> **Estrategia de modularización gradual:** conforme entren nuevas funcionalidades bajo SDD (`specs/NNN-*/`), la lógica de dominio nueva o modificada se extraerá a módulos ES nativos (`src/*.mjs`) para poder probarla directamente con `node --test` en `tests/*.test.mjs`.

## Estructura de carpetas
```text
caja-feria/
├── index.html                   # App PWA v1 (estilos, UI, lógica y exportador .xlsx)
├── sw.js                        # Service worker (cache-first + actualización en segundo plano)
├── manifest.webmanifest         # Metadatos PWA para instalación en iPhone
├── icon-180.png / icon-512.png  # Íconos de aplicación
├── docs/                        # Constitución, producto, arquitectura, roadmap, ADRs y bitácora
├── specs/                       # Especificaciones futuras (EARS), planes y tareas
├── scripts/                     # Verificadores sin dependencias (sintaxis PWA y trazabilidad)
├── .agents/                     # Hooks de protección (main y /data/)
└── .github/workflows/ci.yml     # CI de sintaxis, tests y trazabilidad
```

## Modelo de datos (`localStorage` clave `cajaFeria.v1`)
- `version`: entero de versión del esquema (`1`).
- `products[]`: `{ id, name, price, active }`.
- `combos[]`: `{ id, name, price, items: [{ productId, qty }], active }`.
- `days{}` (indexado por `YYYY-MM-DD`): `{ date, openingCash, nextNum, stock: { [productId]: number|null }, closed, countedCash, expectedAtClose, closedAt }`.
- `currentDay`: clave del día abierto o `null`.
- `sales[]`: `{ id, num, day, ts, lines, subtotal, discount, courtesyValue, total, method, received, change, note, status, deliveredAt, voided, voidReason, voidedAt }`.
- `expenses[]`: `{ id, day, ts, desc, amount, method }` (`method`: `'cash'` | `'external'`).

## Integraciones externas
- Ninguna. No utiliza APIs remotas, analítica ni CDNs; la única API del navegador usada para compartir archivos es `navigator.share` / `navigator.canShare` con respaldo a descarga estándar.

## Seguridad
- Todo texto ingresado por el usuario se escapa con `esc()` antes de insertarse en `innerHTML` y con `xmlEsc()` al construir las hojas XML de `.xlsx`.
- Al importar respaldos JSON se valida la estructura mínima (`products` y `sales`) y se solicita confirmación explícita antes de reemplazar el estado actual.
- Sin credenciales ni secretos en el repositorio.

## Pruebas
- Verificación estática actual: `python3 scripts/check_syntax.py` (valida JSON, `sw.js`, `ASSETS` y `<script>` de `index.html`).
- Tests unitarios (cuando existan módulos/specs nuevos): `node --test` sobre `tests/*.test.mjs` citando `RF-NNN.x` en el nombre del test.
- Comprobación visual y PWA: Playwright global con motor WebKit (simulando iPhone/Safari) además de Chromium.
