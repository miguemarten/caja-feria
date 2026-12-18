// Dominio POS puro de Caja Feria: configuración de evento/tema, respaldos y pedidos.

export const DEFAULT_SETTINGS = Object.freeze({
  eventName: 'Feria Navideña',
  theme: 'carmín',
});

export const THEMES = Object.freeze(['carmín', 'esmeralda', 'azul', 'grafito']);
export const PAYMENT_METHODS = Object.freeze(['cash', 'transfer', 'card', 'courtesy']);
export const DEFAULT_LOW_STOCK_THRESHOLD = 5;
export const MAX_LOW_STOCK_THRESHOLD = 999;
export const MAX_POINT_SUBTYPES = 8;
export const MAX_POINT_SUBTYPE_NAME_LENGTH = 30;
export const MAX_POINT_FIXED_FEE = 999999;
export const DEFAULT_POINT_SUBTYPES = Object.freeze([
  Object.freeze({ id: 'debit', name: 'Débito', ratePct: 0, fixedFee: 0, plusVat: false }),
  Object.freeze({ id: 'credit', name: 'Crédito', ratePct: 0, fixedFee: 0, plusVat: false }),
  Object.freeze({ id: 'prepaid', name: 'Prepago / QR', ratePct: 0, fixedFee: 0, plusVat: false }),
]);

const MAX_EVENT_NAME_LENGTH = 40;
const MINUTE_MS = 60_000;

const pad2 = n => String(n).padStart(2, '0');
const isPlainObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const defaultUid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/**
 * Normaliza el nombre del evento eliminando espacios extremos y truncando a 40 caracteres.
 * @param {unknown} raw
 * @returns {string}
 */
export function normalizeEventName(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, MAX_EVENT_NAME_LENGTH);
}

/**
 * Calcula el título visible en cabecera distinguiendo ausencia de configuración vs nombre vacío.
 * @param {{ eventName?: unknown } | null | undefined} settings
 * @returns {string}
 */
export function headerTitle(settings) {
  if (!settings || settings.eventName === undefined) {
    return DEFAULT_SETTINGS.eventName;
  }
  const clean = normalizeEventName(settings.eventName);
  return clean || 'Caja Feria';
}

/**
 * Garantiza que el tema pertenezca a la paleta soportada, usando carmín como respaldo seguro.
 * @param {unknown} theme
 * @returns {'carmín' | 'esmeralda' | 'azul' | 'grafito'}
 */
export function normalizeTheme(theme) {
  if (typeof theme === 'string' && THEMES.includes(theme)) {
    return theme;
  }
  return DEFAULT_SETTINGS.theme;
}

/**
 * Formatea la fecha/hora local del último respaldo o muestra el estado sin respaldos.
 * @param {unknown} ts
 * @returns {string}
 */
export function formatLastBackup(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts) || ts <= 0) {
    return 'Sin respaldos guardados';
  }
  const d = new Date(ts);
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/**
 * Valida tipos y colecciones en el borde antes de confirmar la restauración de un respaldo.
 * @param {unknown} raw
 * @returns {{ ok: true, data: object, summary: { salesCount: number, daysCount: number } } | { ok: false, error: string }}
 */
export function validateBackupPayload(raw) {
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return { ok: false, error: 'Archivo JSON inválido o dañado.' };
    }
  }
  if (!isPlainObject(data)) {
    return { ok: false, error: 'El respaldo debe ser un objeto JSON válido.' };
  }
  if (!Array.isArray(data.products) || !data.products.every(isPlainObject)) {
    return { ok: false, error: 'El respaldo no contiene una lista válida de productos.' };
  }
  if (!Array.isArray(data.sales) || !data.sales.every(isPlainObject)) {
    return { ok: false, error: 'El respaldo no contiene una lista válida de ventas.' };
  }
  if (data.days !== undefined && (!isPlainObject(data.days) || !Object.values(data.days).every(isPlainObject))) {
    return { ok: false, error: 'El mapa de días del respaldo tiene un formato inválido.' };
  }
  if (data.combos !== undefined && (!Array.isArray(data.combos) || !data.combos.every(isPlainObject))) {
    return { ok: false, error: 'La lista de combos del respaldo tiene un formato inválido.' };
  }
  if (data.expenses !== undefined && (!Array.isArray(data.expenses) || !data.expenses.every(isPlainObject))) {
    return { ok: false, error: 'La lista de gastos del respaldo tiene un formato inválido.' };
  }
  return {
    ok: true,
    data,
    summary: {
      salesCount: data.sales.length,
      daysCount: data.days ? Object.keys(data.days).length : 0,
    },
  };
}

/**
 * Crea un estado limpio de Caja Feria con catálogo base y configuración inicial.
 * @param {() => string} [uidFn]
 * @returns {object}
 */
export function createInitialState(uidFn = defaultUid) {
  const makeProduct = (name, price) => ({ id: uidFn(), name, price, active: true });
  const sopaipillas = makeProduct('Sopaipillas', 0);
  return {
    version: 1,
    products: [
      makeProduct('Papitas Twister', 1000),
      sopaipillas,
      makeProduct('Empanadas de queso', 0),
      makeProduct('Empanadas de mechada', 0),
      makeProduct('Bebidas', 0),
    ],
    combos: [
      {
        id: uidFn(),
        name: '3 Sopaipillas',
        price: 1000,
        items: [{ productId: sopaipillas.id, qty: 3 }],
        active: true,
      },
    ],
    days: {},
    currentDay: null,
    sales: [],
    expenses: [],
    lastBackup: null,
    lowStockThreshold: DEFAULT_LOW_STOCK_THRESHOLD,
    pointSubtypes: createDefaultPointSubtypes(),
    settings: { ...DEFAULT_SETTINGS },
  };
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeRecord(obj) {
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (!UNSAFE_KEYS.has(k)) clean[k] = v;
  }
  return clean;
}

/**
 * Migra respaldos previos (v1) completando claves faltantes sin perder datos existentes.
 * @param {unknown} raw
 * @param {() => object} [seedFactory]
 * @returns {object}
 */
