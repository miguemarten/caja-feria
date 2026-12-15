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
});

test('RF-001.22: rejects malformed or type-invalid backup payloads without mutating state', () => {
  assert.equal(validateBackupPayload('{invalid json').ok, false);
  assert.equal(validateBackupPayload(null).ok, false);
  assert.equal(validateBackupPayload([]).ok, false);
  assert.equal(validateBackupPayload({ products: {}, sales: [] }).ok, false);
  assert.equal(validateBackupPayload({ products: [], sales: 'no' }).ok, false);
  assert.equal(validateBackupPayload({ products: [], sales: [], days: [] }).ok, false);
  assert.equal(validateBackupPayload({ products: [], sales: [], combos: {} }).ok, false);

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
