import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS,
  THEMES,
  PAYMENT_METHODS,
  DEFAULT_LOW_STOCK_THRESHOLD,
  MAX_LOW_STOCK_THRESHOLD,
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
  normalizeStoredLowStockThreshold,
  parseLowStockThresholdInput,
  previewSalePaymentChange,
  applySalePaymentChange,
  formatLowStockBadge,
  getProductTileStockAlert,
  getComboTileStockAlert,
  getCashDayStockAlert,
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

// --- Spec 002 T1: Cambio de medio de pago y umbral de stock bajo ---

const samplePaidSale = (overrides = {}) => ({
  id: 'sale-1',
  num: 14,
  day: '2026-12-16',
  ts: 1_700_000_100_000,
  lines: [{ type: 'product', refId: 'p1', name: 'Papitas Twister', unitPrice: 1000, qty: 4 }],
  subtotal: 4000,
  discount: 500,
  courtesyValue: 0,
  total: 3500,
  method: 'cash',
  received: 10000,
  change: 6500,
  note: 'Juan, gorro rojo',
  status: 'delivered',
  deliveredAt: 1_700_000_200_000,
  voided: false,
  ...overrides,
});

test('RF-002.3: rejects payment edit on voided sales, invalid objects or unknown payment methods without mutating sales', () => {
  const voidedSale = samplePaidSale({ voided: true });
  const rVoid = previewSalePaymentChange(voidedSale, 'transfer');
  assert.equal(rVoid.ok, false);

  const rNull = previewSalePaymentChange(null, 'cash');
  assert.equal(rNull.ok, false);

  const rBadMethod = previewSalePaymentChange(samplePaidSale(), 'crypto');
  assert.equal(rBadMethod.ok, false);

  const sales = [voidedSale, samplePaidSale({ id: 'sale-2', method: 'transfer', received: null, change: null })];
  const appliedVoid = applySalePaymentChange(sales, 'sale-1', 'card');
  assert.equal(appliedVoid.ok, false);
  assert.equal(appliedVoid.sales[0].method, 'cash');

  const appliedMissing = applySalePaymentChange(sales, 'unknown-id', 'card');
  assert.equal(appliedMissing.ok, false);
});

test('RF-002.4: exposes all four payment methods and previews total plus discount-removal warning when switching to courtesy', () => {
  assert.deepEqual([...PAYMENT_METHODS], ['cash', 'transfer', 'card', 'courtesy']);

  const withDiscount = samplePaidSale({ method: 'transfer', received: null, change: null, discount: 500, total: 3500 });
  const previewCard = previewSalePaymentChange(withDiscount, 'card');
  assert.equal(previewCard.ok, true);
  assert.equal(previewCard.unchanged, false);
  assert.equal(previewCard.clearsDiscountWarning, false);
  assert.equal(previewCard.nextSale.total, 3500);

  const previewCourtesy = previewSalePaymentChange(withDiscount, 'courtesy');
  assert.equal(previewCourtesy.ok, true);
  assert.equal(previewCourtesy.clearsDiscountWarning, true);
  assert.equal(previewCourtesy.previousDiscount, 500);
  assert.equal(previewCourtesy.nextSale.total, 0);
  assert.equal(previewCourtesy.nextSale.courtesyValue, 4000);
});

test('RF-002.5: switches paid sale to transfer or card preserving metadata, discount and total while clearing cash fields', () => {
  const original = samplePaidSale({ method: 'cash', discount: 500, total: 3500, received: 10000, change: 6500 });
  const res = applySalePaymentChange([original], 'sale-1', 'transfer');
  assert.equal(res.ok, true);
  assert.equal(res.sale.method, 'transfer');
  assert.equal(res.sale.id, 'sale-1');
  assert.equal(res.sale.num, 14);
  assert.equal(res.sale.day, '2026-12-16');
  assert.equal(res.sale.ts, 1_700_000_100_000);
  assert.deepEqual(res.sale.lines, original.lines);
  assert.equal(res.sale.subtotal, 4000);
  assert.equal(res.sale.discount, 500);
  assert.equal(res.sale.total, 3500);
  assert.equal(res.sale.courtesyValue, 0);
  assert.equal(res.sale.status, 'delivered');
  assert.equal(res.sale.deliveredAt, 1_700_000_200_000);
  assert.equal(res.sale.note, 'Juan, gorro rojo');
  assert.equal(res.sale.received, null);
  assert.equal(res.sale.change, null);
  // Inmutabilidad: la venta original no debe haberse mutado.
  assert.equal(original.method, 'cash');
  assert.equal(original.received, 10000);

  const toCard = applySalePaymentChange([res.sale], 'sale-1', 'card');
  assert.equal(toCard.ok, true);
  assert.equal(toCard.sale.method, 'card');
  assert.equal(toCard.sale.received, null);
  assert.equal(toCard.sale.change, null);
});