export function migrateState(raw, seedFactory = createInitialState) {
  const check = validateBackupPayload(raw);
  if (!check.ok) {
    return seedFactory();
  }
  const src = check.data;
  const rawSettings = isPlainObject(src.settings) ? src.settings : {};
  const hasEventName = typeof rawSettings.eventName === 'string';

  const days = {};
  if (isPlainObject(src.days)) {
    for (const [key, day] of Object.entries(src.days)) {
      if (UNSAFE_KEYS.has(key) || !isPlainObject(day)) continue;
      const cleanDay = sanitizeRecord(day);
      if (isPlainObject(cleanDay.stock)) {
        cleanDay.stock = sanitizeRecord(cleanDay.stock);
      }
      if (Object.hasOwn(cleanDay, 'pointSummary')) {
        const safeSummary = sanitizeStoredPointSummary(cleanDay.pointSummary);
        if (safeSummary) cleanDay.pointSummary = safeSummary;
        else delete cleanDay.pointSummary;
      }
      days[key] = cleanDay;
    }
  }
  const currentDay = typeof src.currentDay === 'string' && Object.hasOwn(days, src.currentDay) ? src.currentDay : null;

  const combos = Array.isArray(src.combos)
    ? src.combos.map(c => ({ ...sanitizeRecord(c), items: Array.isArray(c.items) ? c.items.filter(isPlainObject) : [] }))
    : [];
  const sales = src.sales.map(s => ({
    ...sanitizeRecord(s),
    lines: Array.isArray(s.lines) ? s.lines.filter(isPlainObject) : [],
  }));
  const expenses = Array.isArray(src.expenses) ? src.expenses.map(sanitizeRecord) : [];

  return {
    version: typeof src.version === 'number' && Number.isFinite(src.version) ? src.version : 1,
    products: src.products.map(sanitizeRecord),
    combos,
    days,
    currentDay,
    sales,
    expenses,
    lastBackup: typeof src.lastBackup === 'number' && Number.isFinite(src.lastBackup) ? src.lastBackup : null,
    lowStockThreshold: normalizeStoredLowStockThreshold(src.lowStockThreshold),
    pointSubtypes: normalizeStoredPointSubtypes(src.pointSubtypes),
    settings: {
      eventName: hasEventName ? normalizeEventName(rawSettings.eventName) : DEFAULT_SETTINGS.eventName,
      theme: normalizeTheme(rawSettings.theme),
    },
  };
}

/**
 * Filtra solo productos habilitados para la venta al mostrar el stock del día.
 * @param {Array<{ active?: boolean }> | null | undefined} products
 * @returns {Array}
 */
export function visibleStockProducts(products) {
  if (!Array.isArray(products)) return [];
  return products.filter(p => Boolean(p && p.active));
}

/**
 * Formatea los minutos transcurridos desde el registro de un pedido pendiente.
 * @param {number} createdTs
 * @param {number} [nowTs]
 * @returns {string}
 */
export function formatElapsedMinutes(createdTs, nowTs = Date.now()) {
  const diff = nowTs - createdTs;
  if (!Number.isFinite(diff) || diff < MINUTE_MS) {
    return '< 1 min';
  }
  return `Hace ${Math.floor(diff / MINUTE_MS)} min`;
}

export const CLP_DENOMINATIONS = Object.freeze([1000, 2000, 5000, 10000, 20000]);

const roundClp = n => Math.max(0, Math.round(Number(n) || 0));
const formatClp = n => '$' + roundClp(n).toLocaleString('es-CL');

/**
 * Resta una unidad de un ítem en el carrito sin mutar el arreglo actual, eliminándolo al llegar a 0.
 * @param {Array<{ type: string, refId: string, qty: number }>} cart
 * @param {string} type
 * @param {string} refId
 * @returns {Array<{ type: string, refId: string, qty: number }>}
 */
export function decrementCartItem(cart, type, refId) {
  if (!Array.isArray(cart)) return [];
  const next = [];
  for (const line of cart) {
    if (line.type === type && line.refId === refId) {
      if (line.qty > 1) next.push({ ...line, qty: line.qty - 1 });
      continue;
    }
    next.push({ ...line });
  }
  return next;
}

/**
 * Calcula el estado táctil de una tarjeta en Vender; mantiene habilitado restar aun sin stock para sumar.
 * @param {{ type?: string, item?: { price?: number }, cartQty?: number, remainingStock?: number | null, canAddMore?: boolean }} params
 */
export function getTileState({ cartQty = 0, remainingStock = null, canAddMore = true } = {}) {
  const qty = roundClp(cartQty);
  const active = qty > 0;
  const stockDepleted = remainingStock !== null && remainingStock !== undefined && remainingStock - qty <= 0;
  const outOfStock = canAddMore === false || stockDepleted;
  return {
    active,
    qty,
    outOfStock,
    canDecrement: active,
    canIncrement: !outOfStock,
  };
}

/**
 * Genera botones sugeridos en efectivo CLP: Exacto seguido de denominaciones >= total.
 * @param {number} total
 * @returns {Array<{ kind: 'exact' | 'amount', value: number, label: string }>}
 */
export function suggestCashAmounts(total) {
  const cleanTotal = roundClp(total);
  const items = [{ kind: 'exact', value: cleanTotal, label: 'Exacto' }];
  if (cleanTotal === 0) return items;
  for (const denom of CLP_DENOMINATIONS) {
    if (denom >= cleanTotal) {
      items.push({ kind: 'amount', value: denom, label: formatClp(denom) });
    }
  }
  return items;
}

/**
 * Inicia el estado de cobro con Efectivo y modo Exacto activo por defecto.
 * @param {number} subtotal
 */
export function createCheckoutState(subtotal) {
  const cleanSub = roundClp(subtotal);
  return {
    method: 'cash',
    discount: 0,
    subtotal: cleanSub,
    total: cleanSub,
    exactMode: true,
    received: cleanSub,
    change: 0,
    note: '',
  };
}

/**
 * Recalcula totales, vuelto y sincroniza el monto recibido cuando Exacto está activo.
 * @param {object} co
 * @param {number} subtotal
 */
export function recalculateCheckout(co, subtotal) {
  const base = co || createCheckoutState(subtotal);
  const cleanSub = roundClp(subtotal);
  const courtesy = base.method === 'courtesy';
  const discount = courtesy ? 0 : Math.min(cleanSub, roundClp(base.discount));
  const total = courtesy ? 0 : Math.max(0, cleanSub - discount);
  const isCash = base.method === 'cash';
  // Al volver a Efectivo desde otro medio (received === null), se reactiva Exacto por defecto.
  const exactMode = isCash
    ? (base.received === null || base.received === undefined ? true : Boolean(base.exactMode))
    : false;
  const received = isCash ? (exactMode ? total : roundClp(base.received)) : null;
  const change = isCash ? received - total : null;

  return {
    ...base,
    subtotal: cleanSub,
    discount,
    total,
    exactMode,
    received,
    change,
  };
}

