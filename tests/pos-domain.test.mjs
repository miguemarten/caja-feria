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
  computeMaxSwappableUnits,
  listEquivalentCandidates,
  applyDraftLineSwap,
  previewSaleModification,
  applySaleModification,
  DEFAULT_POINT_SUBTYPES,
  createDefaultPointSubtypes,
  validatePointSubtypesInput,
  normalizeStoredPointSubtypes,
  calculatePointSubtypeFee,
  sanitizeStoredPointSummary,
  buildCloseDayPointRows,
  evaluatePointSummaryDraft,
  summarizePointForDays,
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

// --- Spec 003 T1: Intercambio por precio equivalente y modificación atómica de ventas ---

test('RF-003.2: rejects sale modification preview and application on voided or invalid sales', () => {
  const voidedSale = {
    id: 's-void',
    num: 3,
    method: 'cash',
    subtotal: 2000,
    discount: 0,
    courtesyValue: 0,
    total: 2000,
    received: 2000,
    change: 0,
    voided: true,
    lines: [{ type: 'product', refId: 'p1', name: 'Empanada de queso', unitPrice: 2000, qty: 1 }],
  };

  assert.equal(previewSaleModification(null).ok, false);
  assert.equal(previewSaleModification(voidedSale, { nextMethod: 'transfer' }).ok, false);

  const sales = [voidedSale];
  const applied = applySaleModification(sales, 's-void', { nextMethod: 'transfer' });
  assert.equal(applied.ok, false);
  assert.equal(applied.sales[0].method, 'cash');
  assert.notEqual(applied.sales, sales);

  const missing = applySaleModification(sales, 'nope', { nextMethod: 'card' });
  assert.equal(missing.ok, false);
});

test('RF-003.7, RF-003.8: lists only visible products and combos with identical unit price > 0 excluding source item, or empty when none exist', () => {
  const products = [
    { id: 'p1', name: 'Empanada de queso', price: 2000, active: true },
    { id: 'p2', name: 'Empanada de mechada', price: 2000, active: true },
    { id: 'p3', name: 'Empanada oculta', price: 2000, active: false },
    { id: 'p4', name: 'Bebida', price: 1500, active: true },
    { id: 'p5', name: 'Salsa gratis', price: 0, active: true },
  ];
  const combos = [
    { id: 'c1', name: '2 Sopaipillas + Bebida', price: 2000, active: true, items: [{ productId: 'p6', qty: 2 }] },
    { id: 'c2', name: 'Combo oculto', price: 2000, active: false, items: [{ productId: 'p6', qty: 2 }] },
  ];
  const sourceLine = { type: 'product', refId: 'p1', name: 'Empanada de queso', unitPrice: 2000, qty: 1 };
  const candidates = listEquivalentCandidates({
    sourceLine,
    draftLines: [sourceLine],
    originalLines: [sourceLine],
    products,
    combos,
    dayRemainingByProduct: { p1: 5, p2: 3, p6: 4 },
  });

  assert.deepEqual(
    candidates.map(c => ({ key: c.key, type: c.type, refId: c.refId, maxSwappable: c.maxSwappable, exhausted: c.exhausted })),
    [
      { key: 'product:p2', type: 'product', refId: 'p2', maxSwappable: 1, exhausted: false },
      { key: 'combo:c1', type: 'combo', refId: 'c1', maxSwappable: 1, exhausted: false },
    ],
  );
  assert.deepEqual(candidates[1].items, [{ productId: 'p6', qty: 2 }]);

  const noAlternatives = listEquivalentCandidates({
    sourceLine: { type: 'product', refId: 'p4', name: 'Bebida', unitPrice: 1500, qty: 1 },
    draftLines: [{ type: 'product', refId: 'p4', name: 'Bebida', unitPrice: 1500, qty: 1 }],
    originalLines: [{ type: 'product', refId: 'p4', name: 'Bebida', unitPrice: 1500, qty: 1 }],
    products,
    combos,
    dayRemainingByProduct: {},
  });
  assert.deepEqual(noAlternatives, []);

  // Precio $0 en la línea origen no ofrece candidatos aunque existan ítems con precio $0.
  const zeroLine = listEquivalentCandidates({
    sourceLine: { type: 'product', refId: 'p5', name: 'Salsa gratis', unitPrice: 0, qty: 1 },
    draftLines: [{ type: 'product', refId: 'p5', name: 'Salsa gratis', unitPrice: 0, qty: 1 }],
    originalLines: [{ type: 'product', refId: 'p5', name: 'Salsa gratis', unitPrice: 0, qty: 1 }],
    products: [...products, { id: 'p7', name: 'Otra gratis', price: 0, active: true }],
    combos: [],
    dayRemainingByProduct: {},
  });
  assert.deepEqual(zeroLine, []);
});

