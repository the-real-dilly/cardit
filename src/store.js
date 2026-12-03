import { assertCents, calculateConsolidationTotals, parseCents, sumCents } from './money.js';
import {
  DESTINATIONS,
  mintConsolidatedCredentials,
  normalizeCardCode,
  validateCardDraft,
} from './cards.js';

export const STORAGE_KEY = 'cardit_state_v1';
export const STATE_VERSION = 1;

function createId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Create a fresh, empty Cardit application state.
 */
export function createInitialState() {
  return {
    version: STATE_VERSION,
    stagedCards: [],
    consolidatedCards: [],
    redeemedCodes: [],
    selectedDestination: 'cardit_visa',
    topUpTargetId: null, // null => mint new card; string => top up existing consolidated card id
  };
}

/**
 * Safely serialize and load state from a Web Storage-like backend (localStorage or memory mock).
 */
export function loadState(storage) {
  if (!storage) return createInitialState();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== STATE_VERSION) {
      return createInitialState();
    }
    if (!Array.isArray(parsed.stagedCards) || !Array.isArray(parsed.consolidatedCards)) {
      return createInitialState();
    }
    return {
      version: STATE_VERSION,
      stagedCards: parsed.stagedCards,
      consolidatedCards: parsed.consolidatedCards,
      redeemedCodes: Array.isArray(parsed.redeemedCodes) ? parsed.redeemedCodes : [],
      selectedDestination: DESTINATIONS[parsed.selectedDestination]
        ? parsed.selectedDestination
        : 'cardit_visa',
      topUpTargetId:
        typeof parsed.topUpTargetId === 'string' &&
        parsed.consolidatedCards.some((c) => c.id === parsed.topUpTargetId)
          ? parsed.topUpTargetId
          : null,
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(storage, state) {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota / private browsing storage errors safely without breaking UI
  }
}

/**
 * Check if a normalized card code is already staged or already consolidated/redeemed.
 */
export function findDuplicateStatus(state, normalizedCode) {
  const clean = normalizeCardCode(normalizedCode);
  if (state.stagedCards.some((c) => c.normalizedCode === clean)) {
    return 'staged';
  }
  if (state.redeemedCodes.includes(clean)) {
    return 'redeemed';
  }
  if (state.consolidatedCards.some((c) => c.code === clean)) {
    return 'issued';
  }
  return null;
}

/**
 * Add a validated card draft into the staged queue with strict duplicate protection.
 */
export function addCardToState(state, draft, referenceDate = new Date()) {
  const validated = validateCardDraft(draft, referenceDate);
  if (!validated.ok) {
    return { ok: false, errors: validated.errors, state };
  }

  const dup = findDuplicateStatus(state, validated.card.normalizedCode);
  if (dup === 'staged') {
    return {
      ok: false,
      errors: { number: 'This card is already in your consolidation tray.' },
      state,
    };
  }
  if (dup === 'redeemed') {
    return {
      ok: false,
      errors: { number: 'This card was already consolidated and swept to $0.00.' },
      state,
    };
  }
  if (dup === 'issued') {
    return {
      ok: false,
      errors: { number: 'This is one of your consolidated Cardit cards.' },
      state,
    };
  }

  const stagedCard = {
    id: createId('src'),
    ...validated.card,
    selected: true,
    addedAt: referenceDate.toISOString(),
  };

  return {
    ok: true,
    card: stagedCard,
    state: {
      ...state,
      stagedCards: [stagedCard, ...state.stagedCards],
    },
  };
}

/**
 * Add multiple validated or raw drafts atomically (skipping duplicates and reporting exact counts).
 */
export function addCardsBatchToState(state, drafts, referenceDate = new Date()) {
  let nextState = state;
  const added = [];
  const skippedDuplicates = [];
  const rejected = [];

  // Process in reverse order so the first draft appears at the top of the tray
  for (let i = drafts.length - 1; i >= 0; i -= 1) {
    const draft = drafts[i];
    const res = addCardToState(nextState, draft, referenceDate);
    if (res.ok) {
      nextState = res.state;
      added.push(res.card);
    } else if (res.errors?.number?.includes('already')) {
      skippedDuplicates.push({ draft, error: res.errors.number });
    } else {
      rejected.push({ draft, errors: res.errors });
    }
  }

  return {
    state: nextState,
    added,
    skippedDuplicates,
    rejected,
  };
}

/**
 * Update the balance of a staged card using strict cent parsing.
 */
export function updateStagedCardBalance(state, cardId, rawBalance) {
  const parsed = parseCents(rawBalance);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error, state };
  }

  let found = false;
  const stagedCards = state.stagedCards.map((card) => {
    if (card.id === cardId) {
      found = true;
      return { ...card, balanceCents: parsed.cents };
    }
    return card;
  });

  if (!found) {
    return { ok: false, error: 'Card not found in tray.', state };
  }

  return {
    ok: true,
    cents: parsed.cents,
    state: { ...state, stagedCards },
  };
}

export function toggleStagedCardSelection(state, cardId) {
  return {
    ...state,
    stagedCards: state.stagedCards.map((card) =>
      card.id === cardId ? { ...card, selected: !card.selected } : card
    ),
  };
}

export function setAllStagedSelection(state, selected) {
  return {
    ...state,
    stagedCards: state.stagedCards.map((card) => ({ ...card, selected: Boolean(selected) })),
  };
}