/**
 * Aplica un botón rápido de efectivo (Exacto o denominación fija CLP).
 * @param {object} co
 * @param {number} subtotal
 * @param {'exact' | 'amount'} kind
 * @param {number} [value]
 */
export function selectQuickCash(co, subtotal, kind, value = 0) {
  if (kind === 'exact') {
    return recalculateCheckout({ ...co, method: 'cash', exactMode: true }, subtotal);
  }
  return recalculateCheckout(
    { ...co, method: 'cash', exactMode: false, received: roundClp(value) },
    subtotal,
  );
}

/**
 * Procesa la edición manual del monto recibido; vaciar el campo reactiva Exacto automáticamente.
 * @param {object} co
 * @param {number} subtotal
 * @param {string} rawInput
 */
export function inputManualCash(co, subtotal, rawInput) {
  const digits = String(rawInput ?? '').replace(/\D/g, '');
  if (!digits) {
    return recalculateCheckout({ ...co, method: 'cash', exactMode: true }, subtotal);
  }
  return recalculateCheckout(
    { ...co, method: 'cash', exactMode: false, received: parseInt(digits, 10) || 0 },
    subtotal,
  );
}

/**
 * Normaliza un umbral almacenado en respaldo o estado local al rango entero 0..999 (por defecto 5).
 * @param {unknown} raw
 * @returns {number}
 */
export function normalizeStoredLowStockThreshold(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw) && Number.isInteger(raw) && raw >= 0) {
    return Math.min(MAX_LOW_STOCK_THRESHOLD, raw);
  }
  return DEFAULT_LOW_STOCK_THRESHOLD;
}

/**
 * Valida la entrada de texto del umbral de stock bajo en Ajustes (vacío o inválido vuelve a 5).
 * @param {unknown} raw
 * @returns {number}
 */
export function parseLowStockThresholdInput(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return DEFAULT_LOW_STOCK_THRESHOLD;
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed)) {
    return MAX_LOW_STOCK_THRESHOLD;
  }
  return Math.min(MAX_LOW_STOCK_THRESHOLD, parsed);
}

/**
 * Calcula la vista previa y el estado resultante al cambiar el medio de pago de una venta confirmada.
 * @param {object} sale
 * @param {string} nextMethod
 * @returns {{ ok: true, unchanged: boolean, clearsDiscountWarning: boolean, previousDiscount: number, nextSale: object } | { ok: false, error: string }}
 */
export function previewSalePaymentChange(sale, nextMethod) {
  if (!isPlainObject(sale)) {
    return { ok: false, error: 'Venta no válida.' };
  }
  if (sale.voided === true) {
    return { ok: false, error: 'No se puede cambiar el medio de pago de una venta anulada.' };
  }
  if (typeof nextMethod !== 'string' || !PAYMENT_METHODS.includes(nextMethod)) {
    return { ok: false, error: 'Medio de pago no válido.' };
  }

  const currentMethod = typeof sale.method === 'string' && PAYMENT_METHODS.includes(sale.method)
    ? sale.method
    : 'cash';
  const subtotal = roundClp(sale.subtotal);
  const prevDiscount = Math.min(subtotal, roundClp(sale.discount));

  if (nextMethod === currentMethod) {
    return {
      ok: true,
      unchanged: true,
      clearsDiscountWarning: false,
      previousDiscount: prevDiscount,
      nextSale: { ...sale },
    };
  }

  if (nextMethod === 'courtesy') {
    // Las cortesías descuentan stock sin sumar a ventas netas ni a efectivo esperado (Constitución Art. VII).
    return {
      ok: true,
      unchanged: false,
      clearsDiscountWarning: prevDiscount > 0,
      previousDiscount: prevDiscount,
      nextSale: {
        ...sale,
        method: 'courtesy',
        discount: 0,
        courtesyValue: subtotal,
        total: 0,
        received: null,
        change: null,
      },
    };
  }

  const isCash = nextMethod === 'cash';
  if (currentMethod === 'courtesy') {
    return {
      ok: true,
      unchanged: false,
      clearsDiscountWarning: false,
      previousDiscount: prevDiscount,
      nextSale: {
        ...sale,
        method: nextMethod,
        courtesyValue: 0,
        discount: 0,
        total: subtotal,
        received: isCash ? subtotal : null,
        change: isCash ? 0 : null,
      },
    };
  }

  const total = Math.max(0, subtotal - prevDiscount);
  return {
    ok: true,
    unchanged: false,
    clearsDiscountWarning: false,
    previousDiscount: prevDiscount,
    nextSale: {
      ...sale,
      method: nextMethod,
      courtesyValue: 0,
      discount: prevDiscount,
      total,
      received: isCash ? total : null,
      change: isCash ? 0 : null,
    },
  };
}

/**
 * Aplica de forma inmutable el cambio de medio de pago sobre una lista de ventas por ID.
 * @param {Array<object>} sales
 * @param {string} saleId
 * @param {string} nextMethod
 * @returns {{ ok: true, sale: object, sales: Array<object> } | { ok: false, error: string, sales: Array<object> }}
 */
export function applySalePaymentChange(sales, saleId, nextMethod) {
  const list = Array.isArray(sales) ? sales : [];
  const idx = list.findIndex(s => s && s.id === saleId);
  if (idx === -1) {
    return { ok: false, error: 'Venta no encontrada.', sales: list.slice() };
  }
  const preview = previewSalePaymentChange(list[idx], nextMethod);
  if (!preview.ok) {
    return { ok: false, error: preview.error, sales: list.slice() };
  }
  const nextSales = list.map((s, i) => (i === idx ? preview.nextSale : s));
  return { ok: true, sale: preview.nextSale, sales: nextSales };
}

/**
 * Formatea la chapa textual de pocas unidades según singular/plural en español.
 * @param {number} units
 * @returns {string}
 */
export function formatLowStockBadge(units) {
  const n = Math.floor(Number(units) || 0);
  if (n < 1) return '';
  return n === 1 ? '¡Queda 1!' : `¡Quedan ${n}!`;
}

/**
 * Clasifica el estado de alerta de stock de un producto en Vender distinguiendo agotado real vs tope en pedido.
 * @param {{ dayRemaining?: number | null, inCartUnits?: number, cartQty?: number, threshold?: number }} [params]
 */
