import { parseCents, assertCents } from './money.js';

/**
 * Supported source gift card brands & payment networks.
 * Open-loop prepaid cards enforce Luhn checksum, expiration date, and CVV.
 * Closed-loop retailer gift cards enforce format and PIN rules specific to each merchant.
 */
export const BRANDS = {
  visa: {
    id: 'visa',
    name: 'Visa Gift Card',
    shortName: 'Visa',
    kind: 'open_loop',
    codeType: 'digits',
    lengths: [16],
    luhn: true,
    requiresExpiry: true,
    securityLabel: 'CVV',
    securityLength: [3],
    requiresSecurity: true,
    placeholder: '4532 0151 1283 0366',
    securityPlaceholder: '412',
    surface: 'linear-gradient(135deg, hsl(218, 42%, 20%) 0%, hsl(212, 48%, 30%) 100%)',
    badgeBg: 'hsl(215, 45%, 24%)',
    badgeText: '#ffffff',
  },
  mastercard: {
    id: 'mastercard',
    name: 'Mastercard Gift Card',
    shortName: 'Mastercard',
    kind: 'open_loop',
    codeType: 'digits',
    lengths: [16],
    luhn: true,
    requiresExpiry: true,
    securityLabel: 'CVC',
    securityLength: [3],
    requiresSecurity: true,
    placeholder: '5425 2334 3010 9903',
    securityPlaceholder: '829',
    surface: 'linear-gradient(135deg, hsl(18, 30%, 19%) 0%, hsl(24, 38%, 28%) 100%)',
    badgeBg: 'hsl(18, 45%, 28%)',
    badgeText: '#ffffff',
  },
  amex: {
    id: 'amex',
    name: 'Amex Gift Card',
    shortName: 'Amex',
    kind: 'open_loop',
    codeType: 'digits',
    lengths: [15],
    luhn: true,
    requiresExpiry: true,
    securityLabel: 'CID (4 digits)',
    securityLength: [4],
    requiresSecurity: true,
    placeholder: '3782 822463 10005',
    securityPlaceholder: '4912',
    surface: 'linear-gradient(135deg, hsl(197, 36%, 24%) 0%, hsl(194, 42%, 34%) 100%)',
    badgeBg: 'hsl(196, 42%, 28%)',
    badgeText: '#ffffff',
  },
  discover: {
    id: 'discover',
    name: 'Discover Gift Card',
    shortName: 'Discover',
    kind: 'open_loop',
    codeType: 'digits',
    lengths: [16],
    luhn: true,
    requiresExpiry: true,
    securityLabel: 'CID',
    securityLength: [3],
    requiresSecurity: true,
    placeholder: '6011 1111 1111 1117',
    securityPlaceholder: '315',
    surface: 'linear-gradient(135deg, hsl(28, 36%, 22%) 0%, hsl(32, 48%, 34%) 100%)',
    badgeBg: 'hsl(29, 52%, 34%)',
    badgeText: '#ffffff',
  },
  amazon: {
    id: 'amazon',
    name: 'Amazon Gift Card',
    shortName: 'Amazon',
    kind: 'closed_loop',
    codeType: 'alnum',
    lengths: [14, 15, 16],
    luhn: false,
    requiresExpiry: false,
    securityLabel: 'PIN (optional)',
    securityLength: [4, 8],
    requiresSecurity: false,
    placeholder: 'AQ2X-7K9M2P-4T8N',
    securityPlaceholder: 'Optional',
    surface: 'linear-gradient(135deg, hsl(214, 24%, 18%) 0%, hsl(212, 22%, 27%) 100%)',
    badgeBg: 'hsl(33, 72%, 44%)',
    badgeText: '#111827',
  },
  target: {
    id: 'target',
    name: 'Target GiftCard',
    shortName: 'Target',
    kind: 'closed_loop',
    codeType: 'digits',
    lengths: [15],
    luhn: false,
    requiresExpiry: false,
    securityLabel: 'Access Number',
    securityLength: [8],
    requiresSecurity: true,
    placeholder: '0418 7293 6501 248',
    securityPlaceholder: '84920173',
    surface: 'linear-gradient(135deg, hsl(356, 62%, 36%) 0%, hsl(356, 58%, 45%) 100%)',
    badgeBg: 'hsl(356, 65%, 42%)',
    badgeText: '#ffffff',
  },
  starbucks: {
    id: 'starbucks',
    name: 'Starbucks Card',
    shortName: 'Starbucks',
    kind: 'closed_loop',
    codeType: 'digits',
    lengths: [16],
    luhn: false,
    requiresExpiry: false,
    securityLabel: 'Security Code',
    securityLength: [8],
    requiresSecurity: true,
    placeholder: '6189 4023 7712 8854',
    securityPlaceholder: '71940281',
    surface: 'linear-gradient(135deg, hsl(156, 54%, 20%) 0%, hsl(154, 48%, 30%) 100%)',
    badgeBg: 'hsl(156, 52%, 25%)',
    badgeText: '#ffffff',
  },
  apple: {
    id: 'apple',
    name: 'Apple Gift Card',
    shortName: 'Apple',
    kind: 'closed_loop',
    codeType: 'alnum',
    lengths: [16],
    luhn: false,
    requiresExpiry: false,
    securityLabel: 'PIN (none)',
    securityLength: [4, 8],
    requiresSecurity: false,
    placeholder: 'X4M9 2KLP 7QTR 8WNV',
    securityPlaceholder: 'Not required',
    surface: 'linear-gradient(135deg, hsl(220, 12%, 22%) 0%, hsl(220, 10%, 34%) 100%)',
    badgeBg: 'hsl(220, 14%, 22%)',
    badgeText: '#ffffff',
  },
  walmart: {
    id: 'walmart',
    name: 'Walmart Gift Card',
    shortName: 'Walmart',
    kind: 'closed_loop',
    codeType: 'digits',
    lengths: [16],
    luhn: false,
    requiresExpiry: false,
    securityLabel: 'PIN (4 digits)',
    securityLength: [4],
    requiresSecurity: true,
    placeholder: '6084 2190 4831 5520',
    securityPlaceholder: '4821',
    surface: 'linear-gradient(135deg, hsl(207, 68%, 28%) 0%, hsl(204, 72%, 38%) 100%)',
    badgeBg: 'hsl(206, 70%, 34%)',
    badgeText: '#ffffff',
  },
  steam: {
    id: 'steam',
    name: 'Steam Wallet Code',
    shortName: 'Steam',
    kind: 'closed_loop',
    codeType: 'alnum',
    lengths: [15],
    luhn: false,
    requiresExpiry: false,
    securityLabel: 'PIN (none)',
    securityLength: [4, 8],
    requiresSecurity: false,
    placeholder: 'K8M2P-7Q4RT-9W3VX',
    securityPlaceholder: 'Not required',
    surface: 'linear-gradient(135deg, hsl(212, 34%, 17%) 0%, hsl(206, 40%, 27%) 100%)',
    badgeBg: 'hsl(210, 38%, 24%)',
    badgeText: '#ffffff',
  },
  other: {
    id: 'other',
    name: 'Other Gift Card',
    shortName: 'Store Card',
    kind: 'closed_loop',
    codeType: 'alnum',
    lengths: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 24],
    luhn: false,
    requiresExpiry: false,
    securityLabel: 'PIN (optional)',
    securityLength: [3, 4, 5, 6, 7, 8],
    requiresSecurity: false,
    placeholder: 'CARD-8492-1047',
    securityPlaceholder: 'Optional',
    surface: 'linear-gradient(135deg, hsl(32, 14%, 25%) 0%, hsl(30, 12%, 35%) 100%)',
    badgeBg: 'hsl(30, 14%, 30%)',
    badgeText: '#ffffff',
  },
};

