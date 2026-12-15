#!/usr/bin/env python3
"""Verifica sintaxis JS/JSON, scripts embebidos en HTML y recursos PWA de Caja Feria.

Usa únicamente la biblioteca estándar de Python y `node --check` para no requerir
dependencias externas. Pensado para ejecución local y en CI.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import tempfile
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class ScriptExtractor(HTMLParser):
    """Extrae bloques <script> en línea desde index.html."""

    def __init__(self) -> None:
        super().__init__()
        self._in_script = False
        self._has_src = False
        self._is_module = False
        self._buffer: list[str] = []
        self.scripts: list[tuple[str, bool]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() == "script":
            attr_dict = dict(attrs)
            self._in_script = True
            self._has_src = "src" in attr_dict
            self._is_module = (attr_dict.get("type") or "").strip().lower() == "module"
            self._buffer = []

    def handle_data(self, data: str) -> None:
        if self._in_script and not self._has_src:
            self._buffer.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() == "script" and self._in_script:
            code = "".join(self._buffer)
            if code.strip():
                self.scripts.append((code, self._is_module))
            self._in_script = False
            self._has_src = False
            self._is_module = False
            self._buffer = []


def check_zone_identifiers(errors: list[str]) -> None:
    # Evita que regresen metadatos Zone.Identifier de Windows/WSL al repositorio.
    for path in ROOT.rglob("*:Zone.Identifier"):
        if ".git" in path.parts:
            continue
        errors.append(f"Archivo metadato no permitido: {path.relative_to(ROOT)}")


def check_json_file(rel_path: str, errors: list[str]) -> object | None:
    full_path = ROOT / rel_path
    if not full_path.is_file():
        errors.append(f"Falta archivo esperado: {rel_path}")
        return None
    try:
        return json.loads(full_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        errors.append(f"JSON inválido en {rel_path}: {exc}")
        return None


def run_node_check(file_path: Path, label: str, errors: list[str]) -> None:
    result = subprocess.run(
        ["node", "--check", str(file_path)],
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        detail = result.stderr.strip() or result.stdout.strip() or "error desconocido"
        errors.append(f"Error de sintaxis JS en {label}: {detail}")


def check_manifest(errors: list[str]) -> None:
    data = check_json_file("manifest.webmanifest", errors)
    if not isinstance(data, dict):
        return
    icons = data.get("icons")
    if not isinstance(icons, list):
        errors.append("manifest.webmanifest: 'icons' debe ser una lista.")
        return
    for icon in icons:
        if not isinstance(icon, dict) or not icon.get("src"):
            errors.append("manifest.webmanifest: ícono sin 'src'.")
            continue
        src = str(icon["src"]).lstrip("./")
        if not (ROOT / src).is_file():
            errors.append(f"manifest.webmanifest: no existe el recurso '{icon['src']}'.")


def check_service_worker(errors: list[str]) -> None:
    sw_path = ROOT / "sw.js"
    if not sw_path.is_file():
        errors.append("Falta archivo esperado: sw.js")
        return
    run_node_check(sw_path, "sw.js", errors)

    content = sw_path.read_text(encoding="utf-8")
    match = re.search(r"const\s+ASSETS\s*=\s*\[(?P<body>[^\]]*)\]", content, re.DOTALL)
    if not match:
        errors.append("sw.js: no se encontró la lista 'const ASSETS = [...]'.")
        return
    assets = re.findall(r"""['"]([^'"]+)['"]""", match.group("body"))
    for asset in assets:
        if asset in ("./", "/"):
            continue
        rel = asset[2:] if asset.startswith("./") else asset.lstrip("/")
        if not (ROOT / rel).is_file():
            errors.append(f"sw.js: recurso en ASSETS no encontrado: '{asset}'.")


def check_index_html(errors: list[str]) -> None:
    index_path = ROOT / "index.html"
    if not index_path.is_file():
        errors.append("Falta archivo esperado: index.html")
        return
    parser = ScriptExtractor()
    parser.feed(index_path.read_text(encoding="utf-8"))
    if not parser.scripts:
        errors.append("index.html: no se encontraron bloques <script> para validar.")
        return

    with tempfile.TemporaryDirectory() as tmpdir:
        for idx, (script, is_module) in enumerate(parser.scripts, start=1):
            ext = "mjs" if is_module else "js"
            tmp_file = Path(tmpdir) / f"index_script_{idx}.{ext}"
            tmp_file.write_text(script, encoding="utf-8")
            run_node_check(tmp_file, f"index.html <script #{idx}>", errors)


def check_es_modules(errors: list[str]) -> None:
    # Valida la sintaxis de módulos ES y archivos de pruebas sin requerir bundler.
    targets: list[Path] = []
    src_dir = ROOT / "src"
    tests_dir = ROOT / "tests"
    if src_dir.is_dir():
        targets.extend(sorted(src_dir.glob("*.mjs")))
    if tests_dir.is_dir():
        targets.extend(sorted(tests_dir.glob("*.test.mjs")))
    for path in targets:
        run_node_check(path, str(path.relative_to(ROOT)), errors)


def main() -> int:
    errors: list[str] = []
    check_zone_identifiers(errors)
    check_json_file(".agents/hooks.json", errors)
    check_manifest(errors)
    check_service_worker(errors)
    check_index_html(errors)
    check_es_modules(errors)

    if errors:
        for err in errors:
            print(f"✘ {err}", file=sys.stderr)
        return 1

    print("✔ Sintaxis y recursos PWA verificados.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
