#!/usr/bin/env python3
"""Comprueba la trazabilidad requisito ↔ test de las specs (kit-proyectos-agy).

Lee los requisitos `RF-NNN.x` / `RNF-NNN.x` definidos en `specs/NNN-*/spec.md` y busca
en los archivos de test qué tests los citan (`RF-001.2` o `rf_001_2` en el nombre).

Uso:
    python3 scripts/check_traceability.py            # todas las specs (falla solo si una
                                                     # spec "implementada" tiene huecos)
    python3 scripts/check_traceability.py 001 003    # solo esas specs, en modo estricto
    python3 scripts/check_traceability.py --quiet    # solo resumen y problemas

Códigos de salida: 0 = sin huecos que bloqueen · 1 = requisitos sin test · 2 = error de uso.
Solo usa la biblioteca estándar para funcionar en cualquier proyecto, sea del stack que sea.
"""

from __future__ import annotations

import argparse
import os
import re
import subprocess
import sys
from dataclasses import dataclass, field
from pathlib import Path

# Definición de un requisito en spec.md: ítem de lista con el ID en negrita,
# opcionalmente tachado (~~) cuando el requisito fue eliminado.
REQUIREMENT_DEF = re.compile(
    r"^\s*[-*]\s+(?P<struck>~~)?\s*\*\*(?P<id>(?:RF|RNF)-(?P<spec>\d{3})\.(?P<num>\d+))\*\*"
)
# Cita de un requisito en un test: admite "RF-001.2" (títulos de test) y "rf_001_2"
# (nombres de función en Python). Los lookarounds evitan que RF-001.2 calce con RF-001.21.
REQUIREMENT_REF = re.compile(r"(?<![A-Za-z0-9])(rnf|rf)[-_](\d{3})[._](\d+)(?!\d)", re.IGNORECASE)
STATUS_LINE = re.compile(r"^\s*[-*]?\s*Estado:\s*(?P<status>.+?)\s*$", re.IGNORECASE)

# Archivos que cuentan como tests, en cualquier stack habitual.
TEST_PATH = re.compile(
    r"(^|/)(tests?|__tests__|e2e)/"          # carpetas de tests
    r"|\.(test|spec)\.[A-Za-z0-9]+$"         # foo.test.ts, foo.spec.js, foo.test.svelte.ts
    r"|(^|/)test_[^/]+\.py$|_test\.(py|go)$"  # pytest y Go
)
SKIPPED_DIRS = {
    ".git", ".agents", "node_modules", ".venv", "venv", "dist", "build", ".svelte-kit", ".next",
    "coverage", "__pycache__", ".pytest_cache", "data", "specs", "docs", ".wrangler",
}
MAX_TEST_FILE_BYTES = 2_000_000
BLOCKING_STATUSES = ("implementada",)


@dataclass
class Requirement:
    id: str
    manual: bool
    removed: bool
    tests: set[str] = field(default_factory=set)


@dataclass
class Spec:
    number: str
    folder: str
    status: str
    requirements: dict[str, Requirement] = field(default_factory=dict)
    warnings: list[str] = field(default_factory=list)


def normalize(prefix: str, spec: str, num: str) -> str:
    # Lleva rf_001_02 y RF-001.2 a la misma forma canónica: RF-001.2
    return f"{prefix.upper()}-{spec}.{int(num)}"


def parse_spec(spec_dir: Path) -> Spec | None:
    spec_file = spec_dir / "spec.md"
    if not spec_file.is_file():
        return None
    number = spec_dir.name[:3]
    spec = Spec(number=number, folder=spec_dir.name, status="(sin estado)")
    for line in spec_file.read_text(encoding="utf-8", errors="replace").splitlines():
        status_match = STATUS_LINE.match(line)
        if status_match and spec.status == "(sin estado)":
            spec.status = status_match.group("status").split("·")[0].strip().lower()
            continue
        match = REQUIREMENT_DEF.match(line)
        if not match:
            continue
        req_id = normalize(match.group("id").split("-")[0], match.group("spec"), match.group("num"))
        if match.group("spec") != number:
            spec.warnings.append(f"{req_id} está en la spec {number}: su número debería ser {number}.")
        if req_id in spec.requirements:
            spec.warnings.append(f"{req_id} está definido más de una vez.")
        spec.requirements[req_id] = Requirement(
            id=req_id,
            manual="[manual]" in line.lower(),
            removed=bool(match.group("struck")),
        )
    return spec