export function getProductTileStockAlert({
  dayRemaining = null,
  inCartUnits = 0,
  cartQty = 0,
  threshold = DEFAULT_LOW_STOCK_THRESHOLD,
} = {}) {
  const canDecrement = roundClp(cartQty) > 0;
  if (dayRemaining === null || dayRemaining === undefined || !Number.isFinite(Number(dayRemaining))) {
    return { level: 'untracked', badgeText: '', neutralText: '', canDecrement };
  }
  const dayRem = Math.floor(Number(dayRemaining));
  if (dayRem <= 0) {
    return { level: 'exhausted', badgeText: 'AGOTADO', neutralText: '', available: 0, canDecrement };
  }
  const available = Math.max(0, dayRem - roundClp(inCartUnits));
  if (available <= 0) {
    return { level: 'in-order-max', badgeText: '0 más · en pedido', neutralText: '', available: 0, canDecrement };
  }
  const safeThreshold = normalizeStoredLowStockThreshold(threshold);
  if (safeThreshold >= 1 && available <= safeThreshold) {
    return { level: 'low', badgeText: formatLowStockBadge(available), neutralText: '', available, canDecrement };
  }
  return { level: 'normal', badgeText: '', neutralText: `Quedan ${available}`, available, canDecrement };
}

/**
 * Calcula la alerta de stock para un combo a partir de su ingrediente con menor disponibilidad controlada.
 * @param {{ items?: Array<{ productId: string, qty: number }>, dayRemainingByProduct?: Record<string, number | null>, inCartUnitsByProduct?: Record<string, number>, cartQty?: number, threshold?: number }} [params]
 */
export function getComboTileStockAlert({
  items = [],
  dayRemainingByProduct = {},
  inCartUnitsByProduct = {},
  cartQty = 0,
  threshold = DEFAULT_LOW_STOCK_THRESHOLD,
} = {}) {
  const canDecrement = roundClp(cartQty) > 0;
  const reqByProduct = new Map();
  if (Array.isArray(items)) {
    for (const item of items) {
      if (!item || typeof item.productId !== 'string') continue;
      const q = Math.floor(Number(item.qty) || 0);
      if (q > 0) {
        reqByProduct.set(item.productId, (reqByProduct.get(item.productId) || 0) + q);
      }
    }
  }

  let hasTrackedIngredient = false;
  let minDayCombos = Infinity;
  let minAvailCombos = Infinity;
  const remMap = isPlainObject(dayRemainingByProduct) ? dayRemainingByProduct : {};
  const cartMap = isPlainObject(inCartUnitsByProduct) ? inCartUnitsByProduct : {};

  for (const [pid, reqQty] of reqByProduct.entries()) {
    const rawRem = Object.hasOwn(remMap, pid) ? remMap[pid] : null;
    if (rawRem === null || rawRem === undefined || !Number.isFinite(Number(rawRem))) continue;
    hasTrackedIngredient = true;
    const dayRem = Math.floor(Number(rawRem));
    const inCart = Object.hasOwn(cartMap, pid) ? roundClp(cartMap[pid]) : 0;
    const dayCombos = Math.floor(Math.max(0, dayRem) / reqQty);
    const availCombos = Math.floor(Math.max(0, dayRem - inCart) / reqQty);
    if (dayCombos < minDayCombos) minDayCombos = dayCombos;
    if (availCombos < minAvailCombos) minAvailCombos = availCombos;
  }

  if (!hasTrackedIngredient) {
    return { level: 'untracked', badgeText: '', canDecrement };
  }
  if (minDayCombos <= 0) {
    return { level: 'exhausted', badgeText: 'AGOTADO', available: 0, canDecrement };
  }
  if (minAvailCombos <= 0) {
    return { level: 'in-order-max', badgeText: '0 más · en pedido', available: 0, canDecrement };
  }
  const safeThreshold = normalizeStoredLowStockThreshold(threshold);
  if (safeThreshold >= 1 && minAvailCombos <= safeThreshold) {
    return { level: 'low', badgeText: formatLowStockBadge(minAvailCombos), available: minAvailCombos, canDecrement };
  }
  return { level: 'normal', badgeText: '', available: minAvailCombos, canDecrement };
}

/**
 * Clasifica la fila de Stock del día en Caja en rojo (AGOTADO), ámbar (Stock bajo) o normal.
 * @param {number | null | undefined} dayRemaining
 * @param {number} [threshold]
 * @returns {{ level: 'untracked' | 'exhausted' | 'low' | 'normal', badgeText: string }}
 */
export function getCashDayStockAlert(dayRemaining, threshold = DEFAULT_LOW_STOCK_THRESHOLD) {
  if (dayRemaining === null || dayRemaining === undefined || !Number.isFinite(Number(dayRemaining))) {
    return { level: 'untracked', badgeText: '' };
  }
  const dayRem = Math.floor(Number(dayRemaining));
  if (dayRem <= 0) {
    return { level: 'exhausted', badgeText: 'AGOTADO' };
  }
  const safeThreshold = normalizeStoredLowStockThreshold(threshold);
  if (safeThreshold >= 1 && dayRem <= safeThreshold) {
    return { level: 'low', badgeText: 'Stock bajo' };
  }
  return { level: 'normal', badgeText: '' };
}

function expandLineUnitIngredients(line, combos = []) {
  const map = Object.create(null);
  if (!line || typeof line !== 'object') return map;
  if (line.type === 'combo') {
    const comboItems = Array.isArray(line.items)
      ? line.items
      : (Array.isArray(combos) ? combos.find(c => c && c.id === line.refId)?.items : null);
    if (Array.isArray(comboItems)) {
      for (const item of comboItems) {
        if (!item || typeof item.productId !== 'string' || !item.productId) continue;
        const q = Math.floor(Number(item.qty) || 0);
        if (q > 0) map[item.productId] = (map[item.productId] || 0) + q;
      }
    }
    return map;
  }
  if (typeof line.refId === 'string' && line.refId) {
    map[line.refId] = 1;
  }
  return map;
}

function accumulateLinesIngredients(lines, combos = []) {
  const totals = Object.create(null);
  if (!Array.isArray(lines)) return totals;
  for (const line of lines) {
    const lineQty = Math.floor(Number(line?.qty) || 0);
    if (lineQty <= 0) continue;
    const perUnit = expandLineUnitIngredients(line, combos);
    for (const [pid, unitQty] of Object.entries(perUnit)) {
      totals[pid] = (totals[pid] || 0) + unitQty * lineQty;
    }
  }
  return totals;
}

