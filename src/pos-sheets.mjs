// Controlador y validadores puros de paneles deslizables integrados para Caja Feria.

import { PAYMENT_METHODS, previewSalePaymentChange } from './pos-domain.mjs';

const MAX_SAFE_DIGITS = 15;

const parseDigits = raw => {
  const str = String(raw ?? '');
  if (str.includes('-')) return 0;
  const digits = str.replace(/\D/g, '');
  if (!digits) return 0;
  const num = Number(digits.slice(0, MAX_SAFE_DIGITS));
  return Number.isSafeInteger(num) ? num : Number.MAX_SAFE_INTEGER;
};

/**
 * Valida la entrada numérica del fondo inicial de caja (vacío equivale a $0).
 * @param {string} raw
 * @returns {{ ok: true, value: number }}
 */
export function parseOpeningCashInput(raw) {
  return { ok: true, value: parseDigits(raw) };
}

/**
 * Valida el stock inicial: vacío desactiva el control de stock (null); número fija el tope.
 * @param {string} raw
 * @returns {{ ok: true, value: number | null }}
 */
export function parseInitialStockInput(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }
  return { ok: true, value: parseDigits(trimmed) };
}

/**
 * Valida la adición de unidades al stock exigiendo un entero seguro >= 1 sin signos negativos.
 * @param {string} raw
 * @returns {{ ok: true, value: number } | { ok: false, error: string }}
 */
export function parseAddStockInput(raw) {
  const str = String(raw ?? '');
  if (str.includes('-')) {
    return { ok: false, error: 'Ingresa una cantidad mayor o igual a 1.' };
  }
  const digits = str.replace(/\D/g, '');
  if (!digits || digits.length > MAX_SAFE_DIGITS) {
    return { ok: false, error: 'Ingresa una cantidad válida mayor o igual a 1.' };
  }
  const value = Number(digits);
  if (!Number.isSafeInteger(value) || value < 1) {
    return { ok: false, error: 'Ingresa una cantidad mayor o igual a 1.' };
  }
  return { ok: true, value };
}

/**
 * Habilita el borrado total únicamente al escribir la palabra exacta BORRAR.
 * @param {string} typedText
 * @returns {boolean}
 */
export function canConfirmFactoryReset(typedText) {
  return typedText === 'BORRAR';
}

/**
 * Limpia espacios extremos del motivo opcional al anular un pedido.
 * @param {unknown} raw
 * @returns {string}
 */
export function normalizeVoidReason(raw) {
  return String(raw ?? '').trim();
}

/**
 * Construye el descriptor de un panel deslizable con entrada numérica integrada.
 * @param {'opening-cash' | 'stock-set' | 'stock-add'} kind
 * @param {object} [data]
 */
export function createNumericSheet(kind, data = {}) {
  if (kind === 'stock-add') {
    return { kind, data, allowEmpty: false, minValue: 1, previousSheet: null };
  }
  return { kind, data, allowEmpty: true, minValue: 0, previousSheet: null };
}

/**
 * Construye el descriptor de un panel de confirmación integrado sin diálogos nativos.
 * @param {'void-sale' | 'del-expense' | 'del-product' | 'del-combo' | 'close-without-count'} kind
 * @param {object} [data]
 */
export function createConfirmSheet(kind, data = {}) {
  return {
    kind,
    data,
    hasReasonInput: kind === 'void-sale',
    previousSheet: null,
  };
}

/**
 * Construye el panel de confirmación de respaldo mostrando ventas y días encontrados.
 * @param {{ salesCount: number, daysCount: number }} summary
 */
export function createRestoreConfirmSheet(summary) {
  return {
    kind: 'restore-confirm',
    salesCount: Math.max(0, Number(summary?.salesCount) || 0),
    daysCount: Math.max(0, Number(summary?.daysCount) || 0),
    previousSheet: null,
  };
}

/**
 * Construye el panel de borrado total con confirmación explícita bloqueada al inicio.
 */
export function createResetConfirmSheet() {
  return {
    kind: 'reset-confirm',
    typedText: '',
    canConfirm: false,
    previousSheet: null,
  };
}

