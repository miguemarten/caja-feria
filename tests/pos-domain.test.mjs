import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS,
  THEMES,
  normalizeEventName,
  headerTitle,
  normalizeTheme,
  formatLastBackup,
  validateBackupPayload,
  migrateState,
  createInitialState,
  visibleStockProducts,
  formatElapsedMinutes,
  CLP_DENOMINATIONS,
  decrementCartItem,
  getTileState,
  suggestCashAmounts,
  createCheckoutState,
  recalculateCheckout,
  selectQuickCash,
  inputManualCash,
} from '../src/pos-domain.mjs';

test('RF-001.1: shows Feria Navideña when no previous event setting exists', () => {
  assert.equal(DEFAULT_SETTINGS.eventName, 'Feria Navideña');
  assert.equal(headerTitle(undefined), 'Feria Navideña');
  assert.equal(headerTitle({}), 'Feria Navideña');
  assert.equal(headerTitle(createInitialState().settings), 'Feria Navideña');
});

test('RF-001.2: applies carmín as default accent theme when no setting exists', () => {
  assert.equal(DEFAULT_SETTINGS.theme, 'carmín');
  assert.equal(normalizeTheme(undefined), 'carmín');
  assert.equal(createInitialState().settings.theme, 'carmín');
});

test('RF-001.3: preserves trimmed event names between 1 and 40 characters', () => {
  assert.equal(normalizeEventName('  Feria Escolar 2027  '), 'Feria Escolar 2027');
  assert.equal(headerTitle({ eventName: '  Feria Escolar 2027  ' }), 'Feria Escolar 2027');
});

test('RF-001.4: falls back to Caja Feria when event name is empty or whitespace only', () => {
  assert.equal(headerTitle({ eventName: '' }), 'Caja Feria');
  assert.equal(headerTitle({ eventName: '    ' }), 'Caja Feria');
  assert.equal(
    headerTitle(migrateState({ products: [], sales: [], settings: { eventName: '' } }).settings),
    'Caja Feria',
  );
});

test('RF-001.5: trims outer spaces before truncating event name to 40 characters', () => {
  const input = '   Feria Navideña del Barrio Sur y Artesanías 2026   ';
  const expected = 'Feria Navideña del Barrio Sur y Artesaní';
  assert.equal(expected.length, 40);
  assert.equal(normalizeEventName(input), expected);
  assert.equal(headerTitle({ eventName: input }), expected);
});

test('RF-001.6: accepts the four allowed accent themes and falls back to carmín', () => {
  assert.deepEqual([...THEMES], ['carmín', 'esmeralda', 'azul', 'grafito']);
  for (const theme of THEMES) {
    assert.equal(normalizeTheme(theme), theme);
  }
  assert.equal(normalizeTheme('rojo'), 'carmín');
  assert.equal(normalizeTheme(null), 'carmín');
});

test('RF-001.14: formats elapsed minutes for pending orders', () => {
  const base = 1_700_000_000_000;
  assert.equal(formatElapsedMinutes(base, base), '< 1 min');
  assert.equal(formatElapsedMinutes(base, base + 59_999), '< 1 min');
  assert.equal(formatElapsedMinutes(base, base - 5_000), '< 1 min');
  assert.equal(formatElapsedMinutes(base, base + 60_000), 'Hace 1 min');
  assert.equal(formatElapsedMinutes(base, base + 12 * 60_000 + 45_000), 'Hace 12 min');
});

test('RF-001.15: filters Stock del día to visible products only', () => {
  const products = [
    { id: 'p1', name: 'Papitas', active: true },
    { id: 'p2', name: 'Empanada antigua', active: false },
    { id: 'p3', name: 'Bebidas', active: true },
  ];
  assert.deepEqual(
    visibleStockProducts(products).map(p => p.id),
    ['p1', 'p3'],
  );
  assert.deepEqual(visibleStockProducts(null), []);
});

test('RF-001.18: reset creates clean initial state with default event, theme and no backup', () => {
  let seq = 0;
  const fresh = createInitialState(() => `id-${++seq}`);
  assert.equal(fresh.version, 1);
  assert.ok(Array.isArray(fresh.products) && fresh.products.length > 0);
  assert.ok(Array.isArray(fresh.combos) && fresh.combos.length > 0);
  assert.deepEqual(fresh.days, {});
  assert.equal(fresh.currentDay, null);
  assert.deepEqual(fresh.sales, []);
  assert.deepEqual(fresh.expenses, []);
  assert.deepEqual(fresh.settings, { eventName: 'Feria Navideña', theme: 'carmín' });
  assert.equal(fresh.lastBackup, null);
});