test('RF-003.9, RF-003.11: computes max swappable units releasing source ingredients (including shared combo ingredients) and marks <= 0 or negative stock as exhausted', () => {
  const combos = [
    {
      id: 'cA',
      name: 'Combo A (Emp + Bebida)',
      price: 3000,
      active: true,
      items: [{ productId: 'emp', qty: 1 }, { productId: 'beb', qty: 1 }],
    },
    {
      id: 'cB',
      name: 'Combo B (3 Sop + Bebida)',
      price: 3000,
      active: true,
      items: [{ productId: 'sop', qty: 3 }, { productId: 'beb', qty: 1 }],
    },
  ];

  // Caso compartido: la última Bebida (dayRemaining: 0) está dentro de Combo A; al cambiar a Combo B se libera y alcanza para 1.
  const comboALine = {
    type: 'combo',
    refId: 'cA',
    name: 'Combo A (Emp + Bebida)',
    unitPrice: 3000,
    qty: 1,
    items: [{ productId: 'emp', qty: 1 }, { productId: 'beb', qty: 1 }],
  };
  const sharedSwap = computeMaxSwappableUnits({
    sourceLine: comboALine,
    candidate: { type: 'combo', refId: 'cB', unitPrice: 3000, items: combos[1].items },
    draftLines: [comboALine],
    originalLines: [comboALine],
    dayRemainingByProduct: { emp: 0, beb: 0, sop: 5 },
    combos,
  });
  assert.equal(sharedSwap, 1);

  // Stock negativo manual en Bebida: ni liberando 1 de Combo A alcanza (0 - 2 = -2), queda agotado.
  const negativeStockSwap = computeMaxSwappableUnits({
    sourceLine: comboALine,
    candidate: { type: 'combo', refId: 'cB', unitPrice: 3000, items: combos[1].items },
    draftLines: [comboALine],
    originalLines: [comboALine],
    dayRemainingByProduct: { emp: 0, beb: -2, sop: 10 },
    combos,
  });
  assert.equal(negativeStockSwap, 0);

  // Línea de 3 unidades donde la alternativa solo tiene 2 unidades disponibles y otra está en 0.
  const multiLine = { type: 'product', refId: 'p1', name: 'Empanada queso', unitPrice: 2000, qty: 3 };
  const cands = listEquivalentCandidates({
    sourceLine: multiLine,
    draftLines: [multiLine],
    originalLines: [multiLine],
    products: [
      { id: 'p1', name: 'Empanada queso', price: 2000, active: true },
      { id: 'p2', name: 'Empanada mechada', price: 2000, active: true },
      { id: 'p3', name: 'Empanada camarón', price: 2000, active: true },
    ],
    combos: [],
    dayRemainingByProduct: { p1: 4, p2: 2, p3: 0 },
  });
  assert.deepEqual(
    cands.map(c => ({ refId: c.refId, maxSwappable: c.maxSwappable, exhausted: c.exhausted })),
    [
      { refId: 'p2', maxSwappable: 2, exhausted: false },
      { refId: 'p3', maxSwappable: 0, exhausted: true },
    ],
  );

  // Segundo intercambio en el mismo borrador respeta lo ya consumido por draftLines.
  const draftAfterOne = [
    { type: 'product', refId: 'p1', name: 'Empanada queso', unitPrice: 2000, qty: 2 },
    { type: 'product', refId: 'p2', name: 'Empanada mechada', unitPrice: 2000, qty: 1 },
  ];
  const remainingSwap = computeMaxSwappableUnits({
    sourceLine: draftAfterOne[0],
    candidate: { type: 'product', refId: 'p2', unitPrice: 2000 },
    draftLines: draftAfterOne,
    originalLines: [multiLine],
    dayRemainingByProduct: { p1: 4, p2: 2 },
  });
  assert.equal(remainingSwap, 1);
});

