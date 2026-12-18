import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readHtml = () => fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

test('RF-001.1, RF-001.3, RF-001.4, RF-001.5, RF-001.6: links styles.css, loads ES modules and wires event/theme customization', () => {
  const html = readHtml();
  assert.match(html, /<link\s+rel="stylesheet"\s+href="styles\.css">/);
  assert.match(html, /<script\s+type="module">/);
  assert.match(html, /id="event-title"/);
  assert.match(html, /from '\.\/src\/pos-domain\.mjs'/);
  for (const symbol of ['headerTitle', 'normalizeEventName', 'normalizeTheme', 'THEMES']) {
    assert.ok(html.includes(symbol), `Falta importar/usar ${symbol}`);
  }
  assert.match(html, /data-a="save-event-name"/);
  assert.match(html, /data-a="set-theme"/);
});

test('RF-001.7: imports vector icon helper and contains zero emojis in index.html', () => {
  const html = readHtml();
  assert.match(html, /from '\.\/src\/icons\.mjs'/);
  assert.ok(html.includes('icon('), 'Debe renderizar iconos vectoriales con icon()');
  assert.equal(/\p{Extended_Pictographic}/u.test(html), false, 'index.html no debe contener emojis');
});

test('RF-001.8, RF-001.9, RF-001.10, RF-001.24: renders sibling tile-main and tile-minus actions without nested buttons', () => {
  const html = readHtml();
  assert.ok(html.includes('getTileState('));
  assert.ok(html.includes('decrementCartItem('));
  assert.match(html, /class="tile-main"/);
  assert.match(html, /class="tile-minus"[^>]*data-a="tile-dec"/);
  assert.equal(/<button[^>]*data-a="add"[^>]*>(?:(?!<\/button>)[\s\S])*?<button[^>]*data-a="tile-dec"/.test(html), false);
});

