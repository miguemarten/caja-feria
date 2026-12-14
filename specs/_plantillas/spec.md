# Spec NNN — [Nombre de la funcionalidad]

- Estado: borrador
- Creada: AAAA-MM-DD · Actualizada: AAAA-MM-DD
- Hito: [número del ROADMAP]
- Rama: `feat/NNN-nombre`

<!-- Qué y por qué, nunca cómo: sin librerías, tablas ni frameworks (eso va en plan.md).
     Estados: borrador → clarificada → aprobada → en implementación → implementada | reemplazada por NNN -->

## 1. Contexto y problema
- Problema: [qué falta o duele hoy]
- Valor: [qué cambia para el usuario cuando esto exista]

## 2. Usuarios y escenarios
- Como [perfil], quiero [acción] para [beneficio].
- Escenario principal:
  1. [paso]
  2. [paso]

## 3. Requisitos funcionales (EARS)
<!-- Un comportamiento por requisito, observable y verificable. Ver specs/README.md. -->
- **RF-NNN.1** — CUANDO [evento], el sistema DEBERÁ [respuesta].
- **RF-NNN.2** — SI [error o condición], ENTONCES el sistema DEBERÁ [respuesta controlada].
- **RF-NNN.3** — MIENTRAS [estado], el sistema DEBERÁ [comportamiento].

## 4. Requisitos no funcionales
<!-- Rendimiento, accesibilidad, sin conexión, dispositivos, privacidad. [manual] si no se automatiza. -->
- **RNF-NNN.1** — El sistema DEBERÁ [criterio medible].

## 5. Casos límite y errores
| Caso | Comportamiento esperado | Requisito |
| :-- | :-- | :-- |
| Lista vacía |  |  |
| Valor máximo / muy largo |  |  |
| Datos inválidos o corruptos |  |  |
| Sin conexión / servicio caído |  |  |
| Usuario sin permiso |  |  |

## 6. Criterios de aceptación verificables
<!-- Contrato observable para /verificar: qué evidencia demuestra que cada bloque de requisitos está cumplido. -->
| ID | Escenario observable (Dado / Cuando / Entonces) | Evidencia esperada (test automatizado o comprobación `[manual]`) | Requisitos |
| :-- | :-- | :-- | :-- |
| CA-1 | Dado …, cuando …, entonces … | Test citando `RF-NNN.1` en verde | RF-NNN.1 |
| CA-2 | Dado error …, cuando …, entonces … | Test negativo citando `RF-NNN.2` en verde | RF-NNN.2 |

## 7. Fuera de alcance
- [Lo que esta spec explícitamente NO hace, para que ningún agente lo agregue "de paso"]

## 8. Condiciones de reespecificación
- Si durante `/planificar` o `/implementar` un requisito resulta ambiguo, contradice `docs/CONSTITUCION.md` o discrepa del código existente, se detiene la ejecución y se actualiza esta spec primero (registrando el cambio en el historial y volviendo a aprobación).

## 9. Clarificaciones
| # | Pregunta | Resolución | Fecha |
| :-- | :-- | :-- | :-- |

## 10. Historial de cambios
| Fecha | Cambio | Motivo |
| :-- | :-- | :-- |
| AAAA-MM-DD | Versión inicial | — |