test('RF-003.10, RF-003.12: swaps 1 or N units in draftLines removing depleted source line, consolidating matching destination lines and snapshotting combo items', () => {
  const original = [
    { type: 'product', refId: 'p1', name: 'Queso', unitPrice: 2000, qty: 3 },
  ];
  const dayRemainingByProduct = { p1: 5, p2: 4, sop: 10 };

  // Cambio parcial de 1 unidad hacia p2: crea nueva línea y deja 2 en p1.
  const step1 = applyDraftLineSwap({
    draftLines: original,
    lineIndex: 0,
    candidate: { type: 'product', refId: 'p2', name: 'Mechada', unitPrice: 2000 },
    qty: 1,
    originalLines: original,
    dayRemainingByProduct,
  });
  assert.equal(step1.ok, true);
  assert.deepEqual(step1.lines, [
    { type: 'product', refId: 'p1', name: 'Queso', unitPrice: 2000, qty: 2 },
    { type: 'product', refId: 'p2', name: 'Mechada', unitPrice: 2000, qty: 1 },
  ]);

  // Segundo cambio de 1 unidad hacia p2: consolida sumando en la línea existente.
  const step2 = applyDraftLineSwap({
    draftLines: step1.lines,
    lineIndex: 0,
    candidate: { type: 'product', refId: 'p2', name: 'Mechada', unitPrice: 2000 },
    qty: 1,
    originalLines: original,
    dayRemainingByProduct,
  });
  assert.equal(step2.ok, true);
  assert.deepEqual(step2.lines, [
    { type: 'product', refId: 'p1', name: 'Queso', unitPrice: 2000, qty: 1 },
    { type: 'product', refId: 'p2', name: 'Mechada', unitPrice: 2000, qty: 2 },
  ]);

  // Última unidad hacia combo c1: elimina la línea origen que llega a 0 y clona items del combo.
  const comboCand = {
    type: 'combo',
    refId: 'c1',
    name: '2 Sopaipillas',
    unitPrice: 2000,
    items: [{ productId: 'sop', qty: 2 }],
  };
  const step3 = applyDraftLineSwap({
    draftLines: step2.lines,
    lineIndex: 0,
    candidate: comboCand,
    qty: 1,
    originalLines: original,
    dayRemainingByProduct,
  });
  assert.equal(step3.ok, true);
  assert.deepEqual(step3.lines, [
    { type: 'product', refId: 'p2', name: 'Mechada', unitPrice: 2000, qty: 2 },
    { type: 'combo', refId: 'c1', name: '2 Sopaipillas', unitPrice: 2000, qty: 1, items: [{ productId: 'sop', qty: 2 }] },
  ]);
  assert.notEqual(step3.lines[1].items, comboCand.items);

  // Rechaza exceder stock o precio distinto.
  assert.equal(
    applyDraftLineSwap({
      draftLines: original,
      lineIndex: 0,
      candidate: { type: 'product', refId: 'p2', name: 'Mechada', unitPrice: 2000 },
      qty: 5,
      originalLines: original,
      dayRemainingByProduct,
    }).ok,
    false,
  );
  assert.equal(
    applyDraftLineSwap({
      draftLines: original,
      lineIndex: 0,
      candidate: { type: 'product', refId: 'pX', name: 'Otro precio', unitPrice: 1500 },
      qty: 1,
      originalLines: original,
      dayRemainingByProduct,
    }).ok,
    false,
  );
});

