# Hoja de ruta — Caja Feria

<!-- Hitos pequeños: cada funcionalidad nueva o cambio de comportamiento nace como spec
     con /especificar y enlaza a specs/NNN-nombre/. -->

## Hito 0 — Base v1 y adopción SDD
- [x] Implementar `Caja Feria v1` (ventas, combos, pedidos, stock, gastos, arqueo, reportes, respaldo JSON/Excel y PWA offline)
- [x] Adoptar Spec-Driven Development (`kit-proyectos-agy`), guardas `.agents/` y CI
- [ ] Activar GitHub Pages en el repositorio e instalar/verificar la PWA en iPhone

## Hito 1 — Evolución para próximas ferias (candidatos a `/especificar`)
- [x] 001 — Rediseño visual POS, ergonomía táctil y blindaje operativo ([specs/001-pos-visual-redesign/](../specs/001-pos-visual-redesign/spec.md))
- [x] 002 — Cambio de medio de pago y alertas visuales de stock ([specs/002-payment-edit-stock-alerts/](../specs/002-payment-edit-stock-alerts/spec.md))
- [ ] 003 — Modificación unificada de pedidos, fila compacta de acciones y comisiones Point Smart 2 ([specs/003-order-edits-and-point-fees/](../specs/003-order-edits-and-point-fees/spec.md))
- [ ] 004 — Gestión de eventos o campañas independientes (separar feria navideña de futuras ferias conservando catálogo) (`/especificar 004`)
- [ ] 005 — Extracción modular del núcleo contable/stock con suite unitaria de regresión (`/especificar 005`)

## Ideas para después
- Plantillas rápidas de gastos frecuentes o medios de pago configurables por feria (solo si surge la necesidad real tras usar v1 en terreno).
