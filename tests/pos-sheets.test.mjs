import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseOpeningCashInput,
  parseInitialStockInput,
  parseAddStockInput,
  canConfirmFactoryReset,
  normalizeVoidReason,
  createNumericSheet,
  createConfirmSheet,
  createRestoreConfirmSheet,
  createResetConfirmSheet,
  createUnifiedOrderCheckoutView,
  applyUnifiedCartAction,
  openNestedConfirm,
  cancelSheet,
  createPaymentEditSheet,
  selectPaymentEditMethod,
  resolvePaymentEditReturn,
  openOrderLineSwap,
  closeOrderLineSwap,
  selectOrderSwapCandidate,
  setOrderSwapQty,
  commitOrderLineSwap,
  createCloseDaySheet,
  updateCloseDayPointRow,
  validateCloseDaySubmission,
} from '../src/pos-sheets.mjs';

test('RF-001.11: creates unified order and checkout sheet view and keeps panel open while items remain', () => {
  const lines = [
    { type: 'product', refId: 'p1', name: 'Papitas', unitPrice: 1000, qty: 2 },
    { type: 'combo', refId: 'c1', name: '3 Sopaipillas', unitPrice: 1000, qty: 1 },
  ];
  const co = { method: 'cash', discount: 0, total: 3000, received: 3000, change: 0, exactMode: true, note: '' };
  const view = createUnifiedOrderCheckoutView(lines, co);
  assert.equal(view.kind, 'order-checkout');
  assert.equal(view.lines.length, 2);
  assert.equal(view.itemCount, 3);
  assert.equal(view.subtotal, 3000);
  assert.deepEqual(view.actions, ['inc', 'dec', 'clear']);
  assert.equal(view.checkout.total, 3000);

  const cart = [
    { type: 'product', refId: 'p1', qty: 2 },
    { type: 'combo', refId: 'c1', qty: 1 },
  ];
  const afterDec = applyUnifiedCartAction(cart, 'dec', 0);
  assert.equal(afterDec.shouldCloseSheet, false);
  assert.equal(afterDec.cart[0].qty, 1);

  const afterInc = applyUnifiedCartAction(cart, 'inc', 1);
  assert.equal(afterInc.shouldCloseSheet, false);
  assert.equal(afterInc.cart[1].qty, 2);
});

test('RF-001.16: provides numeric sheet descriptors and parses opening cash and initial stock', () => {
  const openingSheet = createNumericSheet('opening-cash', { current: 10000 });
  assert.equal(openingSheet.kind, 'opening-cash');
  assert.equal(openingSheet.allowEmpty, true);
  assert.deepEqual(parseOpeningCashInput('$15.000'), { ok: true, value: 15000 });
  assert.deepEqual(parseOpeningCashInput(''), { ok: true, value: 0 });

  const stockSheet = createNumericSheet('stock-set', { id: 'p1', name: 'Sopaipillas', current: null, sold: 4 });
  assert.equal(stockSheet.kind, 'stock-set');
  assert.equal(stockSheet.allowEmpty, true);
  assert.deepEqual(parseInitialStockInput('   '), { ok: true, value: null });
  assert.deepEqual(parseInitialStockInput('24'), { ok: true, value: 24 });
  assert.deepEqual(parseInitialStockInput('0'), { ok: true, value: 0 });
});

test('RF-001.17: builds integrated confirm sheets without native dialogs and normalizes void reason', () => {
  const voidSheet = createConfirmSheet('void-sale', { id: 's1', num: 12, total: 3500 });
  assert.equal(voidSheet.kind, 'void-sale');
  assert.equal(voidSheet.hasReasonInput, true);
  assert.equal(normalizeVoidReason('  cliente cambió pedido  '), 'cliente cambió pedido');
  assert.equal(normalizeVoidReason(null), '');

  assert.equal(createConfirmSheet('del-expense', { id: 'e1', desc: 'Aceite' }).kind, 'del-expense');
  assert.equal(createConfirmSheet('del-product', { id: 'p1', name: 'Bebida', used: true }).kind, 'del-product');
  assert.equal(createConfirmSheet('del-combo', { id: 'c1', name: 'Combo 1', used: false }).kind, 'del-combo');
  assert.equal(createConfirmSheet('close-without-count', { day: '2026-12-14' }).kind, 'close-without-count');
});