function cloneOrderLine(line) {
  const copy = {
    type: line.type === 'combo' ? 'combo' : 'product',
    refId: String(line.refId ?? ''),
    name: String(line.name ?? ''),
    unitPrice: roundClp(line.unitPrice),
    qty: Math.max(1, Math.floor(Number(line.qty) || 0)),
  };
  if (copy.type === 'combo' && Array.isArray(line.items)) {
    copy.items = line.items
      .filter(it => it && typeof it.productId === 'string')
      .map(it => ({ productId: it.productId, qty: Math.max(1, Math.floor(Number(it.qty) || 0)) }));
  }
  return copy;
}

function normalizeComboRecipeKey(items) {
  if (!Array.isArray(items)) return '';
  const grouped = Object.create(null);
  for (const it of items) {
    if (!it || typeof it.productId !== 'string') continue;
    const q = Math.floor(Number(it.qty) || 0);
    if (q > 0) grouped[it.productId] = (grouped[it.productId] || 0) + q;
  }
  return Object.keys(grouped).sort().map(pid => `${pid}:${grouped[pid]}`).join('|');
}

function linesMatchForConsolidation(a, b) {
  if (!a || !b) return false;
  if (a.type !== b.type || a.refId !== b.refId) return false;
  if (roundClp(a.unitPrice) !== roundClp(b.unitPrice)) return false;
  if (a.type === 'combo') {
    return normalizeComboRecipeKey(a.items) === normalizeComboRecipeKey(b.items);
  }
  return true;
}

function areOrderLinesEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const la = a[i];
    const lb = b[i];
    if (!la || !lb) return false;
    if (!linesMatchForConsolidation(la, lb)) return false;
    if (Math.floor(Number(la.qty) || 0) !== Math.floor(Number(lb.qty) || 0)) return false;
    if (String(la.name ?? '') !== String(lb.name ?? '')) return false;
  }
  return true;
}

/**
 * Calcula cuántas unidades de la línea origen pueden intercambiarse por el candidato considerando
 * ingredientes liberados por la línea origen y el consumo vigente del borrador.
 * @param {{ sourceLine?: object, candidate?: object, draftLines?: Array<object>, originalLines?: Array<object>, dayRemainingByProduct?: Record<string, number | null>, combos?: Array<object> }} [params]
 * @returns {number}
 */
export function computeMaxSwappableUnits({
  sourceLine,
  candidate,
  draftLines = [],
  originalLines = [],
  dayRemainingByProduct = {},
  combos = [],
} = {}) {
  const sourceQty = Math.floor(Number(sourceLine?.qty) || 0);
  if (!sourceLine || !candidate || sourceQty < 1) return 0;

  const remMap = isPlainObject(dayRemainingByProduct) ? dayRemainingByProduct : {};
  const origUnits = accumulateLinesIngredients(originalLines, combos);
  const draftUnits = accumulateLinesIngredients(draftLines, combos);
  const sourcePerUnit = expandLineUnitIngredients(sourceLine, combos);
  const candPerUnit = expandLineUnitIngredients(candidate, combos);

  let maxK = sourceQty;
  for (const [pid, candQty] of Object.entries(candPerUnit)) {
    if (candQty <= 0) continue;
    const rawRem = Object.hasOwn(remMap, pid) ? remMap[pid] : null;
    if (rawRem === null || rawRem === undefined || !Number.isFinite(Number(rawRem))) continue;

    // El pedido original ya estaba descontado del stock del día, así que se suma de vuelta antes de restar el borrador.
    const freeInDraft = Math.floor(Number(rawRem)) + (origUnits[pid] || 0) - (draftUnits[pid] || 0);
    const srcQty = sourcePerUnit[pid] || 0;
    const delta = srcQty - candQty;

    if (delta >= 0) {
      if (freeInDraft + delta < 0) return 0;
      continue;
    }

    const netNeed = -delta;
    if (freeInDraft <= 0) return 0;
    maxK = Math.min(maxK, Math.floor(freeInDraft / netNeed));
    if (maxK <= 0) return 0;
  }

  return Math.max(0, Math.min(sourceQty, maxK));
}

/**
 * Lista los productos y combos visibles del mismo precio unitario (> $0) con su máximo intercambiable.
 * @param {{ sourceLine?: object, draftLines?: Array<object>, originalLines?: Array<object>, products?: Array<object>, combos?: Array<object>, dayRemainingByProduct?: Record<string, number | null> }} [params]
 * @returns {Array<object>}
 */
export function listEquivalentCandidates({
  sourceLine,
  draftLines = [],
  originalLines = [],
  products = [],
  combos = [],
  dayRemainingByProduct = {},
} = {}) {
  const targetPrice = roundClp(sourceLine?.unitPrice);
  if (!sourceLine || targetPrice <= 0) return [];

  const result = [];
  const pushIfMatch = (type, item) => {
    if (!item || !item.active || typeof item.id !== 'string' || !item.id) return;
    const price = roundClp(item.price);
    if (price <= 0 || price !== targetPrice) return;
    if (sourceLine.type === type && sourceLine.refId === item.id) return;

    const candidate = {
      key: `${type}:${item.id}`,
      type,
      refId: item.id,
      name: String(item.name ?? ''),
      unitPrice: price,
      ...(type === 'combo'
        ? {
          items: Array.isArray(item.items)
            ? item.items.filter(x => x && typeof x.productId === 'string').map(x => ({ productId: x.productId, qty: Math.max(1, Math.floor(Number(x.qty) || 0)) }))
            : [],
        }
        : {}),
    };
    const maxSwappable = computeMaxSwappableUnits({
      sourceLine,
      candidate,
      draftLines,
      originalLines,
      dayRemainingByProduct,
      combos,
    });
    result.push({
      ...candidate,
      maxSwappable,
      exhausted: maxSwappable <= 0,
    });
  };

  if (Array.isArray(products)) {
    for (const p of products) pushIfMatch('product', p);
  }
  if (Array.isArray(combos)) {
    for (const c of combos) pushIfMatch('combo', c);
  }
  return result;
}

/**
 * Aplica un intercambio de unidades en el borrador de líneas, consolidando destinos equivalentes.
 * @param {{ draftLines?: Array<object>, lineIndex?: number, candidate?: object, qty?: number, originalLines?: Array<object>, dayRemainingByProduct?: Record<string, number | null>, combos?: Array<object> }} [params]
 * @returns {{ ok: true, lines: Array<object> } | { ok: false, error: string }}
 */
