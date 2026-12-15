// Catálogo de iconos vectoriales de trazo continuo para Caja Feria (cero dependencias y sin emojis).

const SVG_BASE = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

export const ICONS = Object.freeze({
  // Navegación principal (barra inferior)
  sell: '<path d="M6 7h12l1 12H5L6 7Z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/>',
  orders: '<path d="M8 6h12"/><path d="M8 12h12"/><path d="M8 18h12"/><path d="M4 6h.01"/><path d="M4 12h.01"/><path d="M4 18h.01"/>',
  cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M7 12h.01"/><path d="M17 12h.01"/>',
  reports: '<path d="M4 20h16"/><path d="M7 16v-4"/><path d="M12 16V8"/><path d="M17 16v-7"/>',
  settings: '<path d="M4 7h10"/><path d="M18 7h2"/><circle cx="16" cy="7" r="2"/><path d="M4 17h4"/><path d="M12 17h8"/><circle cx="10" cy="17" r="2"/>',

  // Medios de pago en cobro
  paymentCash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4"/><path d="M18 10v4"/>',
  paymentTransfer: '<path d="M7 7h11l-3-3"/><path d="M17 17H6l3 3"/>',
  paymentCard: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19"/><path d="M7 15h4"/>',
  paymentCourtesy: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8"/><path d="M12 8v12"/><path d="M12 8H8.5a2 2 0 1 1 0-4C11 4 12 8 12 8Z"/><path d="M12 8h3.5a2 2 0 1 0 0-4C13 4 12 8 12 8Z"/>',

  // Estados y acciones operativas
  emptyDay: '<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8h14v-8"/><path d="M9 20v-5h6v5"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  check: '<path d="M5 12.5 9.5 17 19 7.5"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v5"/><path d="M14 11v5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  backup: '<path d="M12 4v10"/><path d="M8 10l4 4 4-4"/><path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"/>',
  restore: '<path d="M12 15V5"/><path d="M8 9l4-4 4 4"/><path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"/>',
  excel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M9 4v16"/><path d="M15 4v16"/>',
  warning: '<path d="M12 3 2.5 19.5h19L12 3Z"/><path d="M12 10v4"/><path d="M12 17h.01"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  close: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
});

/**
 * Devuelve un elemento <svg> listo para incrustar en el DOM usando currentColor.
 * @param {string} name
 * @param {string} [className]
 * @returns {string}
 */
export function icon(name, className = '') {
  if (!Object.hasOwn(ICONS, name)) {
    throw new Error(`Unknown icon: ${name}`);
  }
  const safeClass = String(className).replace(/[^a-zA-Z0-9 _-]/g, '').trim();
  const classAttr = safeClass ? ` class="${safeClass}"` : '';
  return `<svg${classAttr} ${SVG_BASE}>${ICONS[name]}</svg>`;
}