test('RF-001.18: enables factory reset confirmation only when exact BORRAR text is typed', () => {
  const sheet = createResetConfirmSheet();
  assert.equal(sheet.kind, 'reset-confirm');
  assert.equal(sheet.canConfirm, false);
  assert.equal(canConfirmFactoryReset(''), false);
  assert.equal(canConfirmFactoryReset('borrar'), false);
  assert.equal(canConfirmFactoryReset('BORRAR '), false);
  assert.equal(canConfirmFactoryReset('BORRAR'), true);
});

test('RF-001.20: builds restore confirm sheet exposing salesCount and daysCount from backup', () => {
  const sheet = createRestoreConfirmSheet({ salesCount: 18, daysCount: 3 });
  assert.equal(sheet.kind, 'restore-confirm');
  assert.equal(sheet.salesCount, 18);
  assert.equal(sheet.daysCount, 3);
});

test('RF-001.25: closes unified sheet directly on Vaciar or when last item drops to 0', () => {
  const cleared = applyUnifiedCartAction([{ type: 'product', refId: 'p1', qty: 2 }], 'clear');
  assert.deepEqual(cleared, { cart: [], shouldCloseSheet: true });

  const emptiedByDec = applyUnifiedCartAction([{ type: 'product', refId: 'p1', qty: 1 }], 'dec', 0);
  assert.deepEqual(emptiedByDec, { cart: [], shouldCloseSheet: true });
});

test('RF-001.26: stock-add sheet rejects empty or zero and accepts positive integer >= 1', () => {
  const addSheet = createNumericSheet('stock-add', { id: 'p1', name: 'Empanada' });
  assert.equal(addSheet.kind, 'stock-add');
  assert.equal(addSheet.minValue, 1);

  assert.equal(parseAddStockInput('').ok, false);
  assert.equal(parseAddStockInput('0').ok, false);
  assert.equal(parseAddStockInput('$0').ok, false);
  assert.equal(parseAddStockInput('-5').ok, false);
  assert.equal(parseAddStockInput('9'.repeat(30)).ok, false);
  assert.deepEqual(parseAddStockInput('12'), { ok: true, value: 12 });
  assert.equal(parseOpeningCashInput('-500').value, 0);
  assert.equal(Number.isSafeInteger(parseInitialStockInput('9'.repeat(30)).value), true);
});

test('RF-001.27: returns to previous edited sheet when cancelling a nested confirmation', () => {
  const formSheet = {
    kind: 'edit-product',
    draft: { id: 'p1', name: 'Empanada especial', price: 2500, active: true },
  };
  const confirmSheet = createConfirmSheet('del-product', { id: 'p1', name: 'Empanada especial', used: true });
  const nested = openNestedConfirm(formSheet, confirmSheet);

  assert.equal(nested.kind, 'del-product');
  assert.deepEqual(nested.previousSheet, formSheet);
  assert.deepEqual(cancelSheet(nested), formSheet);
  assert.equal(cancelSheet(formSheet), null);
});

// --- Spec 002 T3: Controlador del panel deslizable de cambio de medio de pago ---

test('RF-002.3: returns null when trying to open payment edit sheet for a voided or invalid sale', () => {
  assert.equal(createPaymentEditSheet(null), null);
  assert.equal(createPaymentEditSheet({ id: 's1', num: 4, method: 'cash', subtotal: 2000, total: 2000, voided: true }), null);
});

test('RF-002.4: builds edit-payment sheet preselecting current method and updates preview on method change', () => {
  const sale = {
    id: 's1',
    num: 7,
    method: 'transfer',
    subtotal: 4000,
    discount: 500,
    courtesyValue: 0,
    total: 3500,
    received: null,
    change: null,
    voided: false,
  };
  const sheet = createPaymentEditSheet(sale);
  assert.equal(sheet.kind, 'edit-payment');
  assert.equal(sheet.saleId, 's1');
  assert.equal(sheet.num, 7);
  assert.equal(sheet.currentMethod, 'transfer');
  assert.equal(sheet.selectedMethod, 'transfer');
  assert.equal(sheet.preview.ok, true);
  assert.equal(sheet.preview.unchanged, true);
  assert.equal(sheet.previousSheet, null);

  const selectedCourtesy = selectPaymentEditMethod(sheet, sale, 'courtesy');
  assert.equal(selectedCourtesy.selectedMethod, 'courtesy');
  assert.equal(selectedCourtesy.preview.ok, true);
  assert.equal(selectedCourtesy.preview.clearsDiscountWarning, true);
  assert.equal(selectedCourtesy.preview.nextSale.total, 0);

  const selectedInvalid = selectPaymentEditMethod(selectedCourtesy, sale, 'unknown');
  assert.equal(selectedInvalid.selectedMethod, 'courtesy');
});

