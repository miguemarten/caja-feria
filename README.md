# Caja Feria

Aplicación web progresiva (PWA) offline-first para gestionar ventas presenciales en feria: catálogo de productos y combos, carrito y cobro con vuelto, cola de pedidos por entregar, control opcional de stock diario, registro de gastos, arqueo de caja, reportes y exportación nativa a Excel (`.xlsx`) y respaldo JSON.

## Estado
Versión base `v1` operativa (adoptada bajo metodología SDD para futuras mejoras). Ver [docs/ROADMAP.md](docs/ROADMAP.md).

## Uso y prueba en local
No requiere instalar dependencias. Para servir la aplicación localmente:

```bash
python3 -m http.server 8000
```

Luego abre `http://localhost:8000` en el navegador. *(Nota: el Service Worker `sw.js` solo se registra sobre `https:` en producción/GitHub Pages).*

## Publicación en GitHub Pages e instalación en iPhone
1. En el repositorio de GitHub, activa **Settings → Pages → Deploy from a branch** seleccionando `main` y la carpeta `/ (root)`.
2. Abre la URL publicada (`https://miguemarten.github.io/caja-feria/`) en **Safari** desde el iPhone.
3. Toca **Compartir → Agregar a inicio** para instalarla como app independiente y habilitar el uso offline.

## Verificación
```bash
python3 scripts/check_syntax.py
node --test
python3 scripts/check_traceability.py
```

## Cómo se desarrolla
Este proyecto sigue **Spec-Driven Development (SDD)** para Google Antigravity: cada funcionalidad nueva o cambio de comportamiento nace como una especificación en [`specs/`](specs/README.md), se planifica, se implementa con pruebas primero y se verifica contra sus requisitos. Las reglas no negociables están en la [constitución](docs/CONSTITUCION.md), las instrucciones operativas en [AGENTS.md](AGENTS.md) y el contexto de Antigravity/Orchestrator en [GEMINI.md](GEMINI.md).

## Documentación
- [Producto](docs/PRODUCTO.md)
- [Especificaciones](specs/)
- [Arquitectura](docs/ARQUITECTURA.md)
- [Hoja de ruta](docs/ROADMAP.md)
- [Decisiones técnicas](docs/decisiones/)
- [Registro de cambios](CHANGELOG.md)