test('RF-002.6: switches transfer or card sale to cash recording exact received amount and zero change', () => {
  const fromCard = samplePaidSale({
    method: 'card',
    subtotal: 4000,
    discount: 500,
    total: 3500,
    received: null,
    change: null,
    status: 'pending',
    note: 'Mesa 2',
  });
  const res = applySalePaymentChange([fromCard], 'sale-1', 'cash');
  assert.equal(res.ok, true);
  assert.equal(res.sale.method, 'cash');
  assert.equal(res.sale.subtotal, 4000);
  assert.equal(res.sale.discount, 500);
  assert.equal(res.sale.total, 3500);
  assert.equal(res.sale.received, 3500);
  assert.equal(res.sale.change, 0);
  assert.equal(res.sale.note, 'Mesa 2');
  assert.equal(res.sale.num, 14);
  assert.equal(res.sale.status, 'pending');
});

test('RF-002.7: preserves all fields including original received and change when saving the same cash method', () => {
  const cashWithChange = samplePaidSale({ method: 'cash', total: 3500, received: 10000, change: 6500 });
  const preview = previewSalePaymentChange(cashWithChange, 'cash');
  assert.equal(preview.ok, true);
  assert.equal(preview.unchanged, true);
  assert.equal(preview.nextSale.received, 10000);
  assert.equal(preview.nextSale.change, 6500);

  const applied = applySalePaymentChange([cashWithChange], 'sale-1', 'cash');
  assert.equal(applied.ok, true);
  assert.deepEqual(applied.sale, cashWithChange);
});

test('RF-002.8: switches paid sale to courtesy setting total and discount to 0 and courtesyValue to subtotal', () => {
  const paid = samplePaidSale({ method: 'cash', subtotal: 4000, discount: 500, total: 3500, received: 5000, change: 1500 });
  const res = applySalePaymentChange([paid], 'sale-1', 'courtesy');
  assert.equal(res.ok, true);
  assert.equal(res.sale.method, 'courtesy');
  assert.equal(res.sale.total, 0);
  assert.equal(res.sale.discount, 0);
  assert.equal(res.sale.courtesyValue, 4000);
  assert.equal(res.sale.received, null);
  assert.equal(res.sale.change, null);
  assert.deepEqual(res.sale.lines, paid.lines);
  assert.equal(res.sale.num, 14);
  assert.equal(res.sale.ts, paid.ts);
  assert.equal(res.sale.status, 'delivered');
  assert.equal(res.sale.note, 'Juan, gorro rojo');
});

test('RF-002.9: switches courtesy sale to paid method restoring total to subtotal and clearing courtesyValue', () => {
  const courtesy = samplePaidSale({
    method: 'courtesy',
    subtotal: 4000,
    discount: 0,
    courtesyValue: 4000,
    total: 0,
    received: null,
    change: null,
  });

  const toTransfer = applySalePaymentChange([courtesy], 'sale-1', 'transfer');
  assert.equal(toTransfer.ok, true);
  assert.equal(toTransfer.sale.method, 'transfer');
  assert.equal(toTransfer.sale.courtesyValue, 0);
  assert.equal(toTransfer.sale.discount, 0);
  assert.equal(toTransfer.sale.total, 4000);
  assert.equal(toTransfer.sale.received, null);
  assert.equal(toTransfer.sale.change, null);
  assert.equal(toTransfer.sale.note, 'Juan, gorro rojo');

  const toCash = applySalePaymentChange([courtesy], 'sale-1', 'cash');
  assert.equal(toCash.ok, true);
  assert.equal(toCash.sale.method, 'cash');
  assert.equal(toCash.sale.courtesyValue, 0);
  assert.equal(toCash.sale.discount, 0);
  assert.equal(toCash.sale.total, 4000);
  assert.equal(toCash.sale.received, 4000);
  assert.equal(toCash.sale.change, 0);
  assert.equal(toCash.sale.num, 14);
  assert.equal(toCash.sale.status, 'delivered');
});