export function applyDraftLineSwap({
  draftLines,
  lineIndex,
  candidate,
  qty = 1,
  originalLines,
  dayRemainingByProduct = {},
  combos = [],
} = {}) {
  if (!Array.isArray(draftLines) || !Number.isInteger(lineIndex) || lineIndex < 0 || lineIndex >= draftLines.length) {
    return { ok: false, error: 'Línea de pedido no válida.' };
  }
  const sourceLine = draftLines[lineIndex];
  if (!sourceLine || !candidate || typeof candidate !== 'object') {
    return { ok: false, error: 'Alternativa no válida.' };
  }
  const candPrice = roundClp(candidate.unitPrice);
  const srcPrice = roundClp(sourceLine.unitPrice);
  if (candPrice <= 0 || candPrice !== srcPrice) {
    return { ok: false, error: 'Solo se permiten cambios por ítems de igual precio.' };
  }
  if (sourceLine.type === candidate.type && sourceLine.refId === candidate.refId) {
    return { ok: false, error: 'Elige un ítem distinto al actual.' };
  }
  const swapQty = Number(qty);
  if (!Number.isInteger(swapQty) || swapQty < 1) {
    return { ok: false, error: 'Cantidad de cambio no válida.' };
  }

  const maxSwappable = computeMaxSwappableUnits({
    sourceLine,
    candidate,
    draftLines,
    originalLines: Array.isArray(originalLines) ? originalLines : draftLines,
    dayRemainingByProduct,
    combos,
  });
  if (swapQty > maxSwappable) {
    return { ok: false, error: 'Stock insuficiente para realizar ese cambio.' };
  }

  const nextLines = draftLines.map(cloneOrderLine);
  const updatedSource = nextLines[lineIndex];
  updatedSource.qty -= swapQty;
  if (updatedSource.qty <= 0) {
    nextLines.splice(lineIndex, 1);
  }

  const destLine = cloneOrderLine({
    type: candidate.type === 'combo' ? 'combo' : 'product',
    refId: candidate.refId,
    name: candidate.name,
    unitPrice: candPrice,
    qty: swapQty,
    ...(candidate.type === 'combo' ? { items: candidate.items || [] } : {}),
  });
  const existingIdx = nextLines.findIndex(l => linesMatchForConsolidation(l, destLine));
  if (existingIdx !== -1) {
    nextLines[existingIdx].qty += swapQty;
  } else {
    nextLines.push(destLine);
  }

  return { ok: true, lines: nextLines };
}

/**
 * Calcula la vista previa atómica de cambios de ítems y/o medio de pago sobre una venta confirmada.
 * @param {object} sale
 * @param {{ nextMethod?: string, nextLines?: Array<object> }} [changes]
 * @returns {{ ok: true, unchanged: boolean, linesChanged: boolean, paymentChanged: boolean, clearsDiscountWarning: boolean, previousDiscount: number, nextSale: object } | { ok: false, error: string }}
 */
export function previewSaleModification(sale, { nextMethod, nextLines } = {}) {
  if (!isPlainObject(sale)) {
    return { ok: false, error: 'Venta no válida.' };
  }
  if (sale.voided === true) {
    return { ok: false, error: 'No se puede modificar una venta anulada.' };
  }

  const hasSaleLines = Array.isArray(sale.lines);
  let resolvedLines;
  let linesChanged = false;

  if (nextLines !== undefined && hasSaleLines) {
    if (!Array.isArray(nextLines) || nextLines.length === 0) {
      return { ok: false, error: 'El pedido debe conservar al menos un ítem.' };
    }
    let linesSubtotal = 0;
    resolvedLines = [];
    for (const rawLine of nextLines) {
      if (!isPlainObject(rawLine)) {
        return { ok: false, error: 'Línea de pedido no válida.' };
      }
      const qty = Number(rawLine.qty);
      if (!Number.isInteger(qty) || qty < 1) {
        return { ok: false, error: 'Cantidad de línea no válida.' };
      }
      const unitPrice = roundClp(rawLine.unitPrice);
      linesSubtotal += unitPrice * qty;
      resolvedLines.push(cloneOrderLine(rawLine));
    }
    if (linesSubtotal !== roundClp(sale.subtotal)) {
      return { ok: false, error: 'Los ítems modificados deben mantener exactamente el subtotal original.' };
    }
    linesChanged = !areOrderLinesEqual(sale.lines, resolvedLines);
  } else if (hasSaleLines) {
    resolvedLines = sale.lines.map(cloneOrderLine);
  }

  const targetMethod = nextMethod ?? (typeof sale.method === 'string' && PAYMENT_METHODS.includes(sale.method) ? sale.method : 'cash');
  const candidateSale = resolvedLines !== undefined ? { ...sale, lines: resolvedLines } : { ...sale };
  const payPreview = previewSalePaymentChange(candidateSale, targetMethod);
  if (!payPreview.ok) {
    return payPreview;
  }

  const paymentChanged = !payPreview.unchanged;
  return {
    ok: true,
    unchanged: !linesChanged && !paymentChanged,
    linesChanged,
    paymentChanged,
    clearsDiscountWarning: payPreview.clearsDiscountWarning,
    previousDiscount: payPreview.previousDiscount,
    nextSale: payPreview.nextSale,
  };
}

/**
 * Aplica de forma inmutable modificaciones de líneas y/o medio de pago sobre la lista de ventas.
 * @param {Array<object>} sales
 * @param {string} saleId
 * @param {{ nextMethod?: string, nextLines?: Array<object> }} [changes]
 * @returns {{ ok: true, sale: object, sales: Array<object> } | { ok: false, error: string, sales: Array<object> }}
 */
export function applySaleModification(sales, saleId, changes = {}) {
  const list = Array.isArray(sales) ? sales : [];
  const idx = list.findIndex(s => s && s.id === saleId);
  if (idx === -1) {
    return { ok: false, error: 'Venta no encontrada.', sales: list.slice() };
  }
  const preview = previewSaleModification(list[idx], changes);
  if (!preview.ok) {
    return { ok: false, error: preview.error, sales: list.slice() };
  }
  const nextSales = list.map((s, i) => (i === idx ? preview.nextSale : s));
  return { ok: true, sale: preview.nextSale, sales: nextSales };
}

/**
 * Devuelve una copia fresca de los tres subtipos iniciales de Point Smart 2.
 * @returns {Array<{ id: string, name: string, ratePct: number, fixedFee: number, plusVat: boolean }>}
 */
export function createDefaultPointSubtypes() {
  return DEFAULT_POINT_SUBTYPES.map(s => ({ ...s }));
}

