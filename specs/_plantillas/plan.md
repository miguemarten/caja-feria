# Plan NNN — [Nombre de la funcionalidad]

- Spec: [spec.md](spec.md)
- Estado: borrador | aprobado
- Actualizado: AAAA-MM-DD

## 1. Enfoque
[Dos o tres párrafos: cómo se resolverá, qué se reutiliza de lo existente y por qué este camino.]

## 2. Verificación contra la constitución
| Artículo | ¿Cumple? | Nota |
| :-- | :-- | :-- |
| I — Spec primero | ✔ |  |
| II — Pruebas (TDD, trazabilidad) | ✔ |  |
| III — Dependencias | ✔ | Sin dependencias nuevas |
| IV — Arquitectura y mínima superficie | ✔ |  |
| V — Seguridad y datos | ✔ |  |
| VI — Contenido externo | ✔ |  |
| VII — Reglas propias | ✔ |  |

## 3. Dependencias nuevas
<!-- Borrar la tabla si no hay. Cada una requiere aprobación explícita. Licencia verificada en el registro, no de memoria. -->
| Paquete | Versión | Licencia | Para qué | Alternativa sin dependencia |
| :-- | :-- | :-- | :-- | :-- |

## 4. Archivos
| Archivo | Acción | Responsabilidad |
| :-- | :-- | :-- |
| `src/…` | crear / modificar |  |

## 5. Modelo de datos
[Tipos, tablas o esquemas nuevos o modificados. Migraciones necesarias.]

## 6. Contratos
[Firmas de funciones públicas, rutas, eventos, formato de entrada y salida, códigos de error.]

## 7. Lógica central
[Algoritmo o pseudocódigo de lo no obvio.]

## 8. Estrategia de pruebas
| Requisito | Tipo de prueba | Archivo de test |
| :-- | :-- | :-- |
| RF-NNN.1 | unitaria |  |
| RNF-NNN.1 | manual (cómo) | — |

## 9. Riesgos y seguridad
- [Entradas a validar, permisos, datos sensibles, qué puede salir mal y cómo se mitiga.]

## 10. Condiciones de replanificación y límites de paralelismo (Orchestrator)
- **Superficie permitida:** únicamente los archivos declarados en la sección 4.
- **Paralelismo `(P)`:** permitido solo entre tareas con archivos y estado estrictamente disjuntos (sin migraciones ni recursos compartidos).
- **Devolver control a `/planificar` si:**
  - completar una tarea requiere tocar un archivo fuera de la sección 4;
  - hace falta una dependencia no listada en la sección 3 o modificar un contrato de la sección 6;
  - `revisor-sdd` emite `REPLANIFICAR` o dos tareas `(P)` entran en conflicto;
  - una tarea falla 2 intentos consecutivos sin reducir la causa raíz.
- **Devolver control a `/especificar` si:** un requisito de `spec.md` es ambiguo, inviable o contradice `docs/CONSTITUCION.md`.

## 11. Decisiones
- [Decisión menor y su motivo. Si es importante (stack, datos, hosting, seguridad), crear `docs/decisiones/NNNN-…` y enlazarla aquí.]