test('RF-003.6, RF-003.13, RF-003.14: previews and applies line-only, payment-only and combined atomic sale modifications preserving metadata and subtotal invariant', () => {
  const baseSale = {
    id: 'sale-10',
    num: 10,
    day: '2026-12-17',
    ts: 1700000000000,
    lines: [
      { type: 'product', refId: 'p1', name: 'Empanada de queso', unitPrice: 2000, qty: 2 },
    ],
    subtotal: 4000,
    discount: 500,
    courtesyValue: 0,
    total: 3500,
    method: 'cash',
    received: 5000,
    change: 1500,
    note: 'Mesa 2',
    status: 'delivered',
    deliveredAt: 1700000050000,
    voided: false,
  };
  const swappedLines = [
    { type: 'product', refId: 'p1', name: 'Empanada de queso', unitPrice: 2000, qty: 1 },
    { type: 'product', refId: 'p2', name: 'Empanada de mechada', unitPrice: 2000, qty: 1 },
  ];

  // 1) Solo cambio de ítems conserva intacto efectivo/vuelto, descuento, total y metadatos.
  const lineOnly = previewSaleModification(baseSale, { nextLines: swappedLines });
  assert.equal(lineOnly.ok, true);
  assert.equal(lineOnly.linesChanged, true);
  assert.equal(lineOnly.paymentChanged, false);
  assert.equal(lineOnly.unchanged, false);
  assert.equal(lineOnly.nextSale.num, 10);
  assert.equal(lineOnly.nextSale.ts, 1700000000000);
  assert.equal(lineOnly.nextSale.subtotal, 4000);
  assert.equal(lineOnly.nextSale.discount, 500);
  assert.equal(lineOnly.nextSale.total, 3500);
  assert.equal(lineOnly.nextSale.received, 5000);
  assert.equal(lineOnly.nextSale.change, 1500);
  assert.equal(lineOnly.nextSale.note, 'Mesa 2');
  assert.equal(lineOnly.nextSale.status, 'delivered');
  assert.equal(lineOnly.nextSale.deliveredAt, 1700000050000);
  assert.deepEqual(lineOnly.nextSale.lines, swappedLines);

  // 2) Cambio combinado atómico (ítems + medio de pago hacia Cortesía).
  const combined = applySaleModification([baseSale], 'sale-10', {
    nextMethod: 'courtesy',
    nextLines: swappedLines,
  });
  assert.equal(combined.ok, true);
  assert.equal(combined.sale.method, 'courtesy');
  assert.equal(combined.sale.total, 0);
  assert.equal(combined.sale.discount, 0);
  assert.equal(combined.sale.courtesyValue, 4000);
  assert.equal(combined.sale.received, null);
  assert.equal(combined.sale.change, null);
  assert.deepEqual(combined.sale.lines, swappedLines);

  // 3) Rechaza alterar el subtotal o dejar líneas vacías.
  assert.equal(
    previewSaleModification(baseSale, {
      nextLines: [{ type: 'product', refId: 'p1', name: 'Empanada', unitPrice: 1500, qty: 2 }],
    }).ok,
    false,
  );
  assert.equal(previewSaleModification(baseSale, { nextLines: [] }).ok, false);

  // 4) Compatibilidad retroactiva cuando sale.lines es undefined (casos legacy Spec 002).
  const legacySale = { id: 'leg-1', num: 1, method: 'transfer', subtotal: 3000, discount: 0, total: 3000, voided: false };
  const legacyMod = previewSaleModification(legacySale, { nextMethod: 'cash' });
  assert.equal(legacyMod.ok, true);
  assert.equal(legacyMod.linesChanged, false);
  assert.equal(legacyMod.paymentChanged, true);
  assert.equal(legacyMod.nextSale.received, 3000);
});

// --- Spec 003 T2: Subtipos Point Smart 2, comisiones, reapertura y ganancia real ---

