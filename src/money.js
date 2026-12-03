/**
 * Exact integer-cent currency arithmetic.
 *
 * All monetary values across Cardit are represented strictly as non-negative
 * integers in US cents (e.g., $0.01 = 1, $0.10 = 10, $1.00 = 100) to eliminate
 * IEEE 754 binary floating-point rounding bugs (such as 0.1 + 0.2 = 0.30000000000000004).
 */

export const MIN_CARD_CENTS = 1; // $0.01
export const MAX_CARD_CENTS = 1_000_000; // $10,000.00 safety ceiling per card

/**
 * Parse a user-supplied dollar amount string (e.g. "$0.10", ".01", "$.1", "12.50", "1,000")
 * directly into integer cents without floating-point multiplication.
 *
 * @param {string|number} rawInput
 * @param {{ minCents?: number, maxCents?: number }} [options]
 * @returns {{ ok: true, cents: number } | { ok: false, error: string }}
 */
export function parseCents(rawInput, options = {}) {
  const minCents = options.minCents ?? MIN_CARD_CENTS;
  const maxCents = options.maxCents ?? MAX_CARD_CENTS;

  if (rawInput === null || rawInput === undefined) {
    return { ok: false, error: 'Enter a balance amount (e.g., 0.10).' };
  }

  let str = typeof rawInput === 'number' ? String(rawInput) : String(rawInput);
  str = str.trim();

  if (str.length === 0) {
    return { ok: false, error: 'Enter a balance amount (e.g., 0.10).' };
  }

  // Reject explicit negative values clearly
  if (str.startsWith('-')) {
    return { ok: false, error: 'Balance must be greater than $0.00.' };
  }

  // Strip leading optional $ and spaces after $
  str = str.replace(/^\$\s*/, '');

  // Strip grouping commas only if properly grouped or clean digits; validate strictly after
  if (str.includes(',')) {
    const validCommas = /^\d{1,3}(,\d{3})+(\.\d*)?$/.test(str);
    if (!validCommas) {
      return { ok: false, error: 'Invalid dollar format. Use numbers like 0.10 or 25.00.' };
    }
    str = str.replace(/,/g, '');
  }

  // Must match digits with optional decimal point and 0-2 decimal places,
  // or leading decimal point like ".10" or ".1"
  const match = str.match(/^(\d*)(?:\.(\d*))?$/);
  if (!match) {
    return { ok: false, error: 'Invalid dollar format. Use numbers like 0.01 or 12.50.' };
  }

  const wholePart = match[1] || '';
  const fracPart = match[2];

  if (wholePart === '' && (fracPart === undefined || fracPart === '')) {
    return { ok: false, error: 'Enter a valid dollar amount (e.g., 0.10).' };
  }

  if (fracPart !== undefined && fracPart.length > 2) {
    return {
      ok: false,
      error: 'Enter at most 2 decimal places (cents), e.g. 0.01 or 0.10.',
    };
  }

  const dollars = wholePart === '' ? 0 : Number.parseInt(wholePart, 10);
  let centsPart = 0;
  if (fracPart !== undefined && fracPart.length > 0) {
    centsPart =
      fracPart.length === 1
        ? Number.parseInt(fracPart, 10) * 10
        : Number.parseInt(fracPart, 10);
  }

  if (!Number.isSafeInteger(dollars) || !Number.isSafeInteger(centsPart)) {
    return { ok: false, error: 'Amount is too large.' };
  }

  const totalCents = dollars * 100 + centsPart;

  if (!Number.isSafeInteger(totalCents)) {
    return { ok: false, error: 'Amount is too large.' };
  }

  if (totalCents < minCents) {
    return {
      ok: false,
      error: `Minimum balance is ${formatCents(minCents)}.`,
    };
  }

  if (totalCents > maxCents) {
    return {
      ok: false,
      error: `Maximum single-card balance is ${formatCents(maxCents)}.`,
    };
  }

  return { ok: true, cents: totalCents };
}

/**
 * Assert a value is a safe non-negative integer representing cents.
 *
 * @param {number} cents
 * @returns {number}
 */
export function assertCents(cents) {
  if (typeof cents !== 'number' || !Number.isSafeInteger(cents) || cents < 0) {
    throw new TypeError(`Expected non-negative integer cents, received: ${String(cents)}`);
  }
  return cents;
}

/**
 * Format integer cents to exact USD currency string (e.g. 1 -> "$0.01", 100 -> "$1.00", 123456 -> "$1,234.56").
 *
 * @param {number} cents
 * @param {{ includeSymbol?: boolean }} [options]
 * @returns {string}
 */
export function formatCents(cents, options = {}) {
  assertCents(cents);
  const includeSymbol = options.includeSymbol ?? true;
  const dollars = Math.floor(cents / 100);
  const rem = cents % 100;
  const dollarsFormatted = dollars.toLocaleString('en-US');
  const centsFormatted = String(rem).padStart(2, '0');
  return `${includeSymbol ? '$' : ''}${dollarsFormatted}.${centsFormatted}`;
}

/**
 * Format integer cents to a plain editable input string without commas or symbol (e.g. 10 -> "0.10").
 *
 * @param {number} cents
 * @returns {string}
 */
export function centsToInputValue(cents) {
  assertCents(cents);
  const dollars = Math.floor(cents / 100);
  const rem = cents % 100;
  return `${dollars}.${String(rem).padStart(2, '0')}`;
}

/**
 * Sum an array of integer cent amounts with exact integer arithmetic.
 *
 * @param {number[]} amounts
 * @returns {number}
 */
export function sumCents(amounts) {
  let total = 0;
  for (const amount of amounts) {
    assertCents(amount);
    total += amount;
    if (!Number.isSafeInteger(total)) {
      throw new RangeError('Total balance exceeds safe integer limit.');
    }
  }
  return total;
}

/**
 * Calculate consolidation fee in integer cents.
 * Cardit Digital & Partner eGift consolidation is 0% fee (100% penny-for-penny value preserved).
 *
 * @param {number} grossCents
 * @param {number} [feeBps=0] Basis points (100 bps = 1%)
 * @returns {{ grossCents: number, feeCents: number, netCents: number }}
 */
export function calculateConsolidationTotals(grossCents, feeBps = 0) {
  assertCents(grossCents);
  if (!Number.isSafeInteger(feeBps) || feeBps < 0 || feeBps > 10_000) {
    throw new RangeError('Invalid fee basis points.');
  }
  const feeCents = feeBps === 0 ? 0 : Math.floor((grossCents * feeBps + 5_000) / 10_000);
  const netCents = grossCents - feeCents;
  return { grossCents, feeCents, netCents };
}
