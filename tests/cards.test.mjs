import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isLuhnValid,
  computeLuhnCheckDigit,
  detectOpenLoopNetwork,
  formatCardCode,
  maskCardCode,
  validateExpiry,
  validateCardDraft,
  generateValidTestCard,
  generatePresetBatch,
  parseBulkCardLines,
  mintConsolidatedCredentials,
} from '../src/cards.js';
import { sumCents, parseCents } from '../src/money.js';

const FIXED_NOW = new Date('2026-12-03T12:00:00Z');

describe('cards.js validation, generation, and parsing', () => {
  it('validates Luhn checksums accurately', () => {
    const partial = '453201511283036';
    const check = computeLuhnCheckDigit(partial);
    assert.equal(isLuhnValid(partial + check), true);
    assert.equal(isLuhnValid(partial + ((check + 1) % 10)), false);
  });

  it('detects open-loop card networks from BIN prefixes', () => {
    assert.equal(detectOpenLoopNetwork('4532 0151'), 'visa');
    assert.equal(detectOpenLoopNetwork('5425 2334'), 'mastercard');
    assert.equal(detectOpenLoopNetwork('2221 0012'), 'mastercard');
    assert.equal(detectOpenLoopNetwork('3782 8224'), 'amex');
    assert.equal(detectOpenLoopNetwork('6011 1111'), 'discover');
    assert.equal(detectOpenLoopNetwork('0418 7293'), null);
  });

  it('formats and masks card numbers cleanly', () => {
    assert.equal(formatCardCode('4532015112830366', 'visa'), '4532 0151 1283 0366');
    assert.equal(formatCardCode('378282246310005', 'amex'), '3782 822463 10005');
    assert.equal(maskCardCode('4532015112830366', 'visa'), '•••• •••• •••• 0366');
    assert.equal(maskCardCode('AQ2X7K9M2P4T8N', 'amazon'), '••••-••••••-4T8N');
  });

  it('validates expiration dates against current month and catches expired cards', () => {
    assert.equal(validateExpiry('12/26', FIXED_NOW).ok, true);
    assert.equal(validateExpiry('01/27', FIXED_NOW).ok, true);
    assert.equal(validateExpiry('11/26', FIXED_NOW).ok, false);
    assert.equal(validateExpiry('05/24', FIXED_NOW).ok, false);
    assert.equal(validateExpiry('13/29', FIXED_NOW).ok, false);
    assert.equal(validateExpiry('00/29', FIXED_NOW).ok, false);
    assert.equal(validateExpiry('12/99', FIXED_NOW).ok, false);
  });

  it('generates valid cards across all preset batches with exact target totals', () => {
    const pennies = generatePresetBatch('ten_pennies', FIXED_NOW);
    assert.equal(pennies.length, 10);
    for (const draft of pennies) {
      const res = validateCardDraft(draft, FIXED_NOW);
      assert.equal(res.ok, true, JSON.stringify(res));
      assert.equal(res.card.balanceCents, 1);
    }
    assert.equal(
      sumCents(pennies.map((d) => parseCents(d.balance).cents)),
      10
    );

    const dimes = generatePresetBatch('ten_dimes', FIXED_NOW);
    assert.equal(dimes.length, 10);
    assert.equal(
      sumCents(dimes.map((d) => parseCents(d.balance).cents)),
      100
    );

    const drawer = generatePresetBatch('mixed_drawer', FIXED_NOW);
    assert.equal(drawer.length, 7);
    assert.equal(
      sumCents(drawer.map((d) => parseCents(d.balance).cents)),
      500
    );
  });

  it('rejects mismatched open-loop prefix or bad checksum', () => {
    const mc = generateValidTestCard('mastercard', 10, { now: FIXED_NOW });
    const badBrand = validateCardDraft({ ...mc, brand: 'visa' }, FIXED_NOW);
    assert.equal(badBrand.ok, false);
    assert.ok(badBrand.errors.number.includes('Mastercard'));
  });

  it('parses bulk pasted card lines including closed-loop PINs and reports exact line errors', () => {
    const c1 = generateValidTestCard('visa', 10, { now: FIXED_NOW });
    const c2 = generateValidTestCard('amazon', 1, { now: FIXED_NOW });
    const c3 = generateValidTestCard('target', 29, { now: FIXED_NOW });
    const c4 = generateValidTestCard('starbucks', 10, { now: FIXED_NOW });
    const bulkText = [
      '# Sample cards',
      `Visa, ${c1.number}, $0.10, ${c1.expiry}, ${c1.securityCode}`,
      `Amazon, ${c2.number}, $.01`,
      `Target, ${c3.number}, $0.29, ${c3.securityCode}`,
      `Starbucks, ${c4.number}, $0.10, , ${c4.securityCode}`,
      'Visa, 4111111111111112, 0.10, 08/29, 123',
    ].join('\n');

    const parsed = parseBulkCardLines(bulkText, FIXED_NOW);
    assert.equal(parsed.validCards.length, 4);
    assert.equal(parsed.lineErrors.length, 1);
    assert.equal(parsed.lineErrors[0].line, 6);
    assert.equal(sumCents(parsed.validCards.map((c) => c.balanceCents)), 50);
  });

  it('mints Luhn-valid Cardit Visa virtual credentials', () => {
    const creds = mintConsolidatedCredentials('cardit_visa', FIXED_NOW);
    assert.equal(creds.code.length, 16);
    assert.equal(isLuhnValid(creds.code), true);
    assert.equal(creds.expiry, '12/31');
    assert.equal(creds.securityCode.length, 3);
  });
});