test('RF-003.17, RF-003.21: initializes and resets the 3 default Point Smart 2 subtypes and normalizes missing or invalid backup subtype lists without altering legacy days', () => {
  assert.deepEqual(
    DEFAULT_POINT_SUBTYPES.map(s => ({ id: s.id, name: s.name, ratePct: s.ratePct, fixedFee: s.fixedFee, plusVat: s.plusVat })),
    [
      { id: 'debit', name: 'Débito', ratePct: 0, fixedFee: 0, plusVat: false },
      { id: 'credit', name: 'Crédito', ratePct: 0, fixedFee: 0, plusVat: false },
      { id: 'prepaid', name: 'Prepago / QR', ratePct: 0, fixedFee: 0, plusVat: false },
    ],
  );

  const initial = createInitialState(() => 'u-1');
  assert.deepEqual(initial.pointSubtypes, createDefaultPointSubtypes());
  assert.deepEqual(initial.settings, { eventName: 'Feria Navideña', theme: 'carmín' });

  for (const invalid of [undefined, null, [], 'bad', [{ name: '' }], [{ id: 'a', name: 'Débito', ratePct: 105, fixedFee: 0, plusVat: false }]]) {
    assert.deepEqual(normalizeStoredPointSubtypes(invalid), createDefaultPointSubtypes());
  }

  // Arreglo > 8 o con nombres duplicados cae a los 3 por defecto.
  const tooMany = Array.from({ length: 9 }, (_, i) => ({ id: `s${i}`, name: `Tipo ${i}`, ratePct: 1, fixedFee: 0, plusVat: false }));
  assert.deepEqual(normalizeStoredPointSubtypes(tooMany), createDefaultPointSubtypes());

  const duplicated = [
    { id: 's1', name: 'Débito', ratePct: 1.5, fixedFee: 0, plusVat: false },
    { id: 's2', name: 'débito', ratePct: 2.5, fixedFee: 0, plusVat: false },
  ];
  assert.deepEqual(normalizeStoredPointSubtypes(duplicated), createDefaultPointSubtypes());

  // Migrar respaldo antiguo sin pointSubtypes ni pointSummary conserva days idéntico.
  const legacyDays = { '2026-12-14': { date: '2026-12-14', openingCash: 10000, closed: true, countedCash: 25000 } };
  const migrated = migrateState({ products: [], sales: [], days: legacyDays });
  assert.deepEqual(migrated.pointSubtypes, createDefaultPointSubtypes());
  assert.deepEqual(migrated.days, legacyDays);
  assert.equal(Object.hasOwn(migrated.days['2026-12-14'], 'pointSummary'), false);
});

test('RF-003.18, RF-003.19: validates and normalizes 1..8 Point Smart 2 subtypes accepting comma/dot decimals and rejects empty, >30 chars, duplicate names, invalid rates or non-integer fixed fees', () => {
  const valid = validatePointSubtypesInput(
    [
      { id: 'debit', name: '  Débito  ', ratePct: '1,49', fixedFee: '0', plusVat: true },
      { id: '', name: 'Crédito', ratePct: '2.99', fixedFee: '999999', plusVat: false },
      { id: 'qr', name: 'QR', ratePct: '0', fixedFee: '', plusVat: false },
    ],
    () => 'new-id',
  );
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.subtypes, [
    { id: 'debit', name: 'Débito', ratePct: 1.49, fixedFee: 0, plusVat: true },
    { id: 'new-id', name: 'Crédito', ratePct: 2.99, fixedFee: 999999, plusVat: false },
    { id: 'qr', name: 'QR', ratePct: 0, fixedFee: 0, plusVat: false },
  ]);

  assert.equal(validatePointSubtypesInput([]).ok, false);
  const nine = Array.from({ length: 9 }, (_, i) => ({ id: `s${i}`, name: `T${i}`, ratePct: '1', fixedFee: '0', plusVat: false }));
  assert.equal(validatePointSubtypesInput(nine).ok, false);

  const invalidCases = [
    [{ id: 'a', name: '   ', ratePct: '1', fixedFee: '0', plusVat: false }],
    [{ id: 'a', name: 'X'.repeat(31), ratePct: '1', fixedFee: '0', plusVat: false }],
    [
      { id: 'a', name: 'Débito', ratePct: '1', fixedFee: '0', plusVat: false },
      { id: 'b', name: '  débito ', ratePct: '2', fixedFee: '0', plusVat: false },
    ],
    [{ id: 'a', name: 'Débito', ratePct: '-1', fixedFee: '0', plusVat: false }],
    [{ id: 'a', name: 'Débito', ratePct: '100.01', fixedFee: '0', plusVat: false }],
    [{ id: 'a', name: 'Débito', ratePct: '1,499', fixedFee: '0', plusVat: false }],
    [{ id: 'a', name: 'Débito', ratePct: 'abc', fixedFee: '0', plusVat: false }],
    [{ id: 'a', name: 'Débito', ratePct: '', fixedFee: '0', plusVat: false }],
    [{ id: 'a', name: 'Débito', ratePct: '1.5', fixedFee: '-10', plusVat: false }],
    [{ id: 'a', name: 'Débito', ratePct: '1.5', fixedFee: '10.5', plusVat: false }],
    [{ id: 'a', name: 'Débito', ratePct: '1.5', fixedFee: '10,5', plusVat: false }],
    [{ id: 'a', name: 'Débito', ratePct: '1.5', fixedFee: '1000000', plusVat: false }],
  ];
  for (const list of invalidCases) {
    assert.equal(validatePointSubtypesInput(list).ok, false);
  }
});