test('RF-002.11: returns to updated or intact sale-success when opened from there, or closes toward Pedidos', () => {
  const sale = {
    id: 's1',
    num: 7,
    method: 'cash',
    subtotal: 3000,
    discount: 0,
    courtesyValue: 0,
    total: 3000,
    received: 5000,
    change: 2000,
    voided: false,
  };
  const fromSuccess = createPaymentEditSheet(sale, { kind: 'sale-success', sale });
  const updatedSale = { ...sale, method: 'transfer', received: null, change: null };

  // Confirmar desde Venta registrada regresa al resumen actualizado.
  const confirmFromSuccess = resolvePaymentEditReturn(fromSuccess, updatedSale);
  assert.deepEqual(confirmFromSuccess, { kind: 'sale-success', sale: updatedSale });

  // Cancelar desde Venta registrada regresa al resumen con la venta intacta.
  const cancelFromSuccess = resolvePaymentEditReturn(fromSuccess, null);
  assert.deepEqual(cancelFromSuccess, { kind: 'sale-success', sale });

  // Desde Pedidos (previousSheet = null) cierra el panel tanto al confirmar como al cancelar.
  const fromOrders = createPaymentEditSheet(sale, null);
  assert.equal(resolvePaymentEditReturn(fromOrders, updatedSale), null);
  assert.equal(resolvePaymentEditReturn(fromOrders, null), null);
});

// --- Spec 003 T3: Controladores del panel unificado de pedido y cierre Point Smart 2 ---

test('RF-003.2, RF-003.3: blocks unified edit sheet on voided sales and builds integrated void-sale confirm sheet with reason input', () => {
  assert.equal(
    createPaymentEditSheet({
      id: 's-void',
      num: 8,
      method: 'cash',
      subtotal: 2000,
      total: 2000,
      voided: true,
      lines: [{ type: 'product', refId: 'p1', name: 'Empanada', unitPrice: 2000, qty: 1 }],
    }),
    null,
  );
  const voidSheet = createConfirmSheet('void-sale', { id: 's-ok', num: 9, total: 2000 });
  assert.equal(voidSheet.kind, 'void-sale');
  assert.equal(voidSheet.hasReasonInput, true);
  assert.equal(normalizeVoidReason('  cliente desistió  '), 'cliente desistió');
});

test('RF-003.6, RF-003.10, RF-003.11: manages unified order edit draft lines, 1-unit and N-unit swaps, and preserves draftLines when switching payment method', () => {
  const sale = {
    id: 'sale-12',
    num: 12,
    method: 'cash',
    subtotal: 4000,
    discount: 0,
    courtesyValue: 0,
    total: 4000,
    received: 5000,
    change: 1000,
    voided: false,
    lines: [
      { type: 'product', refId: 'p1', name: 'Queso', unitPrice: 2000, qty: 2 },
    ],
  };
  let sheet = createPaymentEditSheet(sale);
  assert.equal(sheet.kind, 'edit-payment');
  assert.equal(sheet.activeLineIndex, null);
  assert.equal(sheet.draftLines.length, 1);
  assert.notEqual(sheet.draftLines, sale.lines);
  assert.equal(sheet.preview.unchanged, true);

  // Abrir selector sobre la línea 0 y cambiar 1 unidad por Mechada (cantidad inicial 1, tope 2).
  sheet = openOrderLineSwap(sheet, 0);
  assert.equal(sheet.activeLineIndex, 0);
  assert.equal(sheet.selectedCandidateKey, null);
  assert.equal(sheet.selectedQty, 1);

  sheet = selectOrderSwapCandidate(sheet, 'product:p2', 2);
  assert.equal(sheet.selectedCandidateKey, 'product:p2');
  assert.equal(sheet.selectedQty, 1);

  // Acota cantidad fuera de rango.
  sheet = setOrderSwapQty(sheet, 5, 2);
  assert.equal(sheet.selectedQty, 2);
  sheet = setOrderSwapQty(sheet, 0, 2);
  assert.equal(sheet.selectedQty, 1);

  const candP2 = { type: 'product', refId: 'p2', name: 'Mechada', unitPrice: 2000 };
  const swapped = commitOrderLineSwap(sheet, {
    sale,
    candidate: candP2,
    qty: 1,
    dayRemainingByProduct: { p1: 5, p2: 3 },
  });
  assert.equal(swapped.ok, true);
  sheet = swapped.sheet;
  assert.equal(sheet.activeLineIndex, null);
  assert.equal(sheet.preview.linesChanged, true);
  assert.equal(sheet.preview.paymentChanged, false);
  assert.equal(sheet.draftLines.length, 2);

  // Al cambiar después el medio de pago, selectPaymentEditMethod conserva draftLines ya editadas.
  sheet = selectPaymentEditMethod(sheet, sale, 'transfer');
  assert.equal(sheet.selectedMethod, 'transfer');
  assert.equal(sheet.preview.linesChanged, true);
  assert.equal(sheet.preview.paymentChanged, true);
  assert.equal(sheet.preview.nextSale.lines.length, 2);
  assert.equal(sheet.preview.nextSale.method, 'transfer');

  // closeOrderLineSwap vuelve sin alterar draftLines.
  const openedAgain = openOrderLineSwap(sheet, 0);
  const closed = closeOrderLineSwap(openedAgain);
  assert.equal(closed.activeLineIndex, null);
  assert.deepEqual(closed.draftLines, sheet.draftLines);
});