function parseSubtypeRatePct(raw) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0 || raw > 100) return null;
    const str = String(raw);
    if (!/^\d+(?:\.\d{1,2})?$/.test(str)) return null;
    return Number(str);
  }
  if (typeof raw === 'string') {
    const normalized = raw.trim().replace(',', '.');
    if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
    const num = Number(normalized);
    if (!Number.isFinite(num) || num < 0 || num > 100) return null;
    return num;
  }
  return null;
}

function parseSubtypeFixedFee(raw) {
  if (raw === '' || raw === null || raw === undefined) return 0;
  if (typeof raw === 'number') {
    if (!Number.isSafeInteger(raw) || raw < 0 || raw > MAX_POINT_FIXED_FEE) return null;
    return raw;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return 0;
    if (!/^\d+$/.test(trimmed)) return null;
    const num = Number(trimmed);
    if (!Number.isSafeInteger(num) || num < 0 || num > MAX_POINT_FIXED_FEE) return null;
    return num;
  }
  return null;
}

/**
 * Valida la lista de subtipos Point Smart 2 ingresada en Ajustes (1..8 subtipos únicos y tasas válidas).
 * @param {unknown} rawList
 * @param {() => string} [uidFn]
 * @returns {{ ok: true, subtypes: Array<{ id: string, name: string, ratePct: number, fixedFee: number, plusVat: boolean }> } | { ok: false, error: string }}
 */
export function validatePointSubtypesInput(rawList, uidFn = defaultUid) {
  if (!Array.isArray(rawList) || rawList.length < 1 || rawList.length > MAX_POINT_SUBTYPES) {
    return { ok: false, error: `Debes configurar entre 1 y ${MAX_POINT_SUBTYPES} tipos de tarjeta.` };
  }
  const seenNames = new Set();
  const subtypes = [];
  for (const raw of rawList) {
    if (!isPlainObject(raw)) {
      return { ok: false, error: 'Formato de tipo de tarjeta inválido.' };
    }
    const name = typeof raw.name === 'string' ? raw.name.trim() : '';
    if (!name || name.length > MAX_POINT_SUBTYPE_NAME_LENGTH) {
      return { ok: false, error: `Cada tipo debe tener un nombre de 1 a ${MAX_POINT_SUBTYPE_NAME_LENGTH} caracteres.` };
    }
    const key = name.toLocaleLowerCase('es-CL');
    if (seenNames.has(key)) {
      return { ok: false, error: `El nombre "${name}" está repetido.` };
    }
    seenNames.add(key);

    const ratePct = parseSubtypeRatePct(raw.ratePct);
    if (ratePct === null) {
      return { ok: false, error: `Porcentaje inválido en "${name}" (usa 0 a 100 con hasta 2 decimales).` };
    }
    const fixedFee = parseSubtypeFixedFee(raw.fixedFee);
    if (fixedFee === null) {
      return { ok: false, error: `Costo fijo inválido en "${name}" (entero entre $0 y $999.999).` };
    }
    const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : uidFn();
    subtypes.push({
      id,
      name,
      ratePct,
      fixedFee,
      plusVat: Boolean(raw.plusVat),
    });
  }
  return { ok: true, subtypes };
}

/**
 * Normaliza subtipos desde respaldo o estado almacenado; ante lista ausente o inválida vuelve a los 3 por defecto.
 * @param {unknown} raw
 * @returns {Array<{ id: string, name: string, ratePct: number, fixedFee: number, plusVat: boolean }>}
 */
export function normalizeStoredPointSubtypes(raw) {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_POINT_SUBTYPES) {
    return createDefaultPointSubtypes();
  }
  let seq = 0;
  const check = validatePointSubtypesInput(raw, () => `pt-${++seq}`);
  return check.ok ? check.subtypes : createDefaultPointSubtypes();
}

/**
 * Calcula la comisión entera CLP de un subtipo Point Smart 2 considerando % + costo fijo por venta + IVA 19% opcional.
 * @param {{ amount?: number, txCount?: number, ratePct?: number, fixedFee?: number, plusVat?: boolean }} [params]
 * @returns {number}
 */
export function calculatePointSubtypeFee({
  amount = 0,
  txCount = 0,
  ratePct = 0,
  fixedFee = 0,
  plusVat = false,
} = {}) {
  const cleanAmount = roundClp(amount);
  if (cleanAmount <= 0) return 0;
  const cleanRate = Number.isFinite(Number(ratePct)) ? Math.max(0, Math.min(100, Number(ratePct))) : 0;
  const cleanFixed = Math.min(MAX_POINT_FIXED_FEE, roundClp(fixedFee));
  const cleanTx = roundClp(txCount);
  const rawFee = (cleanAmount * (cleanRate / 100)) + (cleanFixed * cleanTx);
  return Math.max(0, Math.round(rawFee * (plusVat ? 1.19 : 1)));
}

/**
 * Sanitiza la instantánea histórica de Point Smart 2 guardada en un día cerrado.
 * @param {unknown} raw
 * @returns {object | null}
 */
export function sanitizeStoredPointSummary(raw) {
  if (!isPlainObject(raw) || !Array.isArray(raw.lines)) return null;
  const lines = [];
  for (const item of raw.lines) {
    if (!isPlainObject(item)) continue;
    const clean = sanitizeRecord(item);
    const name = typeof clean.name === 'string' ? clean.name.trim().slice(0, MAX_POINT_SUBTYPE_NAME_LENGTH) : '';
    if (!name) continue;
    const amount = roundClp(clean.amount);
    const txCount = roundClp(clean.txCount);
    const ratePct = parseSubtypeRatePct(clean.ratePct) ?? 0;
    const fixedFee = parseSubtypeFixedFee(clean.fixedFee) ?? 0;
    const plusVat = Boolean(clean.plusVat);
    const fee = typeof clean.fee === 'number' && Number.isFinite(clean.fee) && clean.fee >= 0
      ? Math.round(clean.fee)
      : calculatePointSubtypeFee({ amount, txCount, ratePct, fixedFee, plusVat });
    lines.push({
      subtypeId: typeof clean.subtypeId === 'string' && clean.subtypeId.trim() ? clean.subtypeId.trim() : name.toLocaleLowerCase('es-CL'),
      name,
      ratePct,
      fixedFee,
      plusVat,
      amount,
      txCount,
      fee,
    });
  }
  const declaredTotal = roundClp(raw.declaredTotal);
  const totalFee = roundClp(raw.totalFee);
  const netPayout = Number.isFinite(Number(raw.netPayout)) ? Math.round(Number(raw.netPayout)) : declaredTotal - totalFee;
  return {
    declaredTotal,
    totalFee,
    netPayout,
    appCardTotalAtClose: roundClp(raw.appCardTotalAtClose),
    lines,
  };
}

