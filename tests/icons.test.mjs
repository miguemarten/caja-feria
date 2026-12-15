import test from 'node:test';
import assert from 'node:assert/strict';
import { ICONS, icon } from '../src/icons.mjs';

const REQUIRED_ICONS = [
  'sell',
  'orders',
  'cash',
  'reports',
  'settings',
  'paymentCash',
  'paymentTransfer',
  'paymentCard',
  'paymentCourtesy',
  'emptyDay',
  'minus',
  'plus',
  'check',
  'undo',
  'trash',
  'edit',
  'backup',
  'restore',
  'excel',
  'warning',
  'chevronRight',
  'close',
];

const EMOJI_PATTERN = /\p{Extended_Pictographic}/u;

test('RF-001.7: exports all required functional icons as continuous stroke SVGs without emojis', () => {
  assert.deepEqual(Object.keys(ICONS).sort(), [...REQUIRED_ICONS].sort());

  for (const name of REQUIRED_ICONS) {
    const svg = icon(name, 'ic-test');
    assert.match(svg, /^<svg\b[^>]*>[\s\S]+<\/svg>$/, `Icono '${name}' debe devolver SVG completo`);
    assert.match(svg, /viewBox="0 0 24 24"/, `Icono '${name}' debe usar viewBox 24x24`);
    assert.match(svg, /aria-hidden="true"/, `Icono '${name}' debe ser decorativo para lectores`);
    assert.match(svg, /stroke="currentColor"/, `Icono '${name}' debe heredar color de trazo`);
    assert.match(svg, /fill="none"/, `Icono '${name}' debe ser de trazo continuo sin relleno sólido`);
    assert.match(svg, /class="ic-test"/, `Icono '${name}' debe aplicar la clase solicitada`);
    assert.equal(EMOJI_PATTERN.test(svg), false, `Icono '${name}' no debe contener emojis`);
  }

  assert.throws(() => icon('unknownIcon'), /Unknown icon/);
});

test('RNF-001.4: icon catalog renders locally with zero external URLs or remote references', () => {
  const forbidden = /(https?:\/\/|@import|xlink:href=["']https?:)/i;
  for (const name of Object.keys(ICONS)) {
    assert.equal(forbidden.test(ICONS[name]), false, `ICONS.${name} no debe usar URLs externas`);
    assert.equal(forbidden.test(icon(name)), false, `icon('${name}') no debe usar URLs externas`);
  }
  assert.ok(Object.keys(ICONS).length > 0, 'El catálogo de iconos no puede estar vacío');
});
