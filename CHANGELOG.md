# Registro de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado [SemVer](https://semver.org/lang/es/).

<!-- Política de versiones (la aplica /publicar-version):
     - PARCHE (0.0.x): solo correcciones.
     - MENOR (0.x.0): funcionalidades nuevas compatibles (normalmente, un hito o una spec terminada).
     - MAYOR (x.0.0): cambios que obligan a cambiar hábitos o datos.
     Cada versión se etiqueta en Git (vX.Y.Z) sobre main. -->

## [Sin publicar]

### Agregado
- Adopción de Spec-Driven Development (`kit-proyectos-agy`) para Google Antigravity (`AGENTS.md`, `GEMINI.md`, `docs/CONSTITUCION.md`, `docs/`, `specs/`).
- Verificación sin dependencias (`scripts/check_syntax.py`, `scripts/check_traceability.py`) y flujo CI en `.github/workflows/ci.yml`.
- Guardas automáticas `.agents/hooks.json` para proteger `main` y `/data/`.

### Eliminado
- Archivos metadato `*:Zone.Identifier` rastreados en el repositorio.

## [0.1.0] - 2026-12-14

### Agregado
- Versión inicial `Caja Feria v1` (anterior a SDD): punto de venta PWA offline, combos, cola de pedidos, stock diario, gastos, arqueo, reportes, respaldo JSON y exportación nativa `.xlsx`.
