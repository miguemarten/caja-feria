# Especificaciones

Cada funcionalidad vive en su propia carpeta numerada con tres documentos que separan **qué** se construye, **cómo** y **en qué orden**. En Google Antigravity, estos tres archivos forman el **contrato estable** entre el Orchestrator, los subagentes ejecutores y el auditor `revisor-sdd`:

```text
specs/
├── _plantillas/            ← formato oficial (no editar al especificar)
└── 001-song-library/       ← NNN + nombre corto en inglés (kebab-case)
    ├── spec.md             ← qué y por qué: requisitos EARS, casos límite, criterios de aceptación
    ├── plan.md             ← cómo: archivos, datos, contratos, pruebas, límites de replanificación
    └── tasks.md            ← en qué orden: tareas atómicas con comando de comprobación y "Hecho cuando"
```

## Ciclo de vida y puertas (*gates*)

| Paso | Comando | Produce | Puerta para avanzar |
| :-- | :-- | :-- | :-- |
| 1. Especificar | `/especificar` | `spec.md` (`borrador`) | — |
| 2. Clarificar | (dentro de `/especificar`) | Auditoría `revisor-sdd` (`clarificación`) y preguntas resueltas | `spec.md` en estado **`aprobada`** por el usuario |
| 3. Planificar | `/planificar` | `plan.md` + `tasks.md` + auditoría `revisor-sdd` (`consistencia`) | Veredicto `APROBADO` y `plan.md` **`aprobado`** |
| 4. Implementar | `/implementar` | Código + tests TDD, una tarea atómica por turno | Comando de comprobación + suite/lint/tipos en `0` |
| 5. Verificar | `/verificar` | Suite, trazabilidad, convergencia y seguridad (`revisor-sdd`) | Veredicto `APROBADO` → `spec.md` **`implementada`** |

- **Estados de `spec.md`:** `borrador` → `clarificada` → `aprobada` → `en implementación` → `implementada` (o `reemplazada por NNN`).
- **Estados de tareas en `tasks.md`:** `[ ]` pendiente · `[~]` en curso · `[x]` hecha · `[!]` bloqueada / requiere replanificación · `(P)` ejecutable en paralelo solo si sus archivos y estado son estrictamente disjuntos.

**Cambios posteriores (*spec primero*):** si una funcionalidad implementada debe cambiar, primero se edita `spec.md` (y su historial), luego `plan.md` y `tasks.md` (`/planificar`), y recién después el código. Si el cambio altera el propósito, se crea una spec nueva que reemplaza a la anterior.

## Contrato de replanificación (Orchestrator)
El agente debe detener la ejecución, marcar la tarea como `[!]` y devolver control a `/planificar` o `/especificar` cuando:
1. una tarea exige tocar archivos no declarados en `plan.md` / `tasks.md`;
2. aparece una contradicción entre `spec.md`, el código existente o `docs/CONSTITUCION.md`;
3. se requiere una dependencia nueva o un cambio de contrato/esquema;
4. fallan 2 intentos consecutivos de pasar los tests de la tarea sin reducir la causa raíz (o falla un test ajeno);
5. `revisor-sdd` devuelve `REPLANIFICAR` o `REESPECIFICAR`;
6. dos tareas `(P)` resultan compartir archivos o estado.

## Identificadores
- Requisitos funcionales: `RF-NNN.x` (ej. `RF-001.3` = requisito 3 de la spec 001). Nunca se reutilizan: si uno se elimina, se tacha (`~~RF-001.3~~`) indicando el motivo.
- Requisitos no funcionales: `RNF-NNN.x`. Si no pueden automatizarse, llevan `[manual]` y su procedimiento de verificación.
- Tareas: `T1`, `T2`… dentro de `tasks.md`; hallazgos de verificación: `V1`, `V2`…
- Los tests citan el requisito en su nombre (`it('RF-001.3: …')` o `def test_rf_001_3_…`). `python3 scripts/check_traceability.py` comprueba la cobertura automáticamente.

## Notación EARS (requisitos sin ambigüedad)
EARS (*Easy Approach to Requirements Syntax*) expresa cada requisito con una de seis plantillas para derivar tests de forma directa:

| Patrón | Plantilla | Cuándo usarlo | Cómo se prueba |
| :-- | :-- | :-- | :-- |
| Ubicuo | El sistema DEBERÁ … | Siempre se cumple | Invariante en cualquier estado |
| Por evento | CUANDO \<evento\>, el sistema DEBERÁ … | Reacción a una acción | Preparar → disparar evento → comprobar |
| Por estado | MIENTRAS \<estado\>, el sistema DEBERÁ … | Solo en un modo o estado | Llevar al estado → comprobar |
| No deseado | SI \<error o condición\>, ENTONCES el sistema DEBERÁ … | Errores, entradas inválidas, fallos | Test negativo: provocar el fallo |
| Opcional | DONDE \<opción activa\>, el sistema DEBERÁ … | Configuración, roles, *feature flags* | Probar con opción activa e inactiva |
| Complejo | MIENTRAS \<estado\>, CUANDO \<evento\>, el sistema DEBERÁ … | Estado + evento a la vez | Estado preparado + evento |

**De vago a verificable:**
- ✘ "El buscador debe ser rápido y tolerante."
- ✔ `RF-002.1` — CUANDO el usuario escriba en el buscador, el sistema DEBERÁ mostrar las canciones cuyo título o autor contengan el texto, sin distinguir mayúsculas ni tildes.
- ✔ `RF-002.2` — SI la búsqueda no tiene resultados, ENTONCES el sistema DEBERÁ mostrar "Sin resultados" y un botón para limpiar la búsqueda.
- ✔ `RNF-002.1` — El sistema DEBERÁ mostrar los resultados en menos de 200 ms con 1.000 canciones en un teléfono de gama media. `[manual]`

**Reglas de calidad:**
1. Un solo comportamiento por requisito (si tiene "y además", se divide en dos).
2. Observable desde afuera: describe qué ve o recibe el usuario u otro sistema, no cómo está programado.
3. Sin palabras vagas ("rápido", "fácil", "amigable", "etc.", "adecuado"). Se cuantifica o se elimina.
4. Sin tecnología (librerías, tablas o frameworks van en `plan.md`).
5. Cada requisito tiene pensados sus casos límite y de error (vacío, máximo, inválido, sin conexión, sin permiso).