test('RF-003.23, RNF-003.3: calculates integer CLP commission per subtype with percentage, per-transaction fixed fee and optional 19% VAT locally', () => {
  // Monto 0 o vacío siempre da comisión $0 aunque haya costo fijo configurado y txCount.
  assert.equal(calculatePointSubtypeFee({ amount: 0, txCount: 4, ratePct: 1.49, fixedFee: 50, plusVat: true }), 0);
  assert.equal(calculatePointSubtypeFee({ amount: -100, txCount: 1, ratePct: 1.49, fixedFee: 50, plusVat: false }), 0);

  // Solo porcentaje sin IVA: 10000 * 1.49% = 149.
  assert.equal(calculatePointSubtypeFee({ amount: 10000, txCount: 0, ratePct: 1.49, fixedFee: 0, plusVat: false }), 149);
  // Porcentaje + IVA 19%: round(10000 * 0.0149 * 1.19) = round(177.31) = 177.
  assert.equal(calculatePointSubtypeFee({ amount: 10000, txCount: 0, ratePct: 1.49, fixedFee: 0, plusVat: true }), 177);
  // Porcentaje + costo fijo por transacción sin IVA: round(25000 * 0.02 + 50 * 5) = 750.
  assert.equal(calculatePointSubtypeFee({ amount: 25000, txCount: 5, ratePct: 2, fixedFee: 50, plusVat: false }), 750);
  // Porcentaje + costo fijo por transacción + IVA 19%: round((25000 * 0.02 + 50 * 5) * 1.19) = round(892.5) = 893.
  assert.equal(calculatePointSubtypeFee({ amount: 25000, txCount: 5, ratePct: 2, fixedFee: 50, plusVat: true }), 893);
});

test('RF-003.22, RF-003.24, RF-003.26, RF-003.27, RF-003.28: builds close-day Point rows, blocks missing txCount on fixed-fee subtypes, flags non-blocking card mismatch and allows empty $0 close', () => {
  const subtypes = [
    { id: 'debit', name: 'Débito', ratePct: 1.49, fixedFee: 0, plusVat: true },
    { id: 'credit', name: 'Crédito', ratePct: 2.99, fixedFee: 50, plusVat: true },
  ];
  const rows = buildCloseDayPointRows(subtypes);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].amountRaw, '');
  assert.equal(rows[1].txCountRaw, '');

  // Cierre vacío o en $0 pasa sin bloquear aunque haya ventas Tarjeta MP en la app (RF-003.27).
  const emptyEval = evaluatePointSummaryDraft(rows, 15000);
  assert.equal(emptyEval.ok, true);
  assert.equal(emptyEval.declaredTotal, 0);
  assert.equal(emptyEval.totalFee, 0);
  assert.equal(emptyEval.netPayout, 0);
  assert.equal(emptyEval.hasCardMismatch, false);

  // Subtipo con fixedFee > 0 y monto > 0 pero txCount vacío/0 bloquea (RF-003.24).
  const missingTxRows = [
    { ...rows[0], amountRaw: '10000' },
    { ...rows[1], amountRaw: '20000', txCountRaw: '' },
  ];
  const missingTx = evaluatePointSummaryDraft(missingTxRows, 30000);
  assert.equal(missingTx.ok, false);
  assert.equal(missingTx.missingTxSubtypeName, 'Crédito');

  // Con txCount válido y suma distinta a appCardTotal advierte descuadre sin bloquear (RF-003.26) y genera snapshot entero (RF-003.28).
  const mismatchRows = [
    { ...rows[0], amountRaw: '$10.000' },
    { ...rows[1], amountRaw: '20000', txCountRaw: '3' },
  ];
  const mismatchEval = evaluatePointSummaryDraft(mismatchRows, 28000);
  assert.equal(mismatchEval.ok, true);
  assert.equal(mismatchEval.declaredTotal, 30000);
  // debit: round(10000 * 0.0149 * 1.19) = 177; credit: round((20000 * 0.0299 + 150) * 1.19) = round(748 * 1.19) = round(890.12) = 890
  assert.equal(mismatchEval.totalFee, 1067);
  assert.equal(mismatchEval.netPayout, 30000 - 1067);
  assert.equal(mismatchEval.hasCardMismatch, true);
  assert.equal(mismatchEval.cardDiff, 2000);
  assert.equal(mismatchEval.snapshot.totalFee, 1067);
  assert.equal(mismatchEval.snapshot.lines.length, 2);
});