test('RF-002.12: defaults lowStockThreshold to 5 on initial load and normalizes missing/invalid backup values', () => {
  assert.equal(DEFAULT_LOW_STOCK_THRESHOLD, 5);
  assert.equal(MAX_LOW_STOCK_THRESHOLD, 999);
  assert.equal(createInitialState().lowStockThreshold, 5);

  for (const invalid of [undefined, null, -1, -50, 2.5, '5', NaN, Infinity, {}]) {
    assert.equal(normalizeStoredLowStockThreshold(invalid), 5);
  }
  assert.equal(normalizeStoredLowStockThreshold(1500), 999);

  const migratedLegacy = migrateState({ products: [], sales: [] });
  assert.equal(migratedLegacy.lowStockThreshold, 5);
  assert.deepEqual(migratedLegacy.settings, { eventName: 'Feria Navideña', theme: 'carmín' });

  const migratedBad = migrateState({ products: [], sales: [], lowStockThreshold: -3 });
  assert.equal(migratedBad.lowStockThreshold, 5);

  const migratedHigh = migrateState({ products: [], sales: [], lowStockThreshold: 2000 });
  assert.equal(migratedHigh.lowStockThreshold, 999);
});

test('RF-002.13: parses and preserves valid integer lowStockThreshold between 1 and 999', () => {
  assert.equal(parseLowStockThresholdInput('1'), 1);
  assert.equal(parseLowStockThresholdInput(' 12 '), 12);
  assert.equal(parseLowStockThresholdInput('999'), 999);

  const migrated = migrateState({ products: [], sales: [], lowStockThreshold: 8 });
  assert.equal(migrated.lowStockThreshold, 8);
});

test('RF-002.14: accepts 0 as lowStockThreshold to disable low-stock warning', () => {
  assert.equal(parseLowStockThresholdInput('0'), 0);
  assert.equal(normalizeStoredLowStockThreshold(0), 0);
  assert.equal(migrateState({ products: [], sales: [], lowStockThreshold: 0 }).lowStockThreshold, 0);
});

test('RF-002.15: resets empty or non-integer threshold input to default 5', () => {
  for (const badInput of ['', '   ', 'abc', '-5', '3.5', '12px']) {
    assert.equal(parseLowStockThresholdInput(badInput), 5);
  }
});

test('RF-002.16: caps threshold input values above 999 to 999', () => {
  assert.equal(parseLowStockThresholdInput('1000'), 999);
  assert.equal(parseLowStockThresholdInput('99999999999999999999'), 999);
});

test('RF-002.17: reset creates initial state with lowStockThreshold restored to 5', () => {
  const reset = createInitialState(() => 'id-1');
  assert.equal(reset.lowStockThreshold, 5);
  assert.deepEqual(reset.settings, { eventName: 'Feria Navideña', theme: 'carmín' });
});

// --- Spec 002 T2: Alertas de stock bajo y agotado en productos, combos y Caja ---

test('RF-002.18, RNF-002.1: marks product with dayRemaining <= 0 as exhausted with AGOTADO badge', () => {
  const atZero = getProductTileStockAlert({ dayRemaining: 0, inCartUnits: 0, cartQty: 0, threshold: 5 });
  assert.equal(atZero.level, 'exhausted');
  assert.equal(atZero.badgeText, 'AGOTADO');
  assert.equal(atZero.canDecrement, false);

  const negative = getProductTileStockAlert({ dayRemaining: -2, inCartUnits: 0, cartQty: 0, threshold: 5 });
  assert.equal(negative.level, 'exhausted');
  assert.equal(negative.badgeText, 'AGOTADO');
});

test('RF-002.19, RNF-002.1: marks product depleted by current cart as in-order-max and enables decrement only when cartQty >= 1', () => {
  const ownCart = getProductTileStockAlert({ dayRemaining: 3, inCartUnits: 3, cartQty: 3, threshold: 5 });
  assert.equal(ownCart.level, 'in-order-max');
  assert.equal(ownCart.badgeText, '0 más · en pedido');
  assert.equal(ownCart.available, 0);
  assert.equal(ownCart.canDecrement, true);

  // Caso de bloqueo cruzado: otro combo en el pedido consume el stock del día aunque este producto tenga cartQty = 0.
  const viaCombo = getProductTileStockAlert({ dayRemaining: 3, inCartUnits: 3, cartQty: 0, threshold: 5 });
  assert.equal(viaCombo.level, 'in-order-max');
  assert.equal(viaCombo.badgeText, '0 más · en pedido');
  assert.equal(viaCombo.canDecrement, false);

  // Si además bajaron el stock en Caja dejando available < 0 pero dayRemaining > 0, mantiene 0 más · en pedido.
  const adjustedDown = getProductTileStockAlert({ dayRemaining: 2, inCartUnits: 4, cartQty: 4, threshold: 5 });
  assert.equal(adjustedDown.level, 'in-order-max');
  assert.equal(adjustedDown.badgeText, '0 más · en pedido');
  assert.equal(adjustedDown.available, 0);
  assert.equal(adjustedDown.canDecrement, true);
});

