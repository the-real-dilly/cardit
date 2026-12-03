/**
 * Crisp custom inline SVG icon and card-network mark library.
 * Eliminates raw Unicode glyph hacks and gives Cardit consistent fintech craft.
 */

export const ICONS = {
  lock: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  shieldCheck: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
  checkCircle: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>`,
  check: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`,
  x: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
  eye: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>`,
  eyeOff: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.5 0-10-7-10-7a21.8 21.8 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c6.5 0 10 7 10 7a21.8 21.8 0 0 1-2.67 3.88"/><path d="M1 1l22 22"/></svg>`,
  trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>`,
  copy: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  barcode: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M3 5v14"/><path d="M7 5v14"/><path d="M11 5v14"/><path d="M15 5v14"/><path d="M19 5v14"/><path d="M21 5v14"/></svg>`,
  download: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  printer: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
  plus: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>`,
  chevronDown: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`,
  contactless: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M8.5 14.5a3.5 3.5 0 0 0 0-5"/><path d="M11.8 17a7 7 0 0 0 0-10"/><path d="M15.2 19.5a10.5 10.5 0 0 0 0-15"/></svg>`,
  emvChip: `<svg class="emv-chip-svg" width="40" height="30" viewBox="0 0 40 30" fill="none" aria-hidden="true"><rect x="0.75" y="0.75" width="38.5" height="28.5" rx="5.25" fill="#D5B163" stroke="rgba(78,54,14,0.45)" stroke-width="1.2"/><rect x="1.5" y="1.5" width="37" height="13" rx="4" fill="rgba(255,244,210,0.3)"/><path d="M13 1v28M27 1v28M1 10h12M27 10h12M1 20h12M27 20h12M13 15h14" stroke="rgba(78,54,14,0.42)" stroke-width="1.1"/></svg>`,
  creditCard: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2.5"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="6" y1="15" x2="10" y2="15"/></svg>`,
  arrowRight: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`,
  editPencil: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
};

/**
 * Render an authentic, understated network/brand emblem for the physical card face.
 *
 * @param {string} brandOrDestId
 * @returns {string}
 */
export function renderCardMark(brandOrDestId) {
  switch (brandOrDestId) {
    case 'visa':
    case 'cardit_visa':
      return `<span class="card-network-mark mark-visa" aria-hidden="true">VISA</span>`;
    case 'mastercard':
      return `<span class="card-network-mark mark-mc" aria-hidden="true"><svg width="36" height="22" viewBox="0 0 36 22"><circle cx="13" cy="11" r="9.5" fill="#EB001B" fill-opacity="0.9"/><circle cx="23" cy="11" r="9.5" fill="#F79E1B" fill-opacity="0.88"/></svg></span>`;
    case 'amex':
      return `<span class="card-network-mark mark-amex" aria-hidden="true">AMEX</span>`;
    case 'discover':
      return `<span class="card-network-mark mark-discover" aria-hidden="true">DISCOVER</span>`;
    case 'target':
    case 'target_egift':
      return `<span class="card-network-mark" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="3.2"/><circle cx="12" cy="12" r="3.4" fill="currentColor"/></svg></span>`;
    case 'amazon':
    case 'amazon_egift':
      return `<span class="card-network-mark mark-amazon" aria-hidden="true">amazon<svg width="32" height="8" viewBox="0 0 32 8" fill="none"><path d="M2 2.2c7.5 4.8 18.5 4.8 26.5.2" stroke="#F5A623" stroke-width="2" stroke-linecap="round"/><path d="M26 1.4l3.5.9-1.2 3.3" stroke="#F5A623" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
    case 'starbucks':
    case 'starbucks_egift':
      return `<span class="card-network-mark" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9.5"/><path d="m12 6.8 1.55 3.15 3.45.5-2.5 2.44.59 3.44L12 14.7l-3.09 1.63.59-3.44-2.5-2.44 3.45-.5L12 6.8z" fill="currentColor"/></svg></span>`;
    case 'apple':
    case 'apple_egift':
      return `<span class="card-network-mark mark-apple" aria-hidden="true">Apple</span>`;
    case 'walmart':
      return `<span class="card-network-mark" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" stroke="#FFC220" stroke-width="2.4" stroke-linecap="round"><path d="M12 3v4.5M12 16.5V21M4.2 7.5l3.9 2.25M15.9 14.25l3.9 2.25M19.8 7.5l-3.9 2.25M8.1 14.25l-3.9 2.25"/></svg></span>`;
    case 'steam':
      return `<span class="card-network-mark mark-steam" aria-hidden="true">STEAM</span>`;
    default:
      return `<span class="card-network-mark mark-generic" aria-hidden="true">GIFT</span>`;
  }
}