test('RF-003.20, RF-003.29, RF-003.30: preserves closed-day snapshots on rate edits, preloads current vs historical deleted subtype rates on reopen and summarizes Point fees across days', () => {
  const closedSnapshot = {
    declaredTotal: 30000,
    totalFee: 1000,
    netPayout: 29000,
    appCardTotalAtClose: 30000,
    lines: [
      { subtypeId: 'debit', name: 'Débito', ratePct: 1.5, fixedFee: 0, plusVat: false, amount: 10000, txCount: 0, fee: 150 },
      { subtypeId: 'legacy-qr', name: 'QR Antiguo', ratePct: 2.0, fixedFee: 0, plusVat: false, amount: 20000, txCount: 0, fee: 400 },
      { subtypeId: 'legacy-zero', name: 'Prepago Viejo', ratePct: 1.0, fixedFee: 0, plusVat: false, amount: 0, txCount: 0, fee: 0 },
    ],
  };

  // Migrar con nuevos subtipos en Ajustes conserva inalterada la instantánea del día cerrado.
  const newSubtypes = [
    { id: 'debit', name: 'Débito', ratePct: 2.5, fixedFee: 0, plusVat: true },
    { id: 'credit', name: 'Crédito', ratePct: 3.0, fixedFee: 50, plusVat: true },
  ];
  const migrated = migrateState({
    products: [],
    sales: [],
    pointSubtypes: newSubtypes,
    days: {
      '2026-12-16': { date: '2026-12-16', openingCash: 10000, closed: false, pointSummary: closedSnapshot },
      '2026-12-17': { date: '2026-12-17', openingCash: 10000, closed: true },
    },
  });
  assert.equal(migrated.days['2026-12-16'].pointSummary.totalFee, 1000);

  // Al reabrir 2026-12-16: Débito usa nueva tasa de Ajustes (2.5% + IVA) con monto precargado 10000;
  // QR Antiguo (eliminado con monto > 0) conserva su tasa histórica; Prepago Viejo (monto 0) no aparece.
  const reopenedRows = buildCloseDayPointRows(newSubtypes, migrated.days['2026-12-16'].pointSummary);
  assert.deepEqual(
    reopenedRows.map(r => ({ subtypeId: r.subtypeId, name: r.name, ratePct: r.ratePct, plusVat: r.plusVat, amountRaw: r.amountRaw, historical: Boolean(r.historical) })),
    [
      { subtypeId: 'debit', name: 'Débito', ratePct: 2.5, plusVat: true, amountRaw: '10000', historical: false },
      { subtypeId: 'credit', name: 'Crédito', ratePct: 3.0, plusVat: true, amountRaw: '', historical: false },
      { subtypeId: 'legacy-qr', name: 'QR Antiguo', ratePct: 2.0, plusVat: false, amountRaw: '20000', historical: true },
    ],
  );

  // Resumen por día y toda la feria conserva pointSummary de día reabierto temporalmente (closed: false) y $0 donde falta.
  assert.deepEqual(summarizePointForDays(migrated.days, ['2026-12-16']), {
    pointDeclared: 30000,
    pointFee: 1000,
    pointNetPayout: 29000,
  });
  assert.deepEqual(summarizePointForDays(migrated.days, ['2026-12-17']), {
    pointDeclared: 0,
    pointFee: 0,
    pointNetPayout: 0,
  });
  assert.deepEqual(summarizePointForDays(migrated.days, null), {
    pointDeclared: 30000,
    pointFee: 1000,
    pointNetPayout: 29000,
  });
});