/**
 * Prepara las filas de Point Smart 2 en Arqueo y cierre aplicando tasas vigentes a subtipos activos
 * y conservando líneas históricas con monto > $0 cuyos subtipos fueron eliminados en Ajustes.
 * @param {Array<object>} configuredSubtypes
 * @param {object | null} [previousPointSummary]
 * @returns {Array<object>}
 */
export function buildCloseDayPointRows(configuredSubtypes, previousPointSummary = null) {
  const activeSubtypes = normalizeStoredPointSubtypes(configuredSubtypes);
  const prevSummary = sanitizeStoredPointSummary(previousPointSummary);
  const prevLines = prevSummary ? prevSummary.lines : [];
  const usedPrevIndexes = new Set();

  const rows = activeSubtypes.map(sub => {
    let idx = prevLines.findIndex((l, i) => !usedPrevIndexes.has(i) && l.subtypeId === sub.id);
    if (idx === -1) {
      const subNameKey = sub.name.toLocaleLowerCase('es-CL');
      idx = prevLines.findIndex((l, i) => !usedPrevIndexes.has(i) && l.name.toLocaleLowerCase('es-CL') === subNameKey);
    }
    const prev = idx !== -1 ? prevLines[idx] : null;
    if (idx !== -1) usedPrevIndexes.add(idx);
    return {
      subtypeId: sub.id,
      name: sub.name,
      ratePct: sub.ratePct,
      fixedFee: sub.fixedFee,
      plusVat: sub.plusVat,
      amountRaw: prev && prev.amount > 0 ? String(prev.amount) : '',
      txCountRaw: prev && prev.txCount > 0 ? String(prev.txCount) : '',
      historical: false,
    };
  });

  // Las líneas históricas eliminadas solo se mantienen visibles al reabrir si tenían monto declarado > $0.
  prevLines.forEach((prev, i) => {
    if (usedPrevIndexes.has(i) || prev.amount <= 0) return;
    rows.push({
      subtypeId: prev.subtypeId,
      name: prev.name,
      ratePct: prev.ratePct,
      fixedFee: prev.fixedFee,
      plusVat: prev.plusVat,
      amountRaw: String(prev.amount),
      txCountRaw: prev.txCount > 0 ? String(prev.txCount) : '',
      historical: true,
    });
  });

  return rows;
}

const parseRawDigitsInt = raw => {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return 0;
  const num = Number(digits.slice(0, 15));
  return Number.isSafeInteger(num) ? num : Number.MAX_SAFE_INTEGER;
};

/**
 * Evalúa las filas ingresadas en Point Smart 2 al cierre: valida N° de ventas con costo fijo,
 * calcula comisiones enteras, detecta descuadre informativo vs Tarjeta MP y genera instantánea.
 * @param {Array<object>} [rows]
 * @param {number} [appCardTotal]
 */
export function evaluatePointSummaryDraft(rows = [], appCardTotal = 0) {
  const list = Array.isArray(rows) ? rows : [];
  const evaluatedRows = [];
  const snapshotLines = [];
  let declaredTotal = 0;
  let totalFee = 0;

  for (const row of list) {
    if (!row || typeof row !== 'object') continue;
    const amount = parseRawDigitsInt(row.amountRaw ?? row.amount);
    const fixedFee = Math.min(MAX_POINT_FIXED_FEE, roundClp(row.fixedFee));
    const txCount = fixedFee > 0 ? parseRawDigitsInt(row.txCountRaw ?? row.txCount) : 0;

    if (fixedFee > 0 && amount > 0 && txCount < 1) {
      return {
        ok: false,
        error: `Ingresa la cantidad de ventas para ${row.name} (tiene costo fijo por transacción).`,
        missingTxSubtypeName: String(row.name ?? ''),
      };
    }

    const ratePct = Number.isFinite(Number(row.ratePct)) ? Math.max(0, Math.min(100, Number(row.ratePct))) : 0;
    const plusVat = Boolean(row.plusVat);
    const fee = calculatePointSubtypeFee({ amount, txCount, ratePct, fixedFee, plusVat });

    declaredTotal += amount;
    totalFee += fee;

    evaluatedRows.push({
      ...row,
      amount,
      txCount,
      fee,
    });
    snapshotLines.push({
      subtypeId: String(row.subtypeId ?? ''),
      name: String(row.name ?? ''),
      ratePct,
      fixedFee,
      plusVat,
      amount,
      txCount,
      fee,
    });
  }

  const netPayout = declaredTotal - totalFee;
  const cleanAppCard = roundClp(appCardTotal);
  const hasCardMismatch = declaredTotal > 0 && declaredTotal !== cleanAppCard;
  const cardDiff = declaredTotal - cleanAppCard;

  return {
    ok: true,
    declaredTotal,
    totalFee,
    netPayout,
    cardDiff,
    hasCardMismatch,
    rows: evaluatedRows,
    snapshot: {
      declaredTotal,
      totalFee,
      netPayout,
      appCardTotalAtClose: cleanAppCard,
      lines: snapshotLines,
    },
  };
}

/**
 * Suma los montos declarados, comisiones y abono neto de Point Smart 2 para un conjunto de días.
 * Incluye instantáneas previas aunque el día esté reabierto temporalmente hasta confirmar un nuevo cierre.
 * @param {Record<string, object> | null | undefined} daysMap
 * @param {Array<string> | null} [dayKeys]
 * @returns {{ pointDeclared: number, pointFee: number, pointNetPayout: number }}
 */
export function summarizePointForDays(daysMap, dayKeys = null) {
  if (!isPlainObject(daysMap)) {
    return { pointDeclared: 0, pointFee: 0, pointNetPayout: 0 };
  }
  const keys = Array.isArray(dayKeys)
    ? dayKeys.filter(k => typeof k === 'string' && Object.hasOwn(daysMap, k))
    : Object.keys(daysMap);

  let pointDeclared = 0;
  let pointFee = 0;
  let pointNetPayout = 0;
  for (const key of keys) {
    const day = daysMap[key];
    if (!day || !Object.hasOwn(day, 'pointSummary')) continue;
    const summary = sanitizeStoredPointSummary(day.pointSummary);
    if (!summary) continue;
    pointDeclared += summary.declaredTotal;
    pointFee += summary.totalFee;
    pointNetPayout += summary.netPayout;
  }
  return { pointDeclared, pointFee, pointNetPayout };
}
