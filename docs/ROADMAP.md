# Hoja de ruta — Caja Feria

<!-- Hitos pequeños: cada funcionalidad nueva o cambio de comportamiento nace como spec
     con /especificar y enlaza a specs/NNN-nombre/. -->

## Hito 0 — Base v1 y adopción SDD
- [x] Implementar `Caja Feria v1` (ventas, combos, pedidos, stock, gastos, arqueo, reportes, respaldo JSON/Excel y PWA offline)
- [x] Adoptar Spec-Driven Development (`kit-proyectos-agy`), guardas `.agents/` y CI
- [ ] Activar GitHub Pages en el repositorio e instalar/verificar la PWA en iPhone

## Hito 1 — Evolución para próximas ferias (candidatos a `/especificar`)
- [ ] 001 — Rediseño visual POS, ergonomía táctil y blindaje operativo ([specs/001-pos-visual-redesign/](../specs/001-pos-visual-redesign/spec.md))
- [ ] 002 — Gestión de eventos o campañas independientes (separar feria navideña de futuras ferias conservando catálogo) (`/especificar 002`)
- [ ] 003 — Extracción modular del núcleo contable/stock con suite unitaria de regresión (`/especificar 003`)

## Ideas para después
- Plantillas rápidas de gastos frecuentes o medios de pago configurables por feria (solo si surge la necesidad real tras usar v1 en terreno).
