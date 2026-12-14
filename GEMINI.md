# Caja Feria — contexto de Google Antigravity y Orchestrator

<!-- Adoptado con kit-proyectos-agy (SDD) el 2026-12-14.
     Antigravity descubre AGENTS.md automáticamente por jerarquía; aquí se importa la
     constitución del proyecto y se declaran las reglas propias de Antigravity + Orchestrator. -->

@[Constitución](docs/CONSTITUCION.md)

## Inicio de sesión
- Lee la última entrada de `docs/BITACORA.md`.
- Si hay una funcionalidad en curso en `specs/NNN-nombre/`, lee su `tasks.md` y el estado de `spec.md` y `plan.md` antes de proponer acciones.

## Comandos del flujo SDD (plugin `kit-proyectos-agy`)
- Por funcionalidad: `/especificar` → `/planificar` → `/implementar` (una tarea por turno) → `/verificar`.
- Mantenimiento y entregas: `/corregir`, `/cerrar-sesion`, `/publicar-version`, `/preparar-publicacion`.

## Coordinación con Orchestrator y subagentes
- `specs/NNN-nombre/{spec.md,plan.md,tasks.md}` actúan como **contrato estable** entre planificación, ejecución y verificación.
- Usa el subagente de solo lectura `revisor-sdd` (contexto limpio) en clarificación (`/especificar`), consistencia (`/planificar`) y convergencia/seguridad (`/verificar`). Respeta su veredicto estructurado (`APROBADO` | `AJUSTES` | `REPLANIFICAR` | `REESPECIFICAR`).
- Tareas marcadas `(P)` solo se ejecutan en paralelo si el usuario pide avanzar varias y sus archivos y estado son estrictamente disjuntos.
- **Devolver control a planificación (`[!]`):** detente y escala al usuario ante archivos no declarados, contradicción spec ↔ realidad, dependencia nueva/cambio de contrato o 2 fallos consecutivos de tests/checks sin reducir la causa raíz.

## Guardas automáticas y navegador
- `.agents/hooks.json` ejecuta dos guardas `PreToolUse` automáticas:
  - `.agents/hooks/guard_main_branch.py`: bloquea `edit_file` y `write_file` sobre `main`/`master` (escape explícito: `git config kit.allowMain true`).
  - `.agents/hooks/guard_project_data.py`: bloquea lectura directa de `/data/`, `.env*` (salvo `.env.example`) y `/secrets/`.
- Para verificar pantallas o PWA en navegador real, usa Playwright (con motor **WebKit** al validar comportamientos orientados a Safari/PWA en iPhone, además de Chromium) o la herramienta de navegador de Antigravity.
