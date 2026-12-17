// Controlador y validadores puros de paneles deslizables integrados para Caja Feria.

import {
  PAYMENT_METHODS,
  previewSaleModification,
  applyDraftLineSwap,
  buildCloseDayPointRows,
  evaluatePointSummaryDraft,
} from './pos-domain.mjs';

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

function cloneSheetLines(lines) {
  if (!Array.isArray(lines)) return [];
  return lines.map(l => ({
    ...l,
    ...(Array.isArray(l?.items) ? { items: l.items.map(it => ({ ...it })) } : {}),
  }));
}

/**
 * Construye el panel integrado unificado de modificación de pedido (medio de pago y líneas).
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
  const originalLines = cloneSheetLines(sale.lines);
  const draftLines = cloneSheetLines(sale.lines);
  const preview = previewSaleModification(sale, {
    nextMethod: currentMethod,
    nextLines: Array.isArray(sale.lines) ? draftLines : undefined,
  });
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
    originalLines,
    draftLines,
    activeLineIndex: null,
    selectedCandidateKey: null,
    selectedQty: 1,
    previousSheet: previousSheet || null,
  };
}

/**
 * Actualiza la selección de medio de pago preservando las líneas ya modificadas en el borrador.
 * @param {object} sheet
 * @param {object} sale
 * @param {string} nextMethod
 */
export function selectPaymentEditMethod(sheet, sale, nextMethod) {
  if (!sheet || sheet.kind !== 'edit-payment') return sheet;
  const hasLines = Array.isArray(sale?.lines);
  const preview = previewSaleModification(sale, {
    nextMethod,
    nextLines: hasLines ? sheet.draftLines : undefined,
  });
  if (!preview.ok) return sheet;
  return {
    ...sheet,
    selectedMethod: nextMethod,
    preview,
  };
}

/**
 * Abre el subselector de reemplazo equivalente para una línea del borrador.
 * @param {object} sheet
 * @param {number} lineIndex
 */
export function openOrderLineSwap(sheet, lineIndex) {
  if (!sheet || sheet.kind !== 'edit-payment') return sheet;
  const len = Array.isArray(sheet.draftLines) ? sheet.draftLines.length : 0;
  if (!Number.isInteger(lineIndex) || lineIndex < 0 || lineIndex >= len) return sheet;
  return {
    ...sheet,
    activeLineIndex: lineIndex,
    selectedCandidateKey: null,
    selectedQty: 1,
  };
}

/**
 * Cierra el subselector de reemplazo volviendo a la vista de líneas sin alterar el borrador.
 * @param {object} sheet
 */
export function closeOrderLineSwap(sheet) {
  if (!sheet || sheet.kind !== 'edit-payment') return sheet;
  return {
    ...sheet,
    activeLineIndex: null,
    selectedCandidateKey: null,
    selectedQty: 1,
  };
}

/**
 * Preselecciona una alternativa de reemplazo iniciando la cantidad a cambiar en 1.
 * @param {object} sheet
 * @param {string | null} candidateKey
 * @param {number} [maxSwappable]
 */
export function selectOrderSwapCandidate(sheet, candidateKey, maxSwappable = 1) {
  if (!sheet || sheet.kind !== 'edit-payment') return sheet;
  const safeMax = Math.max(1, Math.floor(Number(maxSwappable) || 1));
  return {
    ...sheet,
    selectedCandidateKey: candidateKey || null,
    selectedQty: Math.min(1, safeMax) || 1,
  };
}

/**
 * Ajusta la cantidad entera a intercambiar acotada entre 1 y el stock disponible.
 * @param {object} sheet
 * @param {number} qty
 * @param {number} [maxSwappable]
 */
export function setOrderSwapQty(sheet, qty, maxSwappable = 1) {
  if (!sheet || sheet.kind !== 'edit-payment') return sheet;
  const safeMax = Math.max(1, Math.floor(Number(maxSwappable) || 1));
  const raw = Math.floor(Number(qty) || 1);
  return {
    ...sheet,
    selectedQty: Math.max(1, Math.min(safeMax, raw)),
  };
}