test('RF-003.15, RF-003.16: discards uncommitted line/payment edits on cancel and returns contextually to Venta registrada or Pedidos', () => {
  const sale = {
    id: 'sale-20',
    num: 20,
    method: 'cash',
    subtotal: 2000,
    discount: 0,
    courtesyValue: 0,
    total: 2000,
    received: 2000,
    change: 0,
    voided: false,
    lines: [{ type: 'product', refId: 'p1', name: 'Queso', unitPrice: 2000, qty: 1 }],
  };
  const fromSuccess = createPaymentEditSheet(sale, { kind: 'sale-success', sale });
  const modifiedDraft = selectPaymentEditMethod(fromSuccess, sale, 'card');
  assert.equal(modifiedDraft.selectedMethod, 'card');

  // Cancelar descarta el borrador y regresa a sale-success intacto.
  const cancelledFromSuccess = resolvePaymentEditReturn(modifiedDraft, null);
  assert.deepEqual(cancelledFromSuccess, { kind: 'sale-success', sale });
  assert.equal(sale.method, 'cash');

  // Confirmar desde sale-success regresa con la venta actualizada; desde Pedidos cierra.
  const updated = { ...sale, method: 'card', received: null, change: null };
  assert.deepEqual(resolvePaymentEditReturn(modifiedDraft, updated), { kind: 'sale-success', sale: updated });
  const fromOrders = createPaymentEditSheet(sale, null);
  assert.equal(resolvePaymentEditReturn(fromOrders, updated), null);
  assert.equal(resolvePaymentEditReturn(fromOrders, null), null);
});

test('RF-003.24, RF-003.25: builds close-day sheet with Point rows, validates missing txCount before no-count confirm, and preserves Point inputs across nested confirm cancel', () => {
  const subtypes = [
    { id: 'debit', name: 'Débito', ratePct: 1.5, fixedFee: 0, plusVat: false },
    { id: 'credit', name: 'Crédito', ratePct: 2.9, fixedFee: 50, plusVat: true },
  ];
  let closeSheet = createCloseDaySheet({ dayKey: '2026-12-17', configuredSubtypes: subtypes });
  assert.equal(closeSheet.kind, 'close-day-form');
  assert.equal(closeSheet.pointRows.length, 2);

  // Ingresar monto en Crédito (costo fijo > 0) sin txCount y con efectivo contado vacío:
  // validateCloseDaySubmission debe bloquear ANTES de pedir confirmación de cierre sin conteo.
  closeSheet = updateCloseDayPointRow(closeSheet, 1, { amountRaw: '20000' });
  const blocked = validateCloseDaySubmission(closeSheet, 20000);
  assert.equal(blocked.ok, false);

  // Al completar txCount, ya pasa la validación y detecta que falta conteo de caja;
  // al cancelar esa confirmación anidada conserva intactos los datos de Point Smart 2.
  closeSheet = updateCloseDayPointRow(closeSheet, 1, { txCountRaw: '2' });
  const ready = validateCloseDaySubmission(closeSheet, 20000);
  assert.equal(ready.ok, true);
  assert.equal(ready.needsConfirmNoCount, true);
  assert.equal(ready.evaluation.declaredTotal, 20000);

  const nested = openNestedConfirm(closeSheet, createConfirmSheet('close-without-count', { day: '2026-12-17' }));
  const restored = cancelSheet(nested);
  assert.equal(restored.kind, 'close-day-form');
  assert.equal(restored.pointRows[1].amountRaw, '20000');
  assert.equal(restored.pointRows[1].txCountRaw, '2');
});
