# Caja Feria — instrucciones para agentes

<!-- Adoptado con kit-proyectos-agy (SDD) el 2026-12-14.
     Fuente única de instrucciones operativas para cualquier agente. Mantener < 150 líneas. -->

## Qué es
PWA estática offline-first de punto de venta (POS), cola de pedidos, control opcional de stock, gastos, arqueo de caja y reportes con exportación nativa a Excel (`.xlsx`) para ventas presenciales en ferias (iniciando en feria navideña y reutilizable en ferias/ventas futuras), publicada en GitHub Pages para usarse instalada en iPhone.

## Idioma
- Conversa y documenta en español; todo el código (nombres, archivos, commits) en inglés.
- Comentarios y docstrings en español, breves, explicando el "por qué".

## Stack
- HTML5 + CSS3 + JavaScript ES2022 vanilla (cero dependencias npm en cliente)
- Service Worker (`sw.js`) + Web App Manifest (`manifest.webmanifest`) + `localStorage` (`cajaFeria.v1`)
- Verificación: Node.js (`node --test`, `node --check`), Python 3 (`scripts/`) y Playwright global (Chromium/WebKit)

## Comandos
- Instalar: `No requiere instalación de dependencias`
- Ejecutar en desarrollo: `python3 -m http.server 8000`
- Tests (suite completa): `node --test`
- Un solo archivo de tests: `node --test tests/<archivo>.test.mjs`
- Lint y formato: `python3 scripts/check_syntax.py`
- Tipos / análisis estático: `python3 scripts/check_syntax.py`
- Build: `No requiere build (archivos estáticos en raíz para GitHub Pages)`
- Trazabilidad requisitos ↔ tests: `python3 scripts/check_traceability.py` (una spec: `python3 scripts/check_traceability.py 001`)

## Mapa del repositorio
- `index.html` · `styles.css` · `src/icons.mjs` · `src/pos-domain.mjs` · `src/pos-sheets.mjs` — aplicación PWA modular v0.2 (UI, temas, lógica pura, paneles, reportes y `.xlsx`)
- `tests/*.test.mjs` — suite automatizada `node --test` por módulos e integración UI/PWA
- `sw.js` · `manifest.webmanifest` · `icon-180.png` · `icon-512.png` — soporte offline e instalación PWA en iPhone
- `docs/CONSTITUCION.md` — principios no negociables (leer antes de proponer soluciones)
- `docs/PRODUCTO.md` · `docs/ARQUITECTURA.md` · `docs/ROADMAP.md` · `docs/decisiones/` · `docs/BITACORA.md`
- `GEMINI.md` — contexto específico de Google Antigravity y Orchestrator (importa la constitución)
- `specs/NNN-nombre/` — `spec.md` (qué y por qué) · `plan.md` (cómo) · `tasks.md` (en qué orden)
- `scripts/check_syntax.py` · `scripts/check_traceability.py` — verificación de sintaxis/PWA y trazabilidad EARS ↔ tests
- `.agents/hooks.json` + `.agents/hooks/` — guardas automáticas (protección de `main` y bloqueo de `/data/`)
- `.github/workflows/ci.yml` — integración continua (sintaxis, `node --test` y trazabilidad)
- `data/` — datos o respaldos reales locales: fuera de Git y **prohibido leerla**

## Flujo de trabajo (Spec-Driven Development proporcional)
1. **Funcionalidad nueva o cambio de comportamiento:** especificar (`spec.md`, requisitos EARS) → clarificar (`revisor-sdd`) → aprobar → planificar (`plan.md` + `tasks.md`) → auditar consistencia → aprobar → implementar **una tarea a la vez** con TDD → verificar (`revisor-sdd`).
2. **Defecto:** primero un test que lo reproduzca (rojo), luego el arreglo mínimo. Si el comportamiento correcto no estaba en la spec, se agrega primero.
3. **Trivial** (textos, estilos, docs): directo, en su rama, con la suite en verde.
4. Cada trabajo en su rama: `feat/NNN-nombre`, `fix/…`, `docs/…`, `chore/…`. Nunca en `main`.
5. Commits Conventional Commits en inglés (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`); en el cuerpo, `Refs: NNN T3` cuando aplique.

## Reglas para el agente
1. Lee `docs/CONSTITUCION.md` y la spec activa antes de proponer o modificar nada.
2. Implementa solo la tarea activa de `tasks.md`; no adelantes tareas siguientes ni ejecutes `(P)` en paralelo si comparten archivos o estado.
3. TDD: escribe el test, ejecútalo y confirma que falla por comportamiento ausente; luego el código mínimo; luego refactoriza con la suite en verde.
4. Modifica solo los archivos que declara la tarea. Si necesitas otro, **detente**, marca la tarea `[!]` y pide volver a `/planificar`.
5. Nombra los tests con el ID del requisito que verifican: `it('RF-001.2: rejects empty names', …)` o `test('RF-001.2: ...', ...)`.
6. No agregues ni actualices dependencias sin aprobación (Constitución, art. III).
7. **Detente y devuelve control a planificación/especificación** ante: desviación de archivos, contradicción spec ↔ código, 2 fallos consecutivos sin reducir la causa raíz, fallo en tests ajenos, comandos destructivos (`rm -rf`, `git reset --hard`, `push --force`), errores de red/credenciales o acciones irreversibles (deploy, push, publicar).
8. Antes de dar una tarea por terminada: comando de comprobación, suite completa y `check_syntax.py` en verde, y criterio "Hecho cuando" cumplido.
9. Al cerrar la sesión: deja `docs/BITACORA.md` con lo hecho, lo pendiente, bloqueos `[!]` y el siguiente paso concreto.

## Convenciones del proyecto
- Escapar siempre texto de usuario con `esc()` antes de insertarlo en `innerHTML`, y con `xmlEsc()` al generar XML para `.xlsx`.
- Mantener rutas relativas (`./`, `manifest.webmanifest`, `sw.js`, `icon-*.png`) para compatibilidad con el subdirectorio `/caja-feria/` en GitHub Pages.
- Cuando una nueva spec agregue o modifique lógica de dominio, extraer esa lógica a módulos ES nativos (`src/*.mjs`) para probarla con TDD mediante `node --test` en `tests/*.test.mjs`.

## Trampas conocidas
- `sw.js` solo se registra en `https:` (`location.protocol === 'https:'`); al agregar archivos estáticos nuevos hay que sumarlos a `ASSETS` en `sw.js` y subir la versión de `CACHE` (`caja-feria-v1` → `v2`, etc.) para que la PWA instalada en iPhone se actualice.
- El listener global `input` de `index.html` autoformatea con `fmt()` todo `<input inputmode="numeric">` excepto `[data-stock]`, `[data-ci]`, `[data-raw-num]`, `#cd-counted` y `#co-received`.
- En iOS Safari PWA (`standalone`), conservar `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` y `font-size >= 16px` en inputs para evitar zoom automático.