/**
 * Confirma un intercambio dentro del borrador del panel unificado y recalcula su vista previa.
 * @param {object} sheet
 * @param {{ sale?: object, candidate?: object, qty?: number, dayRemainingByProduct?: Record<string, number | null>, combos?: Array<object> }} [params]
 */
export function commitOrderLineSwap(sheet, { sale, candidate, qty = 1, dayRemainingByProduct = {}, combos = [] } = {}) {
  if (!sheet || sheet.kind !== 'edit-payment' || !sale) {
    return { ok: false, error: 'Panel de modificación no válido.' };
  }
  const swapRes = applyDraftLineSwap({
    draftLines: sheet.draftLines,
    lineIndex: sheet.activeLineIndex,
    candidate,
    qty,
    originalLines: sheet.originalLines,
    dayRemainingByProduct,
    combos,
  });
  if (!swapRes.ok) {
    return swapRes;
  }
  const preview = previewSaleModification(sale, {
    nextMethod: sheet.selectedMethod,
    nextLines: swapRes.lines,
  });
  if (!preview.ok) {
    return preview;
  }
  return {
    ok: true,
    sheet: {
      ...sheet,
      draftLines: swapRes.lines,
      preview,
      activeLineIndex: null,
      selectedCandidateKey: null,
      selectedQty: 1,
    },
  };
}

/**
 * Construye el descriptor del panel de Arqueo y cierre con filas Point Smart 2 precargadas.
 * @param {{ dayKey?: string, configuredSubtypes?: Array<object>, previousPointSummary?: object | null, countedRaw?: string }} [params]
 */
export function createCloseDaySheet({
  dayKey = '',
  configuredSubtypes = [],
  previousPointSummary = null,
  countedRaw = '',
} = {}) {
  return {
    kind: 'close-day-form',
    dayKey: String(dayKey ?? ''),
    countedRaw: String(countedRaw ?? ''),
    pointRows: buildCloseDayPointRows(configuredSubtypes, previousPointSummary),
    previousSheet: null,
  };
}

/**
 * Actualiza el monto o la cantidad de ventas de una fila Point Smart 2 dentro de Arqueo y cierre.
 * @param {object} sheet
 * @param {number} index
 * @param {{ amountRaw?: string, txCountRaw?: string }} [patch]
 */
export function updateCloseDayPointRow(sheet, index, patch = {}) {
  if (!sheet || sheet.kind !== 'close-day-form' || !Array.isArray(sheet.pointRows)) return sheet;
  if (!Number.isInteger(index) || index < 0 || index >= sheet.pointRows.length) return sheet;
  const nextRows = sheet.pointRows.map((row, i) => {
    if (i !== index) return row;
    return {
      ...row,
      ...(Object.hasOwn(patch, 'amountRaw') ? { amountRaw: String(patch.amountRaw ?? '') } : {}),
      ...(Object.hasOwn(patch, 'txCountRaw') ? { txCountRaw: String(patch.txCountRaw ?? '') } : {}),
    };
  });
  return {
    ...sheet,
    pointRows: nextRows,
  };
}

/**
 * Valida la precedencia de cierre: primero N° de ventas en Point Smart 2 (RF-003.24)
 * y recién después si falta confirmar cierre sin efectivo contado.
 * @param {object} sheet
 * @param {number} [appCardTotal]
 */
export function validateCloseDaySubmission(sheet, appCardTotal = 0) {
  if (!sheet || sheet.kind !== 'close-day-form') {
    return { ok: false, error: 'Panel de cierre no válido.' };
  }
  const evaluation = evaluatePointSummaryDraft(sheet.pointRows, appCardTotal);
  if (!evaluation.ok) {
    return evaluation;
  }
  const needsConfirmNoCount = !String(sheet.countedRaw ?? '').trim();
  return {
    ok: true,
    needsConfirmNoCount,
    evaluation,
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