/**
 * Compone la vista unificada de edición de pedido y cobro en un solo panel.
 * @param {Array<{ type: string, refId: string, name?: string, unitPrice: number, qty: number }>} cartLines
 * @param {object} co
 */
export function createUnifiedOrderCheckoutView(cartLines, co) {
  const lines = Array.isArray(cartLines) ? cartLines.map(l => ({ ...l })) : [];
  const itemCount = lines.reduce((sum, l) => sum + (l.qty || 0), 0);
  const subtotal = lines.reduce((sum, l) => sum + (l.unitPrice || 0) * (l.qty || 0), 0);
  return {
    kind: 'order-checkout',
    lines,
    itemCount,
    subtotal,
    actions: ['inc', 'dec', 'clear'],
    checkout: { ...co },
  };
}

/**
 * Aplica acciones del carrito dentro del panel unificado e indica si debe cerrarse al quedar vacío.
 * @param {Array<{ type: string, refId: string, qty: number }>} cart
 * @param {'inc' | 'dec' | 'clear'} action
 * @param {number} [index]
 */
export function applyUnifiedCartAction(cart, action, index = -1) {
  if (action === 'clear') {
    return { cart: [], shouldCloseSheet: true };
  }
  const next = Array.isArray(cart) ? cart.map(item => ({ ...item })) : [];
  const line = next[index];
  if (!line) {
    return { cart: next, shouldCloseSheet: next.length === 0 };
  }
  if (action === 'inc') {
    line.qty += 1;
  } else if (action === 'dec') {
    line.qty -= 1;
    if (line.qty <= 0) {
      next.splice(index, 1);
    }
  }
  return { cart: next, shouldCloseSheet: next.length === 0 };
}

/**
 * Abre una confirmación sobre otro panel abierto guardando el estado previo para restaurarlo al cancelar.
 * @param {object} currentSheet
 * @param {object} confirmSpec
 */
export function openNestedConfirm(currentSheet, confirmSpec) {
  return {
    ...confirmSpec,
    previousSheet: currentSheet || null,
  };
}

/**
 * Cancela el panel activo regresando al formulario previo si fue anidado, o cerrando el panel.
 * @param {object | null | undefined} activeSheet
 */
export function cancelSheet(activeSheet) {
  return activeSheet?.previousSheet ?? null;
}

/**
 * Construye el panel integrado de cambio de medio de pago para una venta no anulada.
 * @param {object} sale
 * @param {object | null} [previousSheet]
 */
export function createPaymentEditSheet(sale, previousSheet = null) {
  if (!sale || typeof sale !== 'object' || sale.voided === true) {
    return null;
  }
  const currentMethod = typeof sale.method === 'string' && PAYMENT_METHODS.includes(sale.method)
    ? sale.method
    : 'cash';
  const preview = previewSalePaymentChange(sale, currentMethod);
  if (!preview.ok) {
    return null;
  }
  return {
    kind: 'edit-payment',
    saleId: sale.id,
    num: sale.num,
    currentMethod,
    selectedMethod: currentMethod,
    preview,
    previousSheet: previousSheet || null,
  };
}

/**
 * Actualiza la selección de medio de pago y recalcula la vista previa dentro del panel.
 * @param {object} sheet
 * @param {object} sale
 * @param {string} nextMethod
 */
export function selectPaymentEditMethod(sheet, sale, nextMethod) {
  if (!sheet || sheet.kind !== 'edit-payment') return sheet;
  const preview = previewSalePaymentChange(sale, nextMethod);
  if (!preview.ok) return sheet;
  return {
    ...sheet,
    selectedMethod: nextMethod,
    preview,
  };
}

/**
 * Resuelve el panel siguiente al confirmar (updatedSale !== null) o cancelar (updatedSale === null).
 * @param {object | null | undefined} sheet
 * @param {object | null} [updatedSale]
 */
export function resolvePaymentEditReturn(sheet, updatedSale = null) {
  if (updatedSale) {
    if (sheet?.previousSheet?.kind === 'sale-success') {
      return { ...sheet.previousSheet, sale: updatedSale };
    }
    return null;
  }
  return cancelSheet(sheet);
}
