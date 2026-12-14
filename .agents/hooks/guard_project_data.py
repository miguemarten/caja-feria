#!/usr/bin/env python3
"""Hook PreToolUse de Google Antigravity: protege /data/, .env* y /secrets/ del proyecto.

Refuerza el Artículo V de `docs/CONSTITUCION.md` a nivel de proyecto: impide que el agente
lea datos reales en la carpeta raíz `/data/` (sin bloquear `src/lib/data/`), archivos `.env*`
(excepto `.env.example`/`.sample`/`.template`) ni `secrets/`.

Usa el contrato nativo de Antigravity: salida 0 y `{"decision": "deny", "reason": "..."}`
cuando bloquea, o `{}` cuando no interfiere.
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

ALLOWED_ENV_NAMES = {".env.example", ".env.sample", ".env.template"}


def emit(payload: dict) -> int:
    print(json.dumps(payload, ensure_ascii=False))
    return 0


def resolve_project_root(payload: dict) -> Path:
    script_project = Path(__file__).resolve().parents[2]
    if (script_project / ".git").exists() or (script_project / ".agents").exists():
        return script_project
    workspace_paths = payload.get("workspacePaths") or []
    if isinstance(workspace_paths, list) and workspace_paths:
        return Path(str(workspace_paths[0])).resolve()
    return Path(str(payload.get("cwd") or os.getcwd())).resolve()


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except (json.JSONDecodeError, ValueError):
        return emit({})

    if not isinstance(payload, dict):
        return emit({})

    tool_call = payload.get("toolCall") or {}
    if not isinstance(tool_call, dict) or tool_call.get("name") != "read_file":
        return emit({})

    args = tool_call.get("args") or {}
    if not isinstance(args, dict):
        return emit({})

    target = args.get("Path") or args.get("path")
    if not target:
        return emit({})

    project = resolve_project_root(payload)
    base_dir = Path(str(payload.get("cwd") or project)).resolve()
    target_path = Path(str(target))
    if not target_path.is_absolute():
        target_path = base_dir / target_path
    target_path = target_path.resolve()

    try:
        relative = target_path.relative_to(project)
    except ValueError:
        return emit({})

    parts_lower = [part.lower() for part in relative.parts]
    name_lower = relative.name.lower()

    if parts_lower and parts_lower[0] == "data":
        return emit(
            {
                "decision": "deny",
                "reason": (
                    f"Bloqueado por Constitución (art. V): la carpeta raíz '/data/' contiene datos "
                    f"reales y está prohibido leerla ('{relative.as_posix()}'). Usa datos ficticios en tests."
                ),
            }
        )

    if name_lower not in ALLOWED_ENV_NAMES and (name_lower == ".env" or name_lower.startswith(".env.")):
        return emit(
            {
                "decision": "deny",
                "reason": (
                    f"Bloqueado por seguridad: no se permite leer '{relative.as_posix()}'. "
                    "Consulta '.env.example' para conocer los nombres de las variables."
                ),
            }
        )

    if "secrets" in parts_lower:
        return emit(
            {
                "decision": "deny",
                "reason": (
                    f"Bloqueado por seguridad: el directorio 'secrets/' está protegido "
                    f"('{relative.as_posix()}')."
                ),
            }
        )

    return emit({})


if __name__ == "__main__":
    sys.exit(main())
