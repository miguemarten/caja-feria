# Tareas NNN — [Nombre de la funcionalidad]

- Plan: [plan.md](plan.md) · Spec: [spec.md](spec.md)
- Progreso: 0/N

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
- [ ] **T1** — [Título en infinitivo]
  - Requisitos: RF-NNN.1
  - Dependencias: ninguna
  - Archivos: `src/…`, `src/….test.ts`
  - Test primero: [qué comprueba el test y por qué debe fallar en rojo antes de implementar]
  - Comando de comprobación: `[comando exacto de AGENTS.md para este archivo de test]`
  - Hecho cuando: el comando de comprobación, la suite completa, el linter y los tipos pasan en `0`, y [condición observable].

## Fase 2 — Comportamiento principal
- [ ] **T2** — …
  - Requisitos: RF-NNN.2
  - Dependencias: T1
  - Archivos: `src/…`, `src/….test.ts`
  - Test primero: [qué comprueba el test en rojo]
  - Comando de comprobación: `[comando exacto de AGENTS.md]`
  - Hecho cuando: comando de comprobación + suite/lint/tipos en `0` y [condición observable].

## Fase 3 — Errores y casos límite
- [ ] **T3** — …
  - Requisitos: RF-NNN.3
  - Dependencias: T2
  - Archivos: `src/…`, `src/….test.ts`
  - Test primero: [qué error o caso límite provoca]
  - Comando de comprobación: `[comando exacto de AGENTS.md]`
  - Hecho cuando: comando de comprobación + suite/lint/tipos en `0` y [condición observable].

## Fase 4 — Verificación
- [ ] **TN** — Verificar la funcionalidad completa (`/verificar NNN`)
  - Requisitos: todos
  - Dependencias: T1..T(N-1)
  - Archivos: ninguno (solo lectura/ejecución; hallazgos se registran abajo)
  - Comando de comprobación: `python3 scripts/check_traceability.py NNN`
  - Hecho cuando: suite, lint, tipos, build y trazabilidad terminan en `0`, los requisitos `[manual]` están comprobados y `revisor-sdd` devuelve `APROBADO`.

## Hallazgos de verificación
<!-- Solo se agregan entradas (nunca se borran): las anota /verificar como tareas V1, V2… -->