def list_project_files(root: Path) -> list[str]:
    # Con Git se respetan .gitignore y los archivos nuevos aún sin commit.
    try:
        output = subprocess.run(
            ["git", "ls-files", "--cached", "--others", "--exclude-standard"],
            cwd=root, capture_output=True, text=True, check=True,
        ).stdout
        files = [line for line in output.splitlines() if line]
        if files:
            return files
    except (OSError, subprocess.CalledProcessError):
        pass
    found = []
    for current, dirs, names in os.walk(root):
        dirs[:] = [d for d in dirs if d not in SKIPPED_DIRS]
        for name in names:
            found.append(str((Path(current) / name).relative_to(root)).replace(os.sep, "/"))
    return found


def is_test_file(path: str) -> bool:
    top = path.split("/", 1)[0]
    if top in SKIPPED_DIRS or any(part in SKIPPED_DIRS for part in path.split("/")[:-1]):
        return False
    return bool(TEST_PATH.search(path))


def collect_references(root: Path) -> dict[str, set[str]]:
    references: dict[str, set[str]] = {}
    for path in filter(is_test_file, list_project_files(root)):
        full = root / path
        try:
            if full.stat().st_size > MAX_TEST_FILE_BYTES:
                continue
            content = full.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        for prefix, spec, num in REQUIREMENT_REF.findall(content):
            references.setdefault(normalize(prefix, spec, num), set()).add(path)
    return references


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Trazabilidad requisitos ↔ tests de specs/.")
    parser.add_argument("specs", nargs="*", help="números de spec a revisar en modo estricto (ej. 001)")
    parser.add_argument("--root", default=".", help="raíz del proyecto (por defecto, la actual)")
    parser.add_argument("--quiet", action="store_true", help="muestra solo el resumen y los problemas")
    args = parser.parse_args(argv)

    root = Path(args.root).resolve()
    specs_dir = root / "specs"
    if not specs_dir.is_dir():
        print("No hay carpeta specs/: nada que comprobar.")
        return 0

    wanted = {s.zfill(3) for s in args.specs}
    if any(not s.isdigit() for s in wanted):
        print("Los números de spec deben ser dígitos, ej.: 001", file=sys.stderr)
        return 2

    specs = []
    for spec_dir in sorted(p for p in specs_dir.iterdir() if p.is_dir() and re.match(r"\d{3}-", p.name)):
        if wanted and spec_dir.name[:3] not in wanted:
            continue
        spec = parse_spec(spec_dir)
        if spec:
            specs.append(spec)
    missing_wanted = wanted - {s.number for s in specs}
    if missing_wanted:
        print(f"No encontré specs con número: {', '.join(sorted(missing_wanted))}", file=sys.stderr)
        return 2
    if not specs:
        print("Aún no hay specs con requisitos.")
        return 0

    references = collect_references(root)
    defined = set()
    blocking_gaps = 0
    total_gaps = 0

    for spec in specs:
        strict = bool(wanted) or spec.status.startswith(BLOCKING_STATUSES)
        active = [r for r in spec.requirements.values() if not r.removed]
        for req in active:
            req.tests = references.get(req.id, set())
            defined.add(req.id)
        defined.update(r.id for r in spec.requirements.values())
        automated = [r for r in active if not r.manual]
        covered = [r for r in automated if r.tests]
        gaps = [r for r in automated if not r.tests]
        total_gaps += len(gaps)
        if strict:
            blocking_gaps += len(gaps)

        mark = "✔" if not gaps else ("✘" if strict else "…")
        print(f"\n{mark} {spec.folder} [{spec.status}] — {len(covered)}/{len(automated)} requisitos con test"
              + (f", {sum(r.manual for r in active)} manual(es)" if any(r.manual for r in active) else ""))
        for warning in spec.warnings:
            print(f"   ⚠ {warning}")
        for req in active:
            if req.manual:
                if not args.quiet:
                    print(f"   ◌ {req.id}  verificación manual")
            elif req.tests:
                if not args.quiet:
                    print(f"   ✔ {req.id}  {', '.join(sorted(req.tests))}")
            else:
                print(f"   ✘ {req.id}  sin test")

    # Citas en tests a requisitos que no existen (erratas o requisitos eliminados).
    checked_numbers = {s.number for s in specs}
    orphans = sorted(
        ref for ref in references
        if ref not in defined and (not wanted or ref.split("-")[1][:3] in checked_numbers)
    )
    if orphans:
        print("\n⚠ Tests que citan requisitos inexistentes:")
        for ref in orphans:
            print(f"   {ref}  en {', '.join(sorted(references[ref]))}")

    print(f"\nResumen: {len(specs)} spec(s), {total_gaps} requisito(s) sin test"
          + (f", {blocking_gaps} bloqueante(s)." if blocking_gaps else "."))
    return 1 if blocking_gaps else 0


if __name__ == "__main__":
    sys.exit(main())
