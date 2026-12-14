#!/usr/bin/env python3
"""Hook PreToolUse de Google Antigravity: impide editar archivos del proyecto en main/master.

Convierte la regla "nunca trabajar directo en main" en un control determinista: si la
rama actual es main o master, emite `{"decision": "deny", "reason": "..."}` por stdout
con código de salida 0 (contrato nativo de hooks de Antigravity).

No bloquea: archivos fuera del proyecto o ignorados por Git (ej. GEMINI.local.md),
repositorios sin commits, HEAD desacoplado ni proyectos con `git config kit.allowMain true`.
Cuando no bloquea emite `{}` para no alterar la política de permisos del usuario.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

PROTECTED_BRANCHES = {"main", "master"}


def git(project: Path, *args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(["git", "-C", str(project), *args], capture_output=True, text=True)


def emit(payload: dict) -> int:
    print(json.dumps(payload, ensure_ascii=False))
    return 0


def resolve_project_root(payload: dict) -> Path:
    # El script vive en <proyecto>/.agents/hooks/guard_main_branch.py; usar su ancestro
    # garantiza localizar el repo aunque la sesión arranque desde una subcarpeta.
    script_project = Path(__file__).resolve().parents[2]
    if (script_project / ".git").exists():
        return script_project
    workspace_paths = payload.get("workspacePaths") or []
    if isinstance(workspace_paths, list) and workspace_paths:
        return Path(str(workspace_paths[0])).resolve()
    return Path(str(payload.get("cwd") or os.getcwd())).resolve()


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except (json.JSONDecodeError, ValueError):
        return emit({})  # Ante una entrada inesperada, no estorbar.

    if not isinstance(payload, dict):
        return emit({})

    tool_call = payload.get("toolCall") or {}
    if not isinstance(tool_call, dict):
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
        return emit({})  # Fuera del proyecto (scratchpad, otros repos).

    branch = git(project, "symbolic-ref", "--quiet", "--short", "HEAD")
    if branch.returncode != 0 or branch.stdout.strip() not in PROTECTED_BRANCHES:
        return emit({})
    if git(project, "rev-parse", "--verify", "--quiet", "HEAD").returncode != 0:
        return emit({})  # Repositorio sin commits: aún se está inicializando.
    if git(project, "config", "--bool", "kit.allowMain").stdout.strip() == "true":
        return emit({})
    if git(project, "check-ignore", "--quiet", str(relative)).returncode == 0:
        return emit({})  # Archivos ignorados (GEMINI.local.md, .agents/local/…) no afectan la rama.

    current = branch.stdout.strip()
    return emit(
        {
            "decision": "deny",
            "reason": (
                f"Bloqueado: estás en '{current}' y este proyecto no se edita directo en {current}. "
                "Crea primero una rama según el tipo de trabajo (git switch -c feat/NNN-nombre, "
                "fix/…, docs/… o chore/…) y vuelve a intentarlo. Si el dueño del proyecto quiere "
                "permitirlo a propósito, puede ejecutar: git config kit.allowMain true"
            ),
        }
    )


if __name__ == "__main__":
    sys.exit(main())