export const BRAND_LIST = Object.values(BRANDS);

/**
 * Available consolidated destination card options.
 */
export const DESTINATIONS = {
  cardit_visa: {
    id: 'cardit_visa',
    name: 'Cardit Virtual Prepaid (Visa)',
    shortName: 'Cardit Virtual',
    subtitle: 'Spend anywhere online • 0% fee',
    feeBps: 0,
    kind: 'open_loop',
    finishClass: 'finish-emerald',
  },
  amazon_egift: {
    id: 'amazon_egift',
    name: 'Amazon.com eGift Card',
    shortName: 'Amazon eGift',
    subtitle: 'Instant claim code • 0% fee',
    feeBps: 0,
    kind: 'closed_loop',
    finishClass: 'finish-obsidian',
  },
  target_egift: {
    id: 'target_egift',
    name: 'Target Digital GiftCard',
    shortName: 'Target eGift',
    subtitle: 'Online & in-store barcode • 0% fee',
    feeBps: 0,
    kind: 'closed_loop',
    finishClass: 'finish-crimson',
  },
  apple_egift: {
    id: 'apple_egift',
    name: 'Apple Gift Card',
    shortName: 'Apple Gift Card',
    subtitle: 'App Store & Apple.com • 0% fee',
    feeBps: 0,
    kind: 'closed_loop',
    finishClass: 'finish-titanium',
  },
  starbucks_egift: {
    id: 'starbucks_egift',
    name: 'Starbucks Digital Card',
    shortName: 'Starbucks Card',
    subtitle: 'Reloadable barcode • 0% fee',
    feeBps: 0,
    kind: 'closed_loop',
    finishClass: 'finish-forest',
  },
};