test('RF-001.19: formats last backup timestamp or shows Sin respaldos guardados', () => {
  assert.equal(formatLastBackup(null), 'Sin respaldos guardados');
  assert.equal(formatLastBackup(undefined), 'Sin respaldos guardados');
  assert.equal(formatLastBackup(0), 'Sin respaldos guardados');
  const ts = new Date(2026, 11, 15, 9, 5).getTime();
  assert.equal(formatLastBackup(ts), '15-12-2026 09:05');
});

test('RF-001.21: migrates incomplete v1 backup preserving existing products, sales and days', () => {
  const legacyBackup = {
    products: [{ id: 'p1', name: 'Sopaipillas', price: 500, active: true }],
    sales: [{ id: 's1', day: '2026-12-14', total: 1000, lines: [] }],
    days: { '2026-12-14': { date: '2026-12-14', openingCash: 10000, nextNum: 2, closed: false } },
  };
  const migrated = migrateState(legacyBackup);
  assert.equal(migrated.version, 1);
  assert.deepEqual(migrated.products, legacyBackup.products);
  assert.deepEqual(migrated.sales, legacyBackup.sales);
  assert.deepEqual(migrated.days, legacyBackup.days);
  assert.deepEqual(migrated.combos, []);
  assert.deepEqual(migrated.expenses, []);
  assert.equal(migrated.currentDay, null);
  assert.equal(migrated.lastBackup, null);
  assert.deepEqual(migrated.settings, { eventName: 'Feria Navideña', theme: 'carmín' });

  const noisy = migrateState(
    JSON.stringify({
      products: [{ id: 'p1', name: 'A', price: 1000, active: true }],
      sales: [{ id: 's1', day: '2026-12-14', total: 1000 }],
      combos: [{ id: 'c1', name: 'Combo', price: 1000, active: true }],
      days: { '2026-12-14': { date: '2026-12-14', openingCash: 5000 } },
      unexpectedKey: 'evil',
      __proto__: { polluted: true },
    }),
  );
  assert.equal(Object.hasOwn(noisy, 'unexpectedKey'), false);
  assert.equal(Object.hasOwn(noisy, '__proto__'), false);
  assert.deepEqual(noisy.sales[0].lines, []);
  assert.deepEqual(noisy.combos[0].items, []);
});

test('RF-001.22: rejects malformed or type-invalid backup payloads without mutating state', () => {
  assert.equal(validateBackupPayload('{invalid json').ok, false);
  assert.equal(validateBackupPayload(null).ok, false);
  assert.equal(validateBackupPayload([]).ok, false);
  assert.equal(validateBackupPayload({ products: {}, sales: [] }).ok, false);
  assert.equal(validateBackupPayload({ products: [], sales: 'no' }).ok, false);
  assert.equal(validateBackupPayload({ products: [], sales: [], days: [] }).ok, false);
  assert.equal(validateBackupPayload({ products: [], sales: [], combos: {} }).ok, false);
  assert.equal(validateBackupPayload({ products: [], sales: [], combos: [null] }).ok, false);
  assert.equal(validateBackupPayload({ products: [], sales: [], expenses: ['bad'] }).ok, false);
  assert.equal(validateBackupPayload({ products: [], sales: [], days: { '2026-12-14': null } }).ok, false);

  const valid = validateBackupPayload(
    JSON.stringify({
      products: [{ id: 'p1', name: 'A', price: 1000, active: true }],
      sales: [{ id: 's1', total: 1000 }, { id: 's2', total: 2000 }],
      days: { '2026-12-14': { openingCash: 5000 } },
    }),
  );
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.summary, { salesCount: 2, daysCount: 1 });
});

test('RF-001.8: marks active card in Vender with current qty and decrement button enabled', () => {
  const tile = getTileState({
    type: 'product',
    item: { id: 'p1', price: 1000 },
    cartQty: 2,
    remainingStock: 10,
    canAddMore: true,
  });
  assert.deepEqual(tile, {
    active: true,
    qty: 2,
    outOfStock: false,
    canDecrement: true,
    canIncrement: true,
  });
});

test('RF-001.9: decrements item quantity by 1 in cart without mutating original array', () => {
  const original = [
    { type: 'product', refId: 'p1', qty: 3 },
    { type: 'combo', refId: 'c1', qty: 1 },
  ];
  const next = decrementCartItem(original, 'product', 'p1');
  assert.deepEqual(next, [
    { type: 'product', refId: 'p1', qty: 2 },
    { type: 'combo', refId: 'c1', qty: 1 },
  ]);
  assert.equal(original[0].qty, 3);
});

