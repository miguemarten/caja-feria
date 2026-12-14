# 0001 — PWA estática sin dependencias externas

- Fecha: 2026-12-14
- Estado: aceptada
- Relacionada con: `docs/CONSTITUCION.md` (Artículos III y VII)

## Contexto
`Caja Feria` es una herramienta propia para registrar ventas en terreno (partiendo en feria navideña y reutilizable en ferias futuras). Debe hospedarse gratis en GitHub Pages, instalarse como PWA en iPhone y operar 100 % sin conexión móvil, sin requerir mantenimiento de servidores, cuentas ni cadenas de build complejas.

## Opciones consideradas
1. **PWA estática en HTML/CSS/JS vanilla sin dependencias externas (elegida)**
   - Pros: cero instalación, despliegue inmediato en GitHub Pages, funcionamiento offline nativo con Service Worker, exportación `.xlsx` autocontenida sin librerías externas, cero riesgo de dependencias obsoletas o vulnerabilidades npm.
   - Contras: el generador OOXML y el manejo del DOM están concentrados en `index.html`; las pruebas unitarias futuras requieren ir extrayendo funciones puras a módulos ES (`src/*.mjs`).
2. **SPA con framework y bundler npm (Vite + React/Svelte + SheetJS)**
   - Pros: componentes estructurados y herramientas de test integradas desde el inicio.
   - Contras: introduce `node_modules`, paso de build obligatorio, mantenimiento de dependencias y mayor peso de descarga inicial en terreno.
3. **Aplicación web con backend y base de datos en la nube**
   - Pros: respaldo automático y sincronización entre dispositivos.
   - Contras: falla sin señal en feria, exige autenticación, hosting de servidor/BD y mantenimiento continuo fuera del alcance necesario.

## Decisión
Se mantiene la arquitectura de **PWA estática sin dependencias externas** en cliente ni en herramientas de CI (usando únicamente Node.js y Python 3 nativos para verificar sintaxis, tests `node --test` y trazabilidad).

## Consecuencias
- Publicación directa en GitHub Pages desde la rama `main` con rutas relativas (`./`).
- Cualquier librería externa futura requiere un nuevo ADR aprobado explícitamente (Constitución, art. III).
- Al ser almacenamiento local (`localStorage`), la copia de seguridad depende de exportar el respaldo JSON desde Ajustes al cierre de cada jornada.
- Cuando nuevas specs bajo SDD agreguen o modifiquen lógica de negocio, esa lógica se extraerá gradualmente a `src/*.mjs` para cubrirla con `node --test`.
