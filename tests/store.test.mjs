import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState,
  addCardToState,
  addCardsBatchToState,
  updateStagedCardBalance,
  toggleStagedCardSelection,
  getSelectionSummary,
  consolidateSelectedCards,
  saveState,
  loadState,
} from '../src/store.js';
import { generatePresetBatch, generateValidTestCard } from '../src/cards.js';
import { formatCents } from '../src/money.js';

const FIXED_NOW = new Date('2026-12-03T12:00:00Z');

describe('store.js consolidation ledger & integrity', () => {
  it('consolidates 10 x $0.01 cards into a single $0.10 card with exact provenance', () => {
    let state = createInitialState();
    const batch = generatePresetBatch('ten_pennies', FIXED_NOW);
    const added = addCardsBatchToState(state, batch, FIXED_NOW);
    assert.equal(added.added.length, 10);
    assert.equal(added.rejected.length, 0);
    state = added.state;

    const summary = getSelectionSummary(state);
    assert.equal(summary.selectedCount, 10);
    assert.equal(summary.grossCents, 10);
    assert.equal(summary.feeCents, 0);
    assert.equal(summary.netCents, 10);

    const sweep = consolidateSelectedCards(state, { now: FIXED_NOW });
    assert.equal(sweep.ok, true);
    assert.equal(sweep.consolidatedCard.balanceCents, 10);
    assert.equal(formatCents(sweep.consolidatedCard.balanceCents), '$0.10');
    assert.equal(sweep.consolidatedCard.sourceCount, 10);
    assert.equal(sweep.state.stagedCards.length, 0);
    assert.equal(sweep.state.consolidatedCards.length, 1);

    // Re-adding any already consolidated card must be blocked!
    const retry = addCardToState(sweep.state, batch[0], FIXED_NOW);
    assert.equal(retry.ok, false);
    assert.ok(retry.errors.number.includes('already consolidated'));
  });

  it('consolidates 10 x $0.10 cards into $1.00 and supports topping up with more pennies', () => {
    let state = createInitialState();
    const dimes = generatePresetBatch('ten_dimes', FIXED_NOW);
    state = addCardsBatchToState(state, dimes, FIXED_NOW).state;

    const firstSweep = consolidateSelectedCards(state, { now: FIXED_NOW });
    assert.equal(firstSweep.ok, true);
    assert.equal(firstSweep.consolidatedCard.balanceCents, 100);
    assert.equal(formatCents(firstSweep.consolidatedCard.balanceCents), '$1.00');
    state = firstSweep.state;

    // Now add 3 more $0.01 cards and top up that exact consolidated card
    const extras = [
      generateValidTestCard('visa', 1, { now: FIXED_NOW }),
      generateValidTestCard('amazon', 1, { now: FIXED_NOW }),
      generateValidTestCard('target', 1, { now: FIXED_NOW }),
    ];
    state = addCardsBatchToState(state, extras, FIXED_NOW).state;
    state = { ...state, topUpTargetId: firstSweep.consolidatedCard.id };

    const topUp = consolidateSelectedCards(state, { now: FIXED_NOW });
    assert.equal(topUp.ok, true);
    assert.equal(topUp.isTopUp, true);
    assert.equal(topUp.consolidatedCard.balanceCents, 103);
    assert.equal(formatCents(topUp.consolidatedCard.balanceCents), '$1.03');
    assert.equal(topUp.consolidatedCard.sourceCount, 13);
    assert.equal(topUp.consolidatedCard.batches.length, 2);
  });

  it('blocks duplicate cards in the tray and preserves unselected cards during partial sweep', () => {
    let state = createInitialState();
    const c1 = generateValidTestCard('visa', 25, { now: FIXED_NOW });
    const c2 = generateValidTestCard('mastercard', 75, { now: FIXED_NOW });

    const r1 = addCardToState(state, c1, FIXED_NOW);
    assert.equal(r1.ok, true);
    state = r1.state;

    const dup = addCardToState(state, c1, FIXED_NOW);
    assert.equal(dup.ok, false);
    assert.ok(dup.errors.number.includes('already in your consolidation tray'));

    const r2 = addCardToState(state, c2, FIXED_NOW);
    state = r2.state;

    // Update c1 balance inline from $0.25 -> $0.35
    const upd = updateStagedCardBalance(state, r1.card.id, '$0.35');
    assert.equal(upd.ok, true);
    state = upd.state;

    // Deselect c2 so only c1 is swept
    state = toggleStagedCardSelection(state, r2.card.id);
    const sweep = consolidateSelectedCards(state, { now: FIXED_NOW });
    assert.equal(sweep.ok, true);
    assert.equal(sweep.consolidatedCard.balanceCents, 35);
    assert.equal(sweep.state.stagedCards.length, 1);
    assert.equal(sweep.state.stagedCards[0].id, r2.card.id);
  });

  it('persists and reloads state cleanly and falls back safely on corrupted storage', () => {
    const backing = new Map();
    const mockStorage = {
      getItem: (k) => (backing.has(k) ? backing.get(k) : null),
      setItem: (k, v) => backing.set(k, v),
    };

    let state = createInitialState();
    const c1 = generateValidTestCard('visa', 10, { now: FIXED_NOW });
    state = addCardToState(state, c1, FIXED_NOW).state;
    saveState(mockStorage, state);

    const restored = loadState(mockStorage);
    assert.equal(restored.stagedCards.length, 1);
    assert.equal(restored.stagedCards[0].balanceCents, 10);

    // Corrupted JSON fallback
    mockStorage.setItem('cardit_state_v1', '{not-valid-json');
    const safe = loadState(mockStorage);
    assert.equal(safe.stagedCards.length, 0);
  });
});
