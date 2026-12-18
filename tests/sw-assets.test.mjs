import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const EXPECTED_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './icon-180.png',
  './icon-512.png',
  './src/icons.mjs',
  './src/pos-domain.mjs',
  './src/pos-sheets.mjs',
];

test('RNF-001.4, RF-002.10, RF-002.12, RF-003.14, RF-003.17, RF-003.30, RNF-003.3: sw.js uses caja-feria-v5 cache and caches all local static assets and ES modules with zero external URLs', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  assert.match(sw, /const\s+CACHE\s*=\s*['"]caja-feria-v5['"]\s*;/);
  assert.equal(/https?:\/\//i.test(sw), false, 'sw.js no debe contener URLs remotas');

  const match = sw.match(/const\s+ASSETS\s*=\s*\[([^\]]+)\]/s);
  assert.ok(match, 'Debe existir la lista ASSETS en sw.js');
  const assets = [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map(m => m[1]);

  assert.deepEqual(assets, EXPECTED_ASSETS);

  for (const asset of assets) {
    if (asset === './') continue;
    const rel = asset.replace(/^\.\//, '');
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `Debe existir el recurso cacheado '${rel}'`);
  }

  // Valida que toda hoja CSS y módulo ES importado desde index.html forme parte de ASSETS.
  const cssLinks = [...html.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"/g)].map(m => `./${m[1].replace(/^\.\//, '')}`);
  const esImports = [...html.matchAll(/from\s+'(\.\/src\/[^']+\.mjs)'/g)].map(m => m[1]);
  for (const required of [...cssLinks, ...esImports]) {
    assert.ok(assets.includes(required), `Falta incluir '${required}' en ASSETS de sw.js`);
  }
});