test('RF-002.20, RNF-002.1: formats singular and plural low-stock badges when available is between 1 and threshold', () => {
  assert.equal(formatLowStockBadge(1), '¡Queda 1!');
  assert.equal(formatLowStockBadge(4), '¡Quedan 4!');
  assert.equal(formatLowStockBadge(0), '');

  const oneLeft = getProductTileStockAlert({ dayRemaining: 3, inCartUnits: 2, cartQty: 2, threshold: 5 });
  assert.equal(oneLeft.level, 'low');
  assert.equal(oneLeft.badgeText, '¡Queda 1!');
  assert.equal(oneLeft.available, 1);

  const atThreshold = getProductTileStockAlert({ dayRemaining: 5, inCartUnits: 0, cartQty: 0, threshold: 5 });
  assert.equal(atThreshold.level, 'low');
  assert.equal(atThreshold.badgeText, '¡Quedan 5!');
});

test('RF-002.14, RF-002.21: shows neutral Quedan N above threshold or when threshold is 0 while keeping AGOTADO at 0', () => {
  const normal = getProductTileStockAlert({ dayRemaining: 8, inCartUnits: 2, cartQty: 2, threshold: 5 });
  assert.equal(normal.level, 'normal');
  assert.equal(normal.badgeText, '');
  assert.equal(normal.neutralText, 'Quedan 6');
  assert.equal(normal.available, 6);

  // Con umbral 0 la alerta ámbar se desactiva pero AGOTADO sigue activo en 0.
  const disabledLow = getProductTileStockAlert({ dayRemaining: 2, inCartUnits: 0, cartQty: 0, threshold: 0 });
  assert.equal(disabledLow.level, 'normal');
  assert.equal(disabledLow.badgeText, '');
  assert.equal(disabledLow.neutralText, 'Quedan 2');

  const stillExhausted = getProductTileStockAlert({ dayRemaining: 0, inCartUnits: 0, cartQty: 0, threshold: 0 });
  assert.equal(stillExhausted.level, 'exhausted');
  assert.equal(stillExhausted.badgeText, 'AGOTADO');
});

test('RF-002.22: returns untracked state with no badge when product has no stock control', () => {
  for (const rem of [null, undefined]) {
    const alert = getProductTileStockAlert({ dayRemaining: rem, inCartUnits: 2, cartQty: 2, threshold: 5 });
    assert.equal(alert.level, 'untracked');
    assert.equal(alert.badgeText, '');
    assert.equal(alert.neutralText, '');
    assert.equal(alert.canDecrement, true);
  }
});

test('RF-002.23: returns untracked state for combos with no tracked ingredients', () => {
  const emptyCombo = getComboTileStockAlert({
    items: [],
    dayRemainingByProduct: {},
    inCartUnitsByProduct: {},
    cartQty: 0,
    threshold: 5,
  });
  assert.equal(emptyCombo.level, 'untracked');
  assert.equal(emptyCombo.badgeText, '');

  const untrackedCombo = getComboTileStockAlert({
    items: [{ productId: 'p1', qty: 3 }, { productId: 'p2', qty: 1 }],
    dayRemainingByProduct: { p1: null, p2: undefined },
    inCartUnitsByProduct: { p1: 3 },
    cartQty: 1,
    threshold: 5,
  });
  assert.equal(untrackedCombo.level, 'untracked');
  assert.equal(untrackedCombo.badgeText, '');
  assert.equal(untrackedCombo.canDecrement, true);
});

test('RF-002.24, RNF-002.1: marks combo as exhausted with AGOTADO when day stock cannot make 1 complete combo', () => {
  const res = getComboTileStockAlert({
    items: [{ productId: 'p1', qty: 3 }, { productId: 'p2', qty: 1 }],
    dayRemainingByProduct: { p1: 2, p2: 10 },
    inCartUnitsByProduct: {},
    cartQty: 0,
    threshold: 5,
  });
  assert.equal(res.level, 'exhausted');
  assert.equal(res.badgeText, 'AGOTADO');
  assert.equal(res.canDecrement, false);
});