test('RF-001.10: removes item from cart and clears active state when quantity reaches 0', () => {
  const next = decrementCartItem([{ type: 'product', refId: 'p1', qty: 1 }], 'product', 'p1');
  assert.deepEqual(next, []);
  const tile = getTileState({
    type: 'product',
    item: { id: 'p1', price: 1000 },
    cartQty: 0,
    remainingStock: 5,
    canAddMore: true,
  });
  assert.equal(tile.active, false);
  assert.equal(tile.qty, 0);
  assert.equal(tile.canDecrement, false);
});

test('RF-001.12: suggests Exacto plus CLP denominations greater than or equal to total', () => {
  assert.deepEqual([...CLP_DENOMINATIONS], [1000, 2000, 5000, 10000, 20000]);
  assert.deepEqual(
    suggestCashAmounts(3500).map(x => [x.kind, x.value, x.label]),
    [
      ['exact', 3500, 'Exacto'],
      ['amount', 5000, '$5.000'],
      ['amount', 10000, '$10.000'],
      ['amount', 20000, '$20.000'],
    ],
  );
  assert.deepEqual(
    suggestCashAmounts(25000).map(x => [x.kind, x.value]),
    [['exact', 25000]],
  );
  assert.deepEqual(
    suggestCashAmounts(0).map(x => [x.kind, x.value]),
    [['exact', 0]],
  );
});

test('RF-001.13: recalculates received amount to new total with zero change while Exacto is active', () => {
  const initial = createCheckoutState(5000);
  const withDiscount = recalculateCheckout({ ...initial, discount: 1500 }, 5000);
  assert.equal(withDiscount.total, 3500);
  assert.equal(withDiscount.received, 3500);
  assert.equal(withDiscount.change, 0);

  const afterCartEdit = recalculateCheckout(withDiscount, 7000);
  assert.equal(afterCartEdit.total, 5500);
  assert.equal(afterCartEdit.received, 5500);
  assert.equal(afterCartEdit.change, 0);

  const fullDiscount = recalculateCheckout({ ...initial, discount: 9000 }, 5000);
  assert.equal(fullDiscount.total, 0);
  assert.equal(fullDiscount.received, 0);
  assert.equal(fullDiscount.change, 0);
});

test('RF-001.23: activates Exacto by default or when clearing field, and deactivates on manual/fixed cash', () => {
  const co0 = createCheckoutState(4000);
  assert.equal(co0.method, 'cash');
  assert.equal(co0.exactMode, true);
  assert.equal(co0.received, 4000);

  const quick = selectQuickCash(co0, 4000, 'amount', 5000);
  assert.equal(quick.exactMode, false);
  assert.equal(quick.received, 5000);
  assert.equal(quick.change, 1000);

  const manual = inputManualCash(quick, 4000, '$10.000');
  assert.equal(manual.exactMode, false);
  assert.equal(manual.received, 10000);
  assert.equal(manual.change, 6000);

  const cleared = inputManualCash(manual, 4000, '');
  assert.equal(cleared.exactMode, true);
  assert.equal(cleared.received, 4000);
  assert.equal(cleared.change, 0);

  const reExact = selectQuickCash(manual, 4000, 'exact');
  assert.equal(reExact.exactMode, true);
  assert.equal(reExact.received, 4000);
  assert.equal(reExact.change, 0);
});

test('RF-001.23: reactivates Exacto when returning to cash from another payment method', () => {
  const co0 = createCheckoutState(4000);
  const asTransfer = recalculateCheckout({ ...co0, method: 'transfer' }, 4000);
  assert.equal(asTransfer.exactMode, false);
  assert.equal(asTransfer.received, null);

  const backToCash = recalculateCheckout({ ...asTransfer, method: 'cash' }, 4000);
  assert.equal(backToCash.exactMode, true);
  assert.equal(backToCash.received, 4000);
  assert.equal(backToCash.change, 0);
});

test('RF-001.24: keeps decrement button enabled on card when remaining stock hits 0 from cart units', () => {
  const tile = getTileState({
    type: 'product',
    item: { id: 'p1', price: 1000 },
    cartQty: 3,
    remainingStock: 3,
    canAddMore: false,
  });
  assert.deepEqual(tile, {
    active: true,
    qty: 3,
    outOfStock: true,
    canDecrement: true,
    canIncrement: false,
  });
});