export function removeStagedCard(state, cardId) {
  return {
    ...state,
    stagedCards: state.stagedCards.filter((card) => card.id !== cardId),
  };
}

export function clearStagedCards(state) {
  return {
    ...state,
    stagedCards: [],
  };
}

/**
 * Compute exact integer-cent consolidation summary for currently selected staged cards.
 */
export function getSelectionSummary(state) {
  const selectedCards = state.stagedCards.filter((c) => c.selected);
  const grossCents = sumCents(selectedCards.map((c) => c.balanceCents));

  let destinationId = state.selectedDestination;
  const topUpCard = state.topUpTargetId
    ? state.consolidatedCards.find((c) => c.id === state.topUpTargetId) || null
    : null;
  if (topUpCard) {
    destinationId = topUpCard.destinationId;
  }

  const dest = DESTINATIONS[destinationId] || DESTINATIONS.cardit_visa;
  const { feeCents, netCents } = calculateConsolidationTotals(grossCents, dest.feeBps);

  return {
    selectedCards,
    selectedCount: selectedCards.length,
    totalStagedCount: state.stagedCards.length,
    grossCents,
    feeCents,
    netCents,
    destination: dest,
    topUpCard,
    projectedCardBalanceCents: topUpCard ? topUpCard.balanceCents + netCents : netCents,
  };
}

/**
 * Execute an atomic consolidation sweep:
 * - Verifies at least 1 selected card with valid positive integer-cent balance
 * - Prevents double-redemption by recording every swept card's normalized code
 * - Either mints a fresh consolidated digital card OR tops up an existing consolidated card
 * - Preserves full penny-for-penny provenance ledger for zero-mistake auditing
 *
 * @param {object} state
 * @param {{ now?: Date, rng?: () => number, label?: string }} [options]
 */
export function consolidateSelectedCards(state, options = {}) {
  const now = options.now ?? new Date();
  const rng = options.rng ?? Math.random;

  const summary = getSelectionSummary(state);
  if (summary.selectedCount === 0) {
    return {
      ok: false,
      error: 'Select at least one gift card in your tray to consolidate.',
      state,
    };
  }

  if (summary.netCents <= 0) {
    return {
      ok: false,
      error: 'Net consolidated value must be at least $0.01.',
      state,
    };
  }

  const sweptIds = new Set(summary.selectedCards.map((c) => c.id));
  const sweptSources = summary.selectedCards.map((c) => ({
    id: c.id,
    brand: c.brand,
    maskedCode: c.maskedCode,
    last4: c.last4,
    balanceCents: assertCents(c.balanceCents),
    nickname: c.nickname || '',
    sweptAt: now.toISOString(),
  }));

  // Double-check mathematical invariant: sum of individual swept cards === grossCents
  const verifiedSum = sumCents(sweptSources.map((s) => s.balanceCents));
  if (verifiedSum !== summary.grossCents) {
    throw new Error('Consolidation invariant violation: source sum mismatch.');
  }

  const remainingStaged = state.stagedCards.filter((c) => !sweptIds.has(c.id));
  const newRedeemedCodes = [
    ...state.redeemedCodes,
    ...summary.selectedCards.map((c) => c.normalizedCode),
  ];

  const batchRecord = {
    id: createId('tx'),
    timestamp: now.toISOString(),
    cardCount: sweptSources.length,
    grossCents: summary.grossCents,
    feeCents: summary.feeCents,
    netCents: summary.netCents,
    sources: sweptSources,
  };

  let consolidatedCards;
  let activeCard;

  if (summary.topUpCard) {
    consolidatedCards = state.consolidatedCards.map((existing) => {
      if (existing.id !== summary.topUpCard.id) return existing;
      const updatedBalance = existing.balanceCents + summary.netCents;
      const updatedSources = [...sweptSources, ...existing.sources];
      // Verify ledger invariant across all historical sweeps on this card
      const ledgerTotal = sumCents(updatedSources.map((s) => s.balanceCents));
      const totalFees = existing.totalFeeCents + summary.feeCents;
      if (ledgerTotal - totalFees !== updatedBalance) {
        throw new Error('Ledger invariant violation after top-up.');
      }
      activeCard = {
        ...existing,
        balanceCents: updatedBalance,
        totalFeeCents: totalFees,
        sourceCount: updatedSources.length,
        updatedAt: now.toISOString(),
        sources: updatedSources,
        batches: [batchRecord, ...existing.batches],
      };
      return activeCard;
    });
  } else {
    const credentials = mintConsolidatedCredentials(summary.destination.id, now, rng);
    activeCard = {
      id: createId('cardit'),
      label:
        (options.label && options.label.trim()) ||
        `${summary.destination.shortName} #${state.consolidatedCards.length + 1}`,
      destinationId: summary.destination.id,
      destinationName: summary.destination.name,
      balanceCents: summary.netCents,
      totalFeeCents: summary.feeCents,
      sourceCount: sweptSources.length,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      ...credentials,
      sources: sweptSources,
      batches: [batchRecord],
    };
    consolidatedCards = [activeCard, ...state.consolidatedCards];
  }

  return {
    ok: true,
    consolidatedCard: activeCard,
    batch: batchRecord,
    isTopUp: Boolean(summary.topUpCard),
    state: {
      ...state,
      stagedCards: remainingStaged,
      consolidatedCards,
      redeemedCodes: newRedeemedCodes,
      topUpTargetId: null,
    },
  };
}