export const DESTINATION_LIST = Object.values(DESTINATIONS);

/**
 * Normalize a card number or claim code by removing spaces and hyphens and uppercasing.
 *
 * @param {string} raw
 * @returns {string}
 */
export function normalizeCardCode(raw) {
  return String(raw ?? '')
    .trim()
    .replace(/[\s-]+/g, '')
    .toUpperCase();
}

/**
 * Compute the Luhn check digit for a partial numeric string (without check digit).
 *
 * @param {string} partialDigits
 * @returns {number}
 */
export function computeLuhnCheckDigit(partialDigits) {
  if (!/^\d+$/.test(partialDigits)) {
    throw new TypeError('Luhn input must contain digits only.');
  }
  let sum = 0;
  let shouldDouble = true;
  for (let i = partialDigits.length - 1; i >= 0; i -= 1) {
    let digit = partialDigits.charCodeAt(i) - 48;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return (10 - (sum % 10)) % 10;
}

/**
 * Validate a complete numeric string using the Luhn checksum algorithm.
 *
 * @param {string} digits
 * @returns {boolean}
 */
export function isLuhnValid(digits) {
  const clean = normalizeCardCode(digits);
  if (!/^\d{12,19}$/.test(clean)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = clean.length - 1; i >= 0; i -= 1) {
    let digit = clean.charCodeAt(i) - 48;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/**
 * Auto-detect an open-loop card network from its leading digits (BIN prefix).
 * Returns null if no open-loop prefix matches.
 *
 * @param {string} raw
 * @returns {'visa' | 'mastercard' | 'amex' | 'discover' | null}
 */
export function detectOpenLoopNetwork(raw) {
  const digits = normalizeCardCode(raw);
  if (!/^\d+$/.test(digits) || digits.length < 2) return null;

  if (digits.startsWith('4')) return 'visa';
  if (/^3[47]/.test(digits)) return 'amex';
  if (/^5[1-5]/.test(digits)) return 'mastercard';
  if (digits.length >= 4) {
    const prefix4 = Number.parseInt(digits.slice(0, 4), 10);
    if (prefix4 >= 2221 && prefix4 <= 2720) return 'mastercard';
    if (prefix4 === 6011) return 'discover';
  }
  if (digits.startsWith('65')) return 'discover';
  return null;
}

/**
 * Format a card number or claim code neatly for display/input.
 *
 * @param {string} raw
 * @param {string} brandId
 * @returns {string}
 */
export function formatCardCode(raw, brandId = 'visa') {
  const clean = normalizeCardCode(raw);
  if (!clean) return '';

  if (brandId === 'amex') {
    const p1 = clean.slice(0, 4);
    const p2 = clean.slice(4, 10);
    const p3 = clean.slice(10, 15);
    return [p1, p2, p3].filter(Boolean).join(' ');
  }

  if (brandId === 'amazon') {
    const p1 = clean.slice(0, 4);
    const p2 = clean.slice(4, 10);
    const p3 = clean.slice(10, 16);
    return [p1, p2, p3].filter(Boolean).join('-');
  }

  if (brandId === 'steam') {
    const p1 = clean.slice(0, 5);
    const p2 = clean.slice(5, 10);
    const p3 = clean.slice(10, 15);
    return [p1, p2, p3].filter(Boolean).join('-');
  }

  if (brandId === 'target') {
    const groups = clean.slice(0, 15).match(/.{1,4}/g) || [];
    return groups.join(' ');
  }

  const groups = clean.match(/.{1,4}/g) || [];
  return groups.join(' ');
}

/**
 * Mask a card number/claim code so only the last 4 characters are visible.
 *
 * @param {string} raw
 * @param {string} brandId
 * @returns {string}
 */
export function maskCardCode(raw, brandId = 'visa') {
  const clean = normalizeCardCode(raw);
  if (clean.length <= 4) return clean;
  const last4 = clean.slice(-4);
  if (brandId === 'amazon') {
    return `••••-••••••-${last4}`;
  }
  if (brandId === 'steam') {
    return `•••••-•••••-•${last4}`;
  }
  if (brandId === 'amex') {
    return `•••• •••••• •${last4}`;
  }
  return `•••• •••• •••• ${last4}`;
}

/**
 * Format partial or full expiration text into MM/YY.
 *
 * @param {string} raw
 * @returns {string}
 */
export function formatExpiryInput(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/**
 * Validate an MM/YY expiration date against a reference date.
 *
 * @param {string} raw
 * @param {Date} [referenceDate]
 * @returns {{ ok: true, formatted: string, month: number, year: number } | { ok: false, error: string }}
 */
export function validateExpiry(raw, referenceDate = new Date()) {
  const trimmed = String(raw ?? '').trim();
  const match = trimmed.match(/^(\d{2})\s*\/\s*(\d{2}|\d{4})$/);
  if (!match) {
    return { ok: false, error: 'Use MM/YY format (e.g., 08/29).' };
  }

  const month = Number.parseInt(match[1], 10);
  let year = Number.parseInt(match[2], 10);
  if (match[2].length === 2) {
    year += 2000;
  }

  if (month < 1 || month > 12) {
    return { ok: false, error: 'Expiration month must be between 01 and 12.' };
  }

  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth() + 1;

  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return { ok: false, error: 'This card is expired and cannot be consolidated.' };
  }

  if (year > currentYear + 15) {
    return { ok: false, error: 'Expiration year looks too far ahead. Double-check MM/YY.' };
  }

  const shortYear = String(year).slice(-2);
  return {
    ok: true,
    formatted: `${String(month).padStart(2, '0')}/${shortYear}`,
    month,
    year,
  };
}

/**
 * Validate a complete gift card draft before staging it for consolidation.
 *
 * @param {{
 *   brand?: string,
 *   number?: string,
 *   balance?: string|number,
 *   expiry?: string,
 *   securityCode?: string,
 *   nickname?: string,
 * }} draft
 * @param {Date} [referenceDate]
 */
export function validateCardDraft(draft, referenceDate = new Date()) {
  const errors = {};
  const brandId = draft?.brand && BRANDS[draft.brand] ? draft.brand : null;
  if (!brandId) {
    errors.brand = 'Choose a gift card brand or network.';
  }

  const brand = brandId ? BRANDS[brandId] : BRANDS.visa;
  const normalizedCode = normalizeCardCode(draft?.number ?? '');

  if (!normalizedCode) {
    errors.number = 'Enter the card number or gift card code.';
  } else if (brand.codeType === 'digits' && !/^\d+$/.test(normalizedCode)) {
    errors.number = `${brand.name} numbers must contain digits only.`;
  } else if (brand.codeType === 'alnum' && !/^[A-Z0-9]+$/.test(normalizedCode)) {
    errors.number = 'Card code may contain only letters and numbers.';
  } else if (!brand.lengths.includes(normalizedCode.length)) {
    const expected =
      brand.lengths.length === 1
        ? `${brand.lengths[0]} characters`
        : `${brand.lengths[0]}–${brand.lengths[brand.lengths.length - 1]} characters`;
    errors.number = `${brand.name} requires ${expected} (entered ${normalizedCode.length}).`;
  } else if (brand.luhn && !isLuhnValid(normalizedCode)) {
    errors.number = 'Card number failed checksum verification. Check for typos.';
  } else if (brand.kind === 'open_loop') {
    const detected = detectOpenLoopNetwork(normalizedCode);
    if (detected && detected !== brand.id) {
      errors.number = `This number starts with a ${BRANDS[detected].shortName} prefix. Switch brand to ${BRANDS[detected].shortName} or check the digits.`;
    }
  }

  const parsedBalance = parseCents(draft?.balance);
  if (!parsedBalance.ok) {
    errors.balance = parsedBalance.error;
  }

  let formattedExpiry = '';
  if (brand.requiresExpiry) {
    const expCheck = validateExpiry(draft?.expiry, referenceDate);
    if (!expCheck.ok) {
      errors.expiry = expCheck.error;
    } else {
      formattedExpiry = expCheck.formatted;
    }
  } else if (draft?.expiry && String(draft.expiry).trim().length > 0) {
    const expCheck = validateExpiry(draft.expiry, referenceDate);
    if (!expCheck.ok) {
      errors.expiry = expCheck.error;
    } else {
      formattedExpiry = expCheck.formatted;
    }
  }

  const cleanSec = String(draft?.securityCode ?? '')
    .trim()
    .replace(/\s+/g, '');
  if (brand.requiresSecurity) {
    if (!cleanSec) {
      errors.securityCode = `Enter the ${brand.securityLabel}.`;
    } else if (!/^\d+$/.test(cleanSec)) {
      errors.securityCode = `${brand.securityLabel} must contain digits only.`;
    } else if (!brand.securityLength.includes(cleanSec.length)) {
      const expectedSec = brand.securityLength.join(' or ');
      errors.securityCode = `${brand.securityLabel} must be ${expectedSec} digits.`;
    }
  } else if (cleanSec.length > 0) {
    if (!/^[A-Za-z0-9]+$/.test(cleanSec)) {
      errors.securityCode = 'PIN must be letters or digits only.';
    }
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const nickname = String(draft?.nickname ?? '').trim().slice(0, 40);

  return {
    ok: true,
    card: {
      brand: brand.id,
      normalizedCode,
      formattedCode: formatCardCode(normalizedCode, brand.id),
      maskedCode: maskCardCode(normalizedCode, brand.id),
      last4: normalizedCode.slice(-4),
      balanceCents: parsedBalance.cents,
      expiry: formattedExpiry,
      securityCode: cleanSec,
      nickname,
    },
  };
}

function randomDigits(length, rng = Math.random) {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += String(Math.floor(rng() * 10));
  }
  return out;
}

const SAFE_ALNUM = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomAlnum(length, rng = Math.random) {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += SAFE_ALNUM[Math.floor(rng() * SAFE_ALNUM.length)];
  }
  return out;
}

/**
 * Generate a 100% format-valid (and Luhn-valid for open-loop) sandbox test gift card.
 *
 * @param {string} [brandId='visa']
 * @param {number} [balanceCents=10]
 * @param {{ now?: Date, rng?: () => number, nickname?: string }} [options]
 */
export function generateValidTestCard(brandId = 'visa', balanceCents = 10, options = {}) {
  assertCents(balanceCents);
  const brand = BRANDS[brandId] || BRANDS.visa;
  const now = options.now ?? new Date();
  const rng = options.rng ?? Math.random;

  let code = '';
  if (brand.id === 'visa') {
    const partial = '4532' + randomDigits(11, rng);
    code = partial + computeLuhnCheckDigit(partial);
  } else if (brand.id === 'mastercard') {
    const partial = '5425' + randomDigits(11, rng);
    code = partial + computeLuhnCheckDigit(partial);
  } else if (brand.id === 'amex') {
    const partial = '3782' + randomDigits(10, rng);
    code = partial + computeLuhnCheckDigit(partial);
  } else if (brand.id === 'discover') {
    const partial = '6011' + randomDigits(11, rng);
    code = partial + computeLuhnCheckDigit(partial);
  } else if (brand.id === 'amazon') {
    code = 'AQ' + randomAlnum(12, rng);
  } else if (brand.id === 'target') {
    code = '04' + randomDigits(13, rng);
  } else if (brand.id === 'starbucks') {
    code = '61' + randomDigits(14, rng);
  } else if (brand.id === 'apple') {
    code = 'X' + randomAlnum(15, rng);
  } else if (brand.id === 'walmart') {
    code = '6084' + randomDigits(12, rng);
  } else if (brand.id === 'steam') {
    code = randomAlnum(15, rng);
  } else {
    code = 'GC' + randomDigits(10, rng);
  }

  let expiry = '';
  if (brand.requiresExpiry) {
    const expMonth = String(Math.floor(rng() * 12) + 1).padStart(2, '0');
    const expYear = String(now.getFullYear() + 2 + Math.floor(rng() * 4)).slice(-2);
    expiry = `${expMonth}/${expYear}`;
  }

  let securityCode = '';
  if (brand.requiresSecurity) {
    securityCode = randomDigits(brand.securityLength[0], rng);
  }

  return {
    brand: brand.id,
    number: formatCardCode(code, brand.id),
    balance: `${Math.floor(balanceCents / 100)}.${String(balanceCents % 100).padStart(2, '0')}`,
    expiry,
    securityCode,
    nickname: options.nickname || '',
  };
}

/**
 * Generate curated preset demo batches so users can immediately test penny/dime consolidation.
 *
 * @param {'ten_pennies' | 'ten_dimes' | 'mixed_drawer'} presetId
 * @param {Date} [now]
 */
export function generatePresetBatch(presetId, now = new Date()) {
  const brandRotation = [
    'visa',
    'mastercard',
    'visa',
    'amex',
    'target',
    'starbucks',
    'visa',
    'discover',
    'walmart',
    'mastercard',
  ];

  if (presetId === 'ten_pennies') {
    return brandRotation.map((brandId, index) =>
      generateValidTestCard(brandId, 1, {
        now,
        nickname: `Leftover Penny #${index + 1}`,
      })
    );
  }

  if (presetId === 'ten_dimes') {
    return brandRotation.map((brandId, index) =>
      generateValidTestCard(brandId, 10, {
        now,
        nickname: `10¢ Card #${index + 1}`,
      })
    );
  }

  if (presetId === 'mixed_drawer') {
    // 1 + 10 + 37 + 142 + 89 + 215 + 6 = 500 cents ($5.00 exact!)
    const specs = [
      { brand: 'visa', cents: 1, nickname: 'Old Rebate Visa' },
      { brand: 'mastercard', cents: 10, nickname: 'Holiday Prepaid' },
      { brand: 'starbucks', cents: 37, nickname: 'Coffee Leftover' },
      { brand: 'target', cents: 142, nickname: 'Birthday Target Card' },
      { brand: 'amazon', cents: 89, nickname: 'Promo Claim Code' },
      { brand: 'amex', cents: 215, nickname: 'Office Bonus Amex' },
      { brand: 'walmart', cents: 6, nickname: 'Wallet Stray Card' },
    ];
    return specs.map((spec) =>
      generateValidTestCard(spec.brand, spec.cents, { now, nickname: spec.nickname })
    );
  }

  throw new Error(`Unknown preset: ${presetId}`);
}

/**
 * Parse pasted multi-line card data into validated card drafts and explicit line errors.
 *
 * Accepted formats per line (comma, tab, or pipe separated):
 *   1) Brand, CardNumber, Balance [, Expiry, SecurityCode]
 *   2) CardNumber, Balance [, Expiry, SecurityCode]  (auto-detects Visa/MC/Amex/Discover)
 *
 * @param {string} rawText
 * @param {Date} [referenceDate]
 */
export function parseBulkCardLines(rawText, referenceDate = new Date()) {
  const lines = String(rawText ?? '').split(/\r?\n/);
  const validCards = [];
  const lineErrors = [];

  lines.forEach((rawLine, index) => {
    const lineNum = index + 1;
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) return;

    const parts = trimmed.split(/\s*[,|\t]\s*/).map((p) => p.trim());
    const nonEmptyCount = parts.filter((p) => p.length > 0).length;
    if (nonEmptyCount < 2) {
      lineErrors.push({
        line: lineNum,
        message: 'Expected at least Card Number and Balance (e.g., Visa, 4532..., 0.10, 08/29, 412).',
      });
      return;
    }

    let brandId = null;
    let number = '';
    let balance = '';
    let colA = '';
    let colB = '';

    const firstLower = parts[0].toLowerCase().replace(/\s+/g, '');
    const matchedBrand = BRAND_LIST.find(
      (b) =>
        b.id === firstLower ||
        b.shortName.toLowerCase().replace(/\s+/g, '') === firstLower ||
        b.name.toLowerCase().replace(/\s+/g, '') === firstLower
    );

    if (matchedBrand && nonEmptyCount >= 3) {
      brandId = matchedBrand.id;
      number = parts[1] || '';
      balance = parts[2] || '';
      colA = parts[3] || '';
      colB = parts[4] || '';
    } else {
      number = parts[0] || '';
      balance = parts[1] || '';
      colA = parts[2] || '';
      colB = parts[3] || '';
      brandId = detectOpenLoopNetwork(number) || 'other';
    }

    const brandMeta = BRANDS[brandId] || BRANDS.other;
    let expiry = colA;
    let securityCode = colB;

    // Closed-loop store cards (Target, Starbucks, Walmart, etc.) have no expiry:
    // if a single extra column is provided without '/', treat it as the PIN / access number.
    if (!brandMeta.requiresExpiry && colA && !colB && !colA.includes('/')) {
      expiry = '';
      securityCode = colA;
    }

    const result = validateCardDraft(
      { brand: brandId, number, balance, expiry, securityCode },
      referenceDate
    );

    if (!result.ok) {
      const firstErr = Object.values(result.errors)[0];
      lineErrors.push({ line: lineNum, message: firstErr });
    } else {
      validCards.push(result.card);
    }
  });

  return { validCards, lineErrors };
}

/**
 * Mint fresh credentials for a newly consolidated Cardit digital card.
 * Uses dedicated sandbox BIN prefix 4815 for Visa virtual prepaid.
 *
 * @param {string} destinationId
 * @param {Date} [now]
 * @param {() => number} [rng]
 */
export function mintConsolidatedCredentials(
  destinationId = 'cardit_visa',
  now = new Date(),
  rng = Math.random
) {
  const dest = DESTINATIONS[destinationId] || DESTINATIONS.cardit_visa;

  if (dest.id === 'cardit_visa') {
    const partial = '481592' + randomDigits(9, rng);
    const code = partial + computeLuhnCheckDigit(partial);
    const expMonth = String(now.getMonth() + 1).padStart(2, '0');
    const expYear = String(now.getFullYear() + 5).slice(-2);
    return {
      destinationId: dest.id,
      code,
      formattedCode: formatCardCode(code, 'visa'),
      maskedCode: maskCardCode(code, 'visa'),
      last4: code.slice(-4),
      expiry: `${expMonth}/${expYear}`,
      securityCode: randomDigits(3, rng),
      securityLabel: 'CVV',
      barcodeDigits: code,
    };
  }

  if (dest.id === 'amazon_egift') {
    const code = 'CRDT' + randomAlnum(10, rng);
    return {
      destinationId: dest.id,
      code,
      formattedCode: formatCardCode(code, 'amazon'),
      maskedCode: maskCardCode(code, 'amazon'),
      last4: code.slice(-4),
      expiry: 'No Expiry',
      securityCode: '',
      securityLabel: 'Claim Code',
      barcodeDigits: '991' + randomDigits(13, rng),
    };
  }

  if (dest.id === 'target_egift') {
    const code = '0499' + randomDigits(11, rng);
    return {
      destinationId: dest.id,
      code,
      formattedCode: formatCardCode(code, 'target'),
      maskedCode: maskCardCode(code, 'target'),
      last4: code.slice(-4),
      expiry: 'No Expiry',
      securityCode: randomDigits(8, rng),
      securityLabel: 'Access #',
      barcodeDigits: code,
    };
  }

  if (dest.id === 'apple_egift') {
    const code = 'X' + randomAlnum(15, rng);
    return {
      destinationId: dest.id,
      code,
      formattedCode: formatCardCode(code, 'apple'),
      maskedCode: maskCardCode(code, 'apple'),
      last4: code.slice(-4),
      expiry: 'No Expiry',
      securityCode: '',
      securityLabel: 'Redeem Code',
      barcodeDigits: '992' + randomDigits(13, rng),
    };
  }

  // starbucks_egift
  const code = '6199' + randomDigits(12, rng);
  return {
    destinationId: dest.id,
    code,
    formattedCode: formatCardCode(code, 'starbucks'),
    maskedCode: maskCardCode(code, 'starbucks'),
    last4: code.slice(-4),
    expiry: 'No Expiry',
    securityCode: randomDigits(8, rng),
    securityLabel: 'PIN',
    barcodeDigits: code,
  };
}
