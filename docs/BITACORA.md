# Bitácora de sesiones

<!-- Una entrada por sesión, la más reciente arriba. La escribe /cerrar-sesion.
     Es la memoria entre sesiones: al empezar, se lee la última entrada. -->

## 2026-12-15
- Hecho: especificación, planificación, implementación TDD (`T1`–`T7`, hallazgos `V1`–`V3`) y verificación final (`T8`, `46/46` tests, `30/30` trazabilidad, Playwright WebKit `390×844` y auditoría `revisor-sdd` `APROBADO` en convergencia y seguridad) de `001-pos-visual-redesign`; integración en `main`, publicación de versión `v0.2.0` (`CHANGELOG.md` + etiqueta anotada `v0.2.0`) y `push` a `origin/main` para actualizar GitHub Pages.
- Spec activa: ninguna (`001-pos-visual-redesign` cerrada en estado `implementada`, `11/11`).
- Pendiente: comprobar la actualización de la PWA en iPhone (`caja-feria-v2`) verificando compatibilidad con los datos locales `cajaFeria.v1` ya registrados; opcionalmente atender en una futura iteración las 3 notas menores no bloqueantes de endurecimiento defensivo de `revisor-sdd`.
- Siguiente paso: abrir `https://miguemarten.github.io/caja-feria/` en el iPhone (respaldo JSON previo recomendado por precaución) para validar la actualización offline y, para la siguiente evolución del roadmap, ejecutar `/especificar 002`.

## 2026-12-14
- Hecho: migración de `Caja Feria v1` a Spec-Driven Development (`/adoptar-sdd`) en la rama `docs/adopt-sdd`; creación de `AGENTS.md`, `GEMINI.md`, `docs/CONSTITUCION.md`, `docs/PRODUCTO.md`, `docs/ARQUITECTURA.md`, `docs/ROADMAP.md`, ADR `0001-pwa-estatica-sin-dependencias.md`, `specs/`, `scripts/check_syntax.py`, `scripts/check_traceability.py`, guardas `.agents/hooks/` y `.github/workflows/ci.yml`; eliminación de los 5 archivos `*:Zone.Identifier`.
- Spec activa: ninguna.
- Pendiente: confirmar el commit en `docs/adopt-sdd`, integrar a `main` y activar GitHub Pages para instalar la PWA en iPhone.
- Siguiente paso: confirmar el commit propuesto en `docs/adopt-sdd`, fusionar a `main` y habilitar GitHub Pages (o probar primero la PWA en WebKit); luego usar `/especificar 001` para la primera mejora post-v1.