test('RF-002.25, RNF-002.1: marks combo as in-order-max when day stock suffices but cart leaves 0 additional combos', () => {
  const ownCombo = getComboTileStockAlert({
    items: [{ productId: 'p1', qty: 3 }],
    dayRemainingByProduct: { p1: 5 },
    inCartUnitsByProduct: { p1: 3 },
    cartQty: 1,
    threshold: 5,
  });
  assert.equal(ownCombo.level, 'in-order-max');
  assert.equal(ownCombo.badgeText, '0 más · en pedido');
  assert.equal(ownCombo.available, 0);
  assert.equal(ownCombo.canDecrement, true);

  // Bloqueo cruzado: producto suelto en pedido consume stock sin que el combo esté en el pedido.
  const viaProduct = getComboTileStockAlert({
    items: [{ productId: 'p1', qty: 3 }],
    dayRemainingByProduct: { p1: 4 },
    inCartUnitsByProduct: { p1: 2 },
    cartQty: 0,
    threshold: 5,
  });
  assert.equal(viaProduct.level, 'in-order-max');
  assert.equal(viaProduct.badgeText, '0 más · en pedido');
  assert.equal(viaProduct.canDecrement, false);
});

test('RF-002.26, RNF-002.1: marks combo as low using bottleneck ingredient and grouped repeated ingredients', () => {
  // Ingrediente repetido p1 (2 + 1 = 3 por combo) con 8 disponibles -> max 2 combos; p2 sin control se ignora.
  const twoCombos = getComboTileStockAlert({
    items: [{ productId: 'p1', qty: 2 }, { productId: 'p1', qty: 1 }, { productId: 'p2', qty: 1 }],
    dayRemainingByProduct: { p1: 11, p2: null },
    inCartUnitsByProduct: { p1: 3 },
    cartQty: 1,
    threshold: 5,
  });
  assert.equal(twoCombos.level, 'low');
  assert.equal(twoCombos.available, 2);
  assert.equal(twoCombos.badgeText, '¡Quedan 2!');

  const oneCombo = getComboTileStockAlert({
    items: [{ productId: 'p1', qty: 3 }, { productId: 'p3', qty: 2 }],
    dayRemainingByProduct: { p1: 20, p3: 3 },
    inCartUnitsByProduct: {},
    cartQty: 0,
    threshold: 5,
  });
  assert.equal(oneCombo.level, 'low');
  assert.equal(oneCombo.available, 1);
  assert.equal(oneCombo.badgeText, '¡Queda 1!');
});

test('RF-002.27: marks combo above threshold or with threshold 0 as normal without stock badge', () => {
  const normal = getComboTileStockAlert({
    items: [{ productId: 'p1', qty: 2 }],
    dayRemainingByProduct: { p1: 15 },
    inCartUnitsByProduct: { p1: 2 },
    cartQty: 1,
    threshold: 5,
  });
  assert.equal(normal.level, 'normal');
  assert.equal(normal.badgeText, '');
  assert.equal(normal.available, 6);

  const disabledLow = getComboTileStockAlert({
    items: [{ productId: 'p1', qty: 2 }],
    dayRemainingByProduct: { p1: 4 },
    inCartUnitsByProduct: {},
    cartQty: 0,
    threshold: 0,
  });
  assert.equal(disabledLow.level, 'normal');
  assert.equal(disabledLow.badgeText, '');
});

test('RF-002.28, RF-002.29, RNF-002.1: computes Cash Stock del día alert levels for untracked, exhausted, low and normal', () => {
  assert.deepEqual(getCashDayStockAlert(null, 5), { level: 'untracked', badgeText: '' });
  assert.deepEqual(getCashDayStockAlert(0, 5), { level: 'exhausted', badgeText: 'AGOTADO' });
  assert.deepEqual(getCashDayStockAlert(-1, 0), { level: 'exhausted', badgeText: 'AGOTADO' });
  assert.deepEqual(getCashDayStockAlert(1, 5), { level: 'low', badgeText: 'Stock bajo' });
  assert.deepEqual(getCashDayStockAlert(5, 5), { level: 'low', badgeText: 'Stock bajo' });
  assert.deepEqual(getCashDayStockAlert(6, 5), { level: 'normal', badgeText: '' });
  assert.deepEqual(getCashDayStockAlert(2, 0), { level: 'normal', badgeText: '' });
});
