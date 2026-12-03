import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCents,
  formatCents,
  centsToInputValue,
  sumCents,
  calculateConsolidationTotals,
} from '../src/money.js';

describe('money.js exact integer-cent math', () => {
  it('parses classic micro-balances accurately without floating point drift', () => {
    assert.deepEqual(parseCents('0.01'), { ok: true, cents: 1 });
    assert.deepEqual(parseCents('.01'), { ok: true, cents: 1 });
    assert.deepEqual(parseCents('$.01'), { ok: true, cents: 1 });
    assert.deepEqual(parseCents('$0.10'), { ok: true, cents: 10 });
    assert.deepEqual(parseCents('$.10'), { ok: true, cents: 10 });
    assert.deepEqual(parseCents('.1'), { ok: true, cents: 10 });
    assert.deepEqual(parseCents('0.1'), { ok: true, cents: 10 });
    assert.deepEqual(parseCents('1'), { ok: true, cents: 100 });
    assert.deepEqual(parseCents('$1,234.56'), { ok: true, cents: 123456 });
    assert.deepEqual(parseCents('  $ 25.5  '), { ok: true, cents: 2550 });
  });

  it('rejects zero, negative, sub-cent, non-numeric, and excessive balances', () => {
    assert.equal(parseCents('0').ok, false);
    assert.equal(parseCents('0.00').ok, false);
    assert.equal(parseCents('-0.10').ok, false);
    assert.equal(parseCents('0.105').ok, false);
    assert.equal(parseCents('abc').ok, false);
    assert.equal(parseCents('').ok, false);
    assert.equal(parseCents('.').ok, false);
    assert.equal(parseCents('$').ok, false);
    assert.equal(parseCents('1,23.45').ok, false);
    assert.equal(parseCents('10000.01').ok, false);
  });

  it('sums 10 x $0.01 = $0.10, 10 x $0.10 = $1.00, and 0.10 + 0.20 = $0.30 exact', () => {
    const tenPennies = Array.from({ length: 10 }, () => parseCents('0.01').cents);
    assert.equal(sumCents(tenPennies), 10);
    assert.equal(formatCents(sumCents(tenPennies)), '$0.10');

    const tenDimes = Array.from({ length: 10 }, () => parseCents('$.10').cents);
    assert.equal(sumCents(tenDimes), 100);
    assert.equal(formatCents(sumCents(tenDimes)), '$1.00');

    const ieeeTrap = sumCents([parseCents('0.10').cents, parseCents('0.20').cents]);
    assert.equal(ieeeTrap, 30);
    assert.equal(formatCents(ieeeTrap), '$0.30');

    const hundredPennies = Array.from({ length: 100 }, () => 1);
    assert.equal(sumCents(hundredPennies), 100);
    assert.equal(formatCents(sumCents(hundredPennies)), '$1.00');
  });

  it('formats cents cleanly for display and editable inputs', () => {
    assert.equal(formatCents(0), '$0.00');
    assert.equal(formatCents(1), '$0.01');
    assert.equal(formatCents(10), '$0.10');
    assert.equal(formatCents(100), '$1.00');
    assert.equal(formatCents(123456), '$1,234.56');
    assert.equal(centsToInputValue(1), '0.01');
    assert.equal(centsToInputValue(10), '0.10');
    assert.equal(centsToInputValue(1050), '10.50');
  });

  it('computes 0% fee and basis-point fees with integer rounding', () => {
    assert.deepEqual(calculateConsolidationTotals(10, 0), {
      grossCents: 10,
      feeCents: 0,
      netCents: 10,
    });
    assert.deepEqual(calculateConsolidationTotals(100, 0), {
      grossCents: 100,
      feeCents: 0,
      netCents: 100,
    });
    assert.deepEqual(calculateConsolidationTotals(1000, 250), {
      grossCents: 1000,
      feeCents: 25,
      netCents: 975,
    });
  });
});