test('RF-001.11, RF-001.12, RF-001.13, RF-001.23, RF-001.25, RNF-001.5: wires unified checkout sheet, Exacto recalculation and dynamic cartbar margin', () => {
  const html = readHtml();
  for (const symbol of [
    'createUnifiedOrderCheckoutView',
    'applyUnifiedCartAction',
    'suggestCashAmounts',
    'createCheckoutState',
    'recalculateCheckout',
    'selectQuickCash',
    'inputManualCash',
  ]) {
    assert.ok(html.includes(symbol), `Falta usar ${symbol}`);
  }
  assert.match(html, /classList\.toggle\(['"]has-cartbar['"]/);
});

test('RF-001.14, RF-001.15: shows elapsed time chip on pending orders and visible-only stock products', () => {
  const html = readHtml();
  assert.ok(html.includes('formatElapsedMinutes('));
  assert.match(html, /class="order-elapsed"/);
  assert.ok(html.includes('visibleStockProducts('));
});

test('RF-001.16, RF-001.17, RF-001.18, RF-001.26, RF-001.27: eliminates all native prompt/confirm dialogs and uses integrated sheets', () => {
  const html = readHtml();
  assert.equal(/\b(?:window\.)?(?:prompt|confirm)\s*\(/.test(html), false, 'No debe usar prompt() ni confirm() nativos');
  assert.match(html, /from '\.\/src\/pos-sheets\.mjs'/);
  for (const symbol of [
    'createNumericSheet',
    'parseOpeningCashInput',
    'parseInitialStockInput',
    'parseAddStockInput',
    'createConfirmSheet',
    'normalizeVoidReason',
    'createResetConfirmSheet',
    'canConfirmFactoryReset',
    'openNestedConfirm',
    'cancelSheet',
  ]) {
    assert.ok(html.includes(symbol), `Falta integrar ${symbol}`);
  }
});

test('RF-001.19, RF-001.20, RF-001.21, RF-001.22: renders last backup indicator and validates/migrates backups safely', () => {
  const html = readHtml();
  for (const symbol of [
    'formatLastBackup',
    'validateBackupPayload',
    'createRestoreConfirmSheet',
    'migrateState',
    'createInitialState',
  ]) {
    assert.ok(html.includes(symbol), `Falta integrar ${symbol}`);
  }
});

test('RF-001.21, RF-001.22: escapes state/backup interpolations in innerHTML and guards dynamic lookup maps', () => {
  const html = readHtml();
  const nullProtoMatches = html.match(/Object\.create\(null\)/g) || [];
  assert.ok(nullProtoMatches.length >= 4, 'Debe usar Object.create(null) en mapas de soldUnits, cartUnits y summarize');
  assert.match(html, /Object\.hasOwn\(METHODS,/);

  // Ningún atributo dinámico de ID/stock/combo/día ni llamada dayLabel debe interpolarse sin esc().
  assert.equal(/data-id="\$\{(?!esc\()[^}]+\}"/.test(html), false, 'Todo data-id dinámico debe usar esc()');
  assert.equal(/data-stock="\$\{(?!esc\()[^}]+\}"/.test(html), false, 'Todo data-stock dinámico debe usar esc()');
  assert.equal(/data-ci="\$\{(?!esc\()[^}]+\}"/.test(html), false, 'Todo data-ci dinámico debe usar esc()');
  assert.equal(/data-k="\$\{(?!esc\()[^}]+\}"/.test(html), false, 'Todo data-k dinámico debe usar esc()');
  const htmlLinesWithoutTextContent = html
    .split('\n')
    .filter(line => !line.includes('.textContent ='))
    .join('\n');
  assert.equal(
    /\$\{dayLabel\(/.test(htmlLinesWithoutTextContent),
    false,
    'Todo dayLabel() en plantillas HTML debe ir envuelto en esc()',
  );
});

// --- Spec 002 T5: Integración en index.html ---

test('RF-002.1, RF-002.2, RF-002.3, RF-002.4, RF-002.5, RF-002.6, RF-002.7, RF-002.8, RF-002.9, RF-002.10, RF-002.11: wires payment editing in Pedidos and Venta registrada with integrated sheet', () => {
  const html = readHtml();
  for (const symbol of [
    'applySalePaymentChange',
    'createPaymentEditSheet',
    'selectPaymentEditMethod',
    'resolvePaymentEditReturn',
  ]) {
    assert.ok(html.includes(symbol), `Falta integrar ${symbol} en index.html`);
  }
  assert.match(html, /data-a="edit-payment"/);
  assert.match(html, /data-a="pe-method"/);
  assert.match(html, /data-a="pe-save"/);
  assert.match(html, /case\s*'edit-payment'\s*:/);
  assert.match(html, /class="order-actions"/);
  assert.match(html, /actions\s*&&\s*!s\.voided[\s\S]*data-a="edit-payment"/);
  assert.match(html, /case\s*'sale-success'\s*:[\s\S]*data-a="edit-payment"/);
  assert.match(html, /case\s*'edit-payment'\s*:[\s\S]*data-a="cancel-sheet"/);
});

test('RF-002.13, RF-002.14, RF-002.15, RF-002.16, RF-002.17: wires configurable lowStockThreshold in Ajustes with raw numeric input', () => {
  const html = readHtml();
  for (const symbol of ['DEFAULT_LOW_STOCK_THRESHOLD', 'parseLowStockThresholdInput']) {
    assert.ok(html.includes(symbol), `Falta integrar ${symbol} en index.html`);
  }
  assert.match(html, /id="low-stock-threshold"[^>]*data-raw-num="1"/);
  assert.match(html, /data-a="save-low-stock"/);
});

test('RF-002.18, RF-002.19, RF-002.20, RF-002.21, RF-002.22, RF-002.23, RF-002.24, RF-002.25, RF-002.26, RF-002.27, RF-002.28, RF-002.29, RNF-002.1: wires product, combo and Caja stock alerts with high-contrast classes and pills', () => {
  const html = readHtml();
  for (const symbol of ['getProductTileStockAlert', 'getComboTileStockAlert', 'getCashDayStockAlert']) {
    assert.ok(html.includes(symbol), `Falta integrar ${symbol} en index.html`);
  }
  for (const cls of ['stock-low', 'stock-exhausted', 'stock-order-max', 'stock-pill', 'stock-row-low', 'stock-row-exhausted']) {
    assert.ok(html.includes(cls), `Falta usar clase visual ${cls} en index.html`);
  }
});

// --- Spec 003 T5: Integración en index.html ---

test('RF-003.1, RF-003.2, RF-003.3, RF-003.4, RF-003.5, RNF-003.1: renders single-row Pedidos actions with accessible icon buttons, omits actions on voided sales and wires Venta registrada edit action', () => {
  const html = readHtml();
  assert.match(html, /class="btn [^"]*btn-deliver-main"/);
  assert.match(html, /class="btn ghost sm btn-icon-only"[^>]*aria-label="Modificar pedido #\$\{esc\(s\.num\)\}"/);
  assert.match(html, /class="btn danger sm btn-icon-only"[^>]*aria-label="Anular pedido #\$\{esc\(s\.num\)\}"[^>]*data-a="void"/);
  assert.match(html, /data-a="void"[^>]*>\$\{icon\('trash', 'ic-svg'\)\}/);
  assert.match(html, /actions\s*&&\s*!s\.voided[\s\S]*class="order-actions"/);
  assert.match(html, /case\s*'sale-success'\s*:[\s\S]*data-a="edit-payment"[^>]*>[\s\S]*Modificar pedido/);
});

test('RF-003.6, RF-003.7, RF-003.8, RF-003.9, RF-003.10, RF-003.11, RF-003.12, RF-003.13, RF-003.14, RF-003.15, RF-003.16: wires unified order edit sheet with equivalent item swap, AGOTADO badge and atomic pe-save', () => {
  const html = readHtml();
  for (const symbol of [
    'listEquivalentCandidates',
    'applySaleModification',
    'applySalePaymentChange',
    'openOrderLineSwap',
    'closeOrderLineSwap',
    'selectOrderSwapCandidate',
    'setOrderSwapQty',
    'commitOrderLineSwap',
  ]) {
    assert.ok(html.includes(symbol), `Falta integrar ${symbol} en index.html`);
  }
  assert.ok(html.includes('Sin alternativas de igual precio'), 'Debe mostrar mensaje cuando no hay alternativas de igual precio');
  assert.match(html, /class="stock-pill exhausted">AGOTADO/);
  assert.match(html, /data-a="pe-open-swap"/);
  assert.match(html, /data-a="pe-close-swap"/);
  assert.match(html, /data-a="pe-pick-swap"/);
  assert.match(html, /data-a="pe-swap-dec"/);
  assert.match(html, /data-a="pe-swap-inc"/);
  assert.match(html, /data-a="pe-apply-swap"/);
  assert.match(html, /data-a="pe-save"/);
});

test('RF-003.18, RF-003.19, RF-003.20, RF-003.21: wires configurable Point Smart 2 subtypes in Ajustes with data-raw-num inputs and validation', () => {
  const html = readHtml();
  for (const symbol of ['MAX_POINT_SUBTYPES', 'normalizeStoredPointSubtypes', 'validatePointSubtypesInput']) {
    assert.ok(html.includes(symbol), `Falta integrar ${symbol} en index.html`);
  }
  assert.match(html, /data-a="add-point-subtype"/);
  assert.match(html, /data-a="del-point-subtype"/);
  assert.match(html, /data-a="save-point-subtypes"/);
  assert.match(html, /data-ps-field="ratePct"[^>]*data-raw-num="1"/);
  assert.match(html, /data-ps-field="fixedFee"[^>]*data-raw-num="1"/);
});

test('RF-003.22, RF-003.23, RF-003.24, RF-003.25, RF-003.26, RF-003.27, RF-003.28, RF-003.29, RF-003.30, RNF-003.3: wires Point Smart 2 closing summary, validation precedence, reopen preload and Ganancia real in Reportes and .xlsx', () => {
  const html = readHtml();
  for (const symbol of [
    'evaluatePointSummaryDraft',
    'summarizePointForDays',
    'createCloseDaySheet',
    'updateCloseDayPointRow',
    'validateCloseDaySubmission',
  ]) {
    assert.ok(html.includes(symbol), `Falta integrar ${symbol} en index.html`);
  }
  assert.match(html, /data-ps-close="amount"/);
  assert.match(html, /data-ps-close="txCount"[^>]*data-raw-num="1"/);
  assert.ok(html.includes('Comisión tarjeta'), 'Debe mostrar Comisión tarjeta');
  assert.ok(html.includes('Abono neto tarjeta'), 'Debe mostrar Abono neto tarjeta');
  assert.ok(html.includes('Comisiones por tarjeta'), 'Debe mostrar Comisiones por tarjeta');
  assert.ok(html.includes('Ganancia real'), 'Debe mostrar Ganancia real en Reportes y Excel');
  assert.equal(/Point Smart 2|Mercado Pago|Tarjeta MP/i.test(html), false, 'index.html no debe mostrar marcas comerciales de máquina de pago');
  assert.equal(
    /https?:\/\/(?!schemas\.openxmlformats\.org)/i.test(html),
    false,
    'index.html no debe contener URLs externas distintas a namespaces XML',
  );
});
