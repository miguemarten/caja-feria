import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readCss = () => fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');

test('RF-001.2: defines default carmín accent theme tokens on :root', () => {
  const css = readCss();
  assert.match(css, /:root\s*\{[\s\S]*--accent:\s*#a3262c/);
  assert.match(css, /:root\s*\{[\s\S]*--accent-strong:/);
  assert.match(css, /:root\s*\{[\s\S]*--accent-soft:/);
});

test('RF-001.6: defines explicit CSS theme overrides for all four accent themes', () => {
  const css = readCss();
  for (const theme of ['carmín', 'esmeralda', 'azul', 'grafito']) {
    const pattern = new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{[\\s\\S]*--accent:`, 'u');
    assert.match(css, pattern, `Debe existir tema '${theme}' con --accent`);
    const softPattern = new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{[\\s\\S]*--accent-soft:`, 'u');
    assert.match(css, softPattern, `Debe existir tema '${theme}' con --accent-soft`);
  }
});

test('RF-001.24: keeps tile decrement button interactive even when card is out of stock', () => {
  const css = readCss();
  assert.match(css, /\.tile\.out\s+\.tile-main\s*\{[^}]*opacity:\s*0?\.45/);
  assert.match(css, /\.tile\.out\s+\.tile-minus\s*\{[^}]*pointer-events:\s*auto/);
  assert.match(css, /\.tile\.out\s+\.tile-minus\s*\{[^}]*opacity:\s*1/);
});

test('RNF-001.1: enforces tabular-nums across prices, totals, orders, and report tables', () => {
  const css = readCss();
  assert.match(css, /font-variant-numeric:\s*tabular-nums/);
  for (const selector of ['.t-price', '.badge', '.big', '.huge', '.order .num', '.stat .v', 'td.r', '#daychip']) {
    assert.ok(css.includes(selector), `Falta selector numérico '${selector}' con soporte tabular`);
  }
});

test('RNF-001.2: enforces minimum 16px font-size on all input, select and textarea controls', () => {
  const css = readCss();
  assert.match(css, /input\s*,\s*select[\s\S]*?font-size:\s*16px/);
  assert.equal(/input[^}]*font-size:\s*(?:1[0-5]|[1-9])px/.test(css), false);
});

test('RNF-001.4: stylesheet uses zero external URLs or @import rules', () => {
  const css = readCss();
  assert.equal(/@import/i.test(css), false);
  assert.equal(/https?:\/\//i.test(css), false);
});

test('RNF-001.3 and RNF-001.5 CSS contracts: defines >=44px interactive targets and dynamic .has-cartbar spacing', () => {
  const css = readCss();
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /min-width:\s*44px/);
  assert.match(css, /body\s*\{[^}]*padding-bottom:\s*calc\(86px \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(css, /body\.has-cartbar\s*\{[^}]*padding-bottom:\s*calc\(160px \+ env\(safe-area-inset-bottom\)\)/);
});
