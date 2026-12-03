import {
  parseCents,
  formatCents,
  centsToInputValue,
  sumCents,
} from './money.js';
import {
  BRANDS,
  BRAND_LIST,
  DESTINATIONS,
  DESTINATION_LIST,
  detectOpenLoopNetwork,
  formatCardCode,
  formatExpiryInput,
  generatePresetBatch,
  generateValidTestCard,
  isLuhnValid,
  normalizeCardCode,
  parseBulkCardLines,
} from './cards.js';
import {
  addCardsBatchToState,
  addCardToState,
  clearStagedCards,
  consolidateSelectedCards,
  createInitialState,
  getSelectionSummary,
  loadState,
  removeStagedCard,
  saveState,
  setAllStagedSelection,
  toggleStagedCardSelection,
  updateStagedCardBalance,
} from './store.js';
import { renderBarcodeSvg } from './barcode.js';
import { ICONS, renderCardMark } from './icons.js';

const POPULAR_BRANDS = ['visa', 'mastercard', 'amex', 'amazon', 'target', 'starbucks'];

let state = loadState(window.localStorage);
let activeView = 'consolidate'; // 'consolidate' | 'wallet'
let entryMode = 'single'; // 'single' | 'bulk'
let editingCardId = null;
const revealedTrayIds = new Set();
const revealedWalletIds = new Set();
const barcodeOpenIds = new Set();

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function setState(nextState) {
  state = nextState;
  saveState(window.localStorage, state);
  renderAll();
}

/* ==========================================================================
   DOM References
   ========================================================================== */

const els = {
  brandHomeLink: document.getElementById('brand-home-link'),
  tabConsolidate: document.getElementById('tab-consolidate'),
  tabWallet: document.getElementById('tab-wallet'),
  navHowLink: document.getElementById('nav-how-link'),
  navSecurityLink: document.getElementById('nav-security-link'),
  navStagedCount: document.getElementById('nav-staged-count'),
  navWalletCount: document.getElementById('nav-wallet-count'),
  viewConsolidate: document.getElementById('view-consolidate'),
  viewWallet: document.getElementById('view-wallet'),

  // Sample dropdown & bulk presets
  sampleMenuBtn: document.getElementById('sample-menu-btn'),
  sampleMenu: document.getElementById('sample-menu'),
  presetTenPennies: document.getElementById('preset-ten-pennies'),
  presetTenDimes: document.getElementById('preset-ten-dimes'),
  presetMixedDrawer: document.getElementById('preset-mixed-drawer'),
  bulkPresetPennies: document.getElementById('bulk-preset-pennies'),
  bulkPresetDimes: document.getElementById('bulk-preset-dimes'),
  bulkPresetDrawer: document.getElementById('bulk-preset-drawer'),

  // Entry mode
  modeSingleBtn: document.getElementById('mode-single-btn'),
  modeBulkBtn: document.getElementById('mode-bulk-btn'),
  singleEntryPane: document.getElementById('single-entry-pane'),
  bulkEntryPane: document.getElementById('bulk-entry-pane'),

  // Live preview
  liveCardVisual: document.getElementById('live-card-visual'),
  previewBrandName: document.getElementById('preview-brand-name'),
  previewContactless: document.getElementById('preview-contactless'),
  previewBrandKind: document.getElementById('preview-brand-kind'),
  previewBalance: document.getElementById('preview-balance'),
  previewChip: document.getElementById('preview-chip'),
  previewNumber: document.getElementById('preview-number'),
  previewExpiryBlock: document.getElementById('preview-expiry-block'),
  previewExpiry: document.getElementById('preview-expiry'),
  previewSecBlock: document.getElementById('preview-sec-block'),
  previewSecLabel: document.getElementById('preview-sec-label'),
  previewSec: document.getElementById('preview-sec'),
  previewNetworkMark: document.getElementById('preview-network-mark'),

  // Single form
  singleForm: document.getElementById('single-card-form'),
  brandQuickPills: document.getElementById('brand-quick-pills'),
  cardBrand: document.getElementById('card-brand'),
  cardNumber: document.getElementById('card-number'),
  numberStatusBadge: document.getElementById('number-status-badge'),
  cardBalance: document.getElementById('card-balance'),
  cardExpiry: document.getElementById('card-expiry'),
  labelExpiry: document.getElementById('label-expiry'),
  cardSecurity: document.getElementById('card-security'),
  labelSecurity: document.getElementById('label-security'),
  cardNickname: document.getElementById('card-nickname'),
  fillTestCardBtn: document.getElementById('fill-test-card-btn'),
  fgBrand: document.getElementById('fg-brand'),
  fgNumber: document.getElementById('fg-number'),
  fgBalance: document.getElementById('fg-balance'),
  fgExpiry: document.getElementById('fg-expiry'),
  fgSecurity: document.getElementById('fg-security'),
  errBrand: document.getElementById('err-brand'),
  errNumber: document.getElementById('err-number'),
  errBalance: document.getElementById('err-balance'),
  errExpiry: document.getElementById('err-expiry'),
  errSecurity: document.getElementById('err-security'),

  // Bulk / Batch form
  batchForm: document.getElementById('batch-generator-form'),
  batchCount: document.getElementById('batch-count'),
  batchAmount: document.getElementById('batch-amount'),
  batchBrand: document.getElementById('batch-brand'),
  fgBatchCount: document.getElementById('fg-batch-count'),
  fgBatchAmount: document.getElementById('fg-batch-amount'),
  errBatchCount: document.getElementById('err-batch-count'),
  errBatchAmount: document.getElementById('err-batch-amount'),
  batchPreviewFormula: document.getElementById('batch-preview-formula'),
  batchPreviewTotal: document.getElementById('batch-preview-total'),
  addBatchBtn: document.getElementById('add-batch-btn'),
  bulkPasteInput: document.getElementById('bulk-paste-input'),
  bulkPasteErrors: document.getElementById('bulk-paste-errors'),
  loadBulkExampleBtn: document.getElementById('load-bulk-example-btn'),
  parseBulkBtn: document.getElementById('parse-bulk-btn'),

  // Tray
  clearTrayBtn: document.getElementById('clear-tray-btn'),
  trayToolbar: document.getElementById('tray-toolbar'),
  traySelectAll: document.getElementById('tray-select-all'),
  traySelectedLabel: document.getElementById('tray-selected-label'),
  trayToolbarSubtotal: document.getElementById('tray-toolbar-subtotal'),
  trayList: document.getElementById('tray-list'),
  destModeToggle: document.getElementById('dest-mode-toggle'),
  destModeNewBtn: document.getElementById('dest-mode-new-btn'),
  destModeTopupBtn: document.getElementById('dest-mode-topup-btn'),
  destNewOptions: document.getElementById('dest-new-options'),
  destTopupPanel: document.getElementById('dest-topup-panel'),
  topupCardSelect: document.getElementById('topup-card-select'),
  topupProjectedNote: document.getElementById('topup-projected-note'),
  summaryCount: document.getElementById('summary-count'),
  summaryGross: document.getElementById('summary-gross'),
  summaryFee: document.getElementById('summary-fee'),
  summaryNetLabel: document.getElementById('summary-net-label'),
  summaryNet: document.getElementById('summary-net'),
  reviewConsolidateBtn: document.getElementById('review-consolidate-btn'),

  // Wallet
  walletAddMoreBtn: document.getElementById('wallet-add-more-btn'),
  walletBanner: document.getElementById('wallet-confirmation-banner'),
  walletBannerText: document.getElementById('wallet-banner-text'),
  dismissBannerBtn: document.getElementById('dismiss-banner-btn'),
  statTotalBalance: document.getElementById('stat-total-balance'),
  statTotalSources: document.getElementById('stat-total-sources'),
  statTotalCards: document.getElementById('stat-total-cards'),
  walletCardsContainer: document.getElementById('wallet-cards-container'),

  // Confirm modal
  confirmModal: document.getElementById('confirm-modal'),
  confirmModalTitle: document.getElementById('confirm-modal-title'),
  confirmNoticeText: document.getElementById('confirm-notice-text'),
  confirmLabelGroup: document.getElementById('confirm-label-group'),
  confirmCardLabel: document.getElementById('confirm-card-label'),
  confirmCardList: document.getElementById('confirm-card-list'),
  confirmDestinationName: document.getElementById('confirm-destination-name'),
  confirmCardCount: document.getElementById('confirm-card-count'),
  confirmFee: document.getElementById('confirm-fee'),
  confirmTotalLabel: document.getElementById('confirm-total-label'),
  confirmTotalAmount: document.getElementById('confirm-total-amount'),
  closeConfirmModalBtn: document.getElementById('close-confirm-modal-btn'),
  cancelConfirmBtn: document.getElementById('cancel-confirm-btn'),
  executeConsolidateBtn: document.getElementById('execute-consolidate-btn'),

  // Sandbox modal
  openSandboxInfoBtn: document.getElementById('open-sandbox-info-btn'),
  footerSandboxBtn: document.getElementById('footer-sandbox-btn'),
  sandboxModal: document.getElementById('sandbox-modal'),
  closeSandboxModalBtn: document.getElementById('close-sandbox-modal-btn'),
  okSandboxBtn: document.getElementById('ok-sandbox-btn'),
  resetSandboxBtn: document.getElementById('reset-sandbox-btn'),

  toastRegion: document.getElementById('toast-region'),
};

/* ==========================================================================
   Toast & Clipboard Helpers
   ========================================================================== */

function showToast(message, tone = 'default') {
  const el = document.createElement('div');
  el.className = `toast${tone !== 'default' ? ` toast-${tone}` : ''}`;
  el.innerHTML = `${tone === 'success' ? ICONS.check : ''}<span>${escapeHtml(message)}</span>`;
  els.toastRegion.appendChild(el);
  window.setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-4px)';
    el.style.transition = 'opacity 180ms ease, transform 180ms ease';
    window.setTimeout(() => el.remove(), 200);
  }, 3000);
}

async function copyToClipboard(text, label) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(`Copied ${label}`, 'success');
  } catch {
    showToast(`Could not copy ${label}`, 'error');
  }
}

/* ==========================================================================
   Sample Popover Menu
   ========================================================================== */

function setSampleMenuOpen(isOpen) {
  els.sampleMenu.classList.toggle('hidden', !isOpen);
  els.sampleMenuBtn.setAttribute('aria-expanded', String(isOpen));
}

/* ==========================================================================
   Initialization: Populate Static Brand & Destination Controls
   ========================================================================== */

function initStaticSelectors() {
  els.previewChip.innerHTML = ICONS.emvChip;
  els.previewContactless.innerHTML = ICONS.contactless;

  els.cardBrand.innerHTML = BRAND_LIST.map(
    (b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`
  ).join('');

  els.batchBrand.innerHTML =
    `<option value="mixed">Mixed Gift Card Brands</option>` +
    BRAND_LIST.map(
      (b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`
    ).join('');

  els.brandQuickPills.innerHTML = POPULAR_BRANDS.map((id) => {
    const b = BRANDS[id];
    return `<button type="button" class="brand-pill" data-brand-pill="${escapeHtml(b.id)}" aria-pressed="${
      b.id === 'visa' ? 'true' : 'false'
    }">${escapeHtml(b.shortName)}</button>`;
  }).join('');

  els.destNewOptions.innerHTML = DESTINATION_LIST.map(
    (d) => `
      <button
        type="button"
        class="dest-option"
        data-dest-id="${escapeHtml(d.id)}"
        aria-pressed="${d.id === state.selectedDestination ? 'true' : 'false'}"
      >
        <span class="dest-option-name">${escapeHtml(d.shortName)}</span>
        <span class="dest-option-sub">${escapeHtml(d.subtitle)}</span>
      </button>
    `
  ).join('');
}

/* ==========================================================================
   Single Card Form & Photorealistic Card Preview
   ========================================================================== */

function clearFieldErrors() {
  const pairs = [
    [els.fgBrand, els.errBrand],
    [els.fgNumber, els.errNumber],
    [els.fgBalance, els.errBalance],
    [els.fgExpiry, els.errExpiry],
    [els.fgSecurity, els.errSecurity],
  ];
  for (const [fg, err] of pairs) {
    fg.classList.remove('has-error');
    err.textContent = '';
  }
}

function showFieldErrors(errors) {
  clearFieldErrors();
  const map = {
    brand: [els.fgBrand, els.errBrand],
    number: [els.fgNumber, els.errNumber],
    balance: [els.fgBalance, els.errBalance],
    expiry: [els.fgExpiry, els.errExpiry],
    securityCode: [els.fgSecurity, els.errSecurity],
  };

  let firstInvalidEl = null;
  for (const [key, msg] of Object.entries(errors)) {
    if (map[key]) {
      map[key][0].classList.add('has-error');
      map[key][1].textContent = msg;
      if (!firstInvalidEl) {
        firstInvalidEl = map[key][0].querySelector('input, select');
      }
    }
  }
  if (firstInvalidEl) {
    firstInvalidEl.focus();
  }
}

function syncBrandFormFields() {
  const brand = BRANDS[els.cardBrand.value] || BRANDS.visa;

  els.brandQuickPills.querySelectorAll('[data-brand-pill]').forEach((btn) => {
    btn.setAttribute('aria-pressed', btn.dataset.brandPill === brand.id ? 'true' : 'false');
  });

  els.cardNumber.placeholder = brand.placeholder;

  if (brand.requiresExpiry) {
    els.fgExpiry.classList.remove('hidden');
    els.labelExpiry.textContent = 'Expiration (MM/YY)';
    els.cardExpiry.required = true;
  } else {
    els.fgExpiry.classList.add('hidden');
    els.cardExpiry.required = false;
    els.cardExpiry.value = '';
    els.fgExpiry.classList.remove('has-error');
    els.errExpiry.textContent = '';
  }

  els.labelSecurity.textContent = brand.securityLabel;
  els.cardSecurity.placeholder = brand.securityPlaceholder;
  els.cardSecurity.required = brand.requiresSecurity;
  els.cardSecurity.maxLength = Math.max(...brand.securityLength, 8);

  if (!brand.requiresExpiry) {
    els.fgSecurity.classList.add('field-full');
  } else {
    els.fgSecurity.classList.remove('field-full');
  }

  updateLivePreview();
}

function updateLivePreview() {
  const brand = BRANDS[els.cardBrand.value] || BRANDS.visa;
  const rawNumber = els.cardNumber.value;
  const normalized = normalizeCardCode(rawNumber);
  const formatted = formatCardCode(normalized, brand.id);

  els.liveCardVisual.style.background = brand.surface;
  els.previewBrandName.textContent = brand.name;
  els.previewBrandKind.textContent =
    brand.kind === 'open_loop' ? 'Prepaid Gift Card' : 'Retail Gift Card';
  els.previewChip.style.display = brand.kind === 'open_loop' ? 'inline-flex' : 'none';
  els.previewContactless.style.display = brand.kind === 'open_loop' ? 'inline-flex' : 'none';
  els.previewNetworkMark.innerHTML = renderCardMark(brand.id);

  const parsedBal = parseCents(els.cardBalance.value);
  els.previewBalance.textContent = parsedBal.ok ? formatCents(parsedBal.cents) : '$0.00';

  els.previewNumber.textContent =
    formatted ||
    (brand.id === 'amex'
      ? '•••• •••••• •••••'
      : brand.id === 'amazon'
        ? '••••-••••••-••••'
        : '•••• •••• •••• ••••');

  if (brand.requiresExpiry) {
    els.previewExpiryBlock.classList.remove('hidden');
    els.previewExpiry.textContent = els.cardExpiry.value.trim() || 'MM/YY';
  } else {
    els.previewExpiryBlock.classList.add('hidden');
  }

  if (brand.requiresSecurity || els.cardSecurity.value.trim().length > 0) {
    els.previewSecBlock.classList.remove('hidden');
    els.previewSecLabel.textContent = brand.securityLabel.split(' ')[0];
    els.previewSec.textContent = els.cardSecurity.value.trim()
      ? '•'.repeat(els.cardSecurity.value.trim().length)
      : '•'.repeat(brand.securityLength[0] || 3);
  } else {
    els.previewSecBlock.classList.add('hidden');
  }

  // Inline verification indicator inside Card Number field
  els.numberStatusBadge.className = 'input-status-badge';
  if (!normalized) {
    els.numberStatusBadge.innerHTML = '';
  } else if (brand.luhn) {
    if (brand.lengths.includes(normalized.length)) {
      if (isLuhnValid(normalized)) {
        els.numberStatusBadge.classList.add('is-valid');
        els.numberStatusBadge.innerHTML = `${ICONS.check}<span>Valid</span>`;
      } else {
        els.numberStatusBadge.classList.add('is-invalid');
        els.numberStatusBadge.innerHTML = `${ICONS.x}<span>Check</span>`;
      }
    } else {
      els.numberStatusBadge.classList.add('is-progress');
      els.numberStatusBadge.textContent = `${normalized.length}/${brand.lengths[0]}`;
    }
  } else if (brand.lengths.includes(normalized.length)) {
    els.numberStatusBadge.classList.add('is-valid');
    els.numberStatusBadge.innerHTML = `${ICONS.check}<span>Valid</span>`;
  } else {
    els.numberStatusBadge.classList.add('is-progress');
    els.numberStatusBadge.textContent = `${normalized.length} chars`;
  }
}

/* ==========================================================================
   Batch Generator Preview
   ========================================================================== */

function updateBatchPreview() {
  const count = Number.parseInt(els.batchCount.value, 10);
  const parsedAmt = parseCents(els.batchAmount.value);

  const countOk = Number.isInteger(count) && count >= 1 && count <= 50;
  els.fgBatchCount.classList.toggle('has-error', !countOk);
  els.errBatchCount.textContent = countOk ? '' : 'Enter between 1 and 50 cards.';

  els.fgBatchAmount.classList.toggle('has-error', !parsedAmt.ok);
  els.errBatchAmount.textContent = parsedAmt.ok ? '' : parsedAmt.error;

  if (countOk && parsedAmt.ok) {
    const totalCents = count * parsedAmt.cents;
    els.batchPreviewFormula.textContent = `${count} ${
      count === 1 ? 'card' : 'cards'
    } × ${formatCents(parsedAmt.cents)}`;
    els.batchPreviewTotal.textContent = `= ${formatCents(totalCents)}`;
    els.addBatchBtn.textContent = `Add ${count} ${
      count === 1 ? 'card' : 'cards'
    } (${formatCents(totalCents)})`;
    els.addBatchBtn.disabled = false;
  } else {
    els.batchPreviewFormula.textContent = 'Check count and balance';
    els.batchPreviewTotal.textContent = '= —';
    els.addBatchBtn.disabled = true;
  }
}

/* ==========================================================================
   View Switching & Rendering
   ========================================================================== */

function switchView(viewName) {
  activeView = viewName;
  const isConsolidate = viewName === 'consolidate';
  els.tabConsolidate.setAttribute('aria-selected', String(isConsolidate));
  els.tabWallet.setAttribute('aria-selected', String(!isConsolidate));
  els.viewConsolidate.classList.toggle('hidden', !isConsolidate);
  els.viewWallet.classList.toggle('hidden', isConsolidate);
  setSampleMenuOpen(false);
}

function switchEntryMode(mode) {
  entryMode = mode;
  const isSingle = mode === 'single';
  els.modeSingleBtn.setAttribute('aria-selected', String(isSingle));
  els.modeBulkBtn.setAttribute('aria-selected', String(!isSingle));
  els.singleEntryPane.classList.toggle('hidden', !isSingle);
  els.bulkEntryPane.classList.toggle('hidden', isSingle);
}

function renderTray() {
  const summary = getSelectionSummary(state);
  const hasCards = state.stagedCards.length > 0;

  els.navStagedCount.textContent = String(state.stagedCards.length);
  els.clearTrayBtn.classList.toggle('hidden', !hasCards);
  els.trayToolbar.classList.toggle('hidden', !hasCards);

  if (hasCards) {
    els.traySelectAll.checked = summary.selectedCount === summary.totalStagedCount;
    els.traySelectAll.indeterminate =
      summary.selectedCount > 0 && summary.selectedCount < summary.totalStagedCount;
    els.traySelectedLabel.textContent = `${summary.selectedCount} of ${summary.totalStagedCount} selected`;
    els.trayToolbarSubtotal.textContent = formatCents(summary.grossCents);
  }

  if (!hasCards) {
    els.trayList.innerHTML = `
      <div class="tray-empty">
        <div class="tray-empty-icon" aria-hidden="true">${ICONS.creditCard}</div>
        <h3>No cards added yet</h3>
        <p>
          Add leftover prepaid or retail gift cards on the left to see your exact combined balance.
        </p>
        <div class="empty-sample-links">
          <span>Try a sample:</span>
          <button type="button" class="text-action-link" data-empty-preset="ten_pennies">10 &times; $0.01</button>
          <span>&middot;</span>
          <button type="button" class="text-action-link" data-empty-preset="ten_dimes">10 &times; $0.10</button>
          <span>&middot;</span>
          <button type="button" class="text-action-link" data-empty-preset="mixed_drawer">Mixed $5.00</button>
        </div>
      </div>
    `;
  } else {
    els.trayList.innerHTML = state.stagedCards
      .map((card) => {
        const brand = BRANDS[card.brand] || BRANDS.other;
        const isRevealed = revealedTrayIds.has(card.id);
        const codeDisplay = isRevealed ? card.formattedCode : card.maskedCode;
        const isEditing = editingCardId === card.id;

        const balanceControl = isEditing
          ? `
            <form class="inline-balance-form" data-inline-edit-form="${escapeHtml(card.id)}">
              <input
                type="text"
                class="inline-balance-input"
                name="inlineBalance"
                aria-label="Edit balance for ${escapeHtml(brand.name)}"
                value="${escapeHtml(centsToInputValue(card.balanceCents))}"
                inputmode="decimal"
              />
              <button type="submit" class="icon-btn" title="Save balance" aria-label="Save balance">${ICONS.check}</button>
              <button type="button" class="icon-btn" data-cancel-edit title="Cancel edit" aria-label="Cancel edit">${ICONS.x}</button>
            </form>
          `
          : `
            <button
              type="button"
              class="balance-edit-btn"
              data-edit-balance="${escapeHtml(card.id)}"
              title="Click to edit balance"
            >
              <span class="edit-hint-icon">${ICONS.editPencil}</span>
              <span>${escapeHtml(formatCents(card.balanceCents))}</span>
            </button>
          `;

        return `
          <div class="tray-item${card.selected ? '' : ' is-unselected'}" data-tray-card-id="${escapeHtml(card.id)}">
            <input
              type="checkbox"
              class="tray-checkbox"
              data-toggle-card="${escapeHtml(card.id)}"
              aria-label="Select ${escapeHtml(brand.name)} ending in ${escapeHtml(card.last4)}"
              ${card.selected ? 'checked' : ''}
            />
            <div class="tray-item-info">
              <div class="tray-item-top">
                <span class="brand-tag" style="background:${escapeHtml(brand.badgeBg)};color:${escapeHtml(brand.badgeText)};">
                  ${escapeHtml(brand.shortName)}
                </span>
                <span class="tray-item-name">${escapeHtml(card.nickname || brand.name)}</span>
              </div>
              <div class="tray-item-meta">
                <span class="mono">${escapeHtml(codeDisplay)}</span>
                ${card.expiry ? `<span class="mono">Exp ${escapeHtml(card.expiry)}</span>` : ''}
              </div>
            </div>
            <div class="tray-item-actions">
              ${balanceControl}
              <button
                type="button"
                class="icon-btn"
                data-reveal-tray="${escapeHtml(card.id)}"
                title="${isRevealed ? 'Mask card number' : 'Reveal card number'}"
                aria-label="${isRevealed ? 'Mask card number' : 'Reveal card number'}"
              >${isRevealed ? ICONS.eyeOff : ICONS.eye}</button>
              <button
                type="button"
                class="icon-btn danger"
                data-remove-card="${escapeHtml(card.id)}"
                title="Remove card"
                aria-label="Remove card"
              >${ICONS.trash}</button>
            </div>
          </div>
        `;
      })
      .join('');

    if (editingCardId) {
      const activeInput = els.trayList.querySelector('.inline-balance-input');
      if (activeInput) {
        activeInput.focus();
        activeInput.select();
      }
    }
  }

  // Destination & Top-Up switcher
  const hasConsolidated = state.consolidatedCards.length > 0;
  els.destModeToggle.classList.toggle('hidden', !hasConsolidated);

  const isTopUpMode = Boolean(state.topUpTargetId && summary.topUpCard);
  els.destModeNewBtn.setAttribute('aria-pressed', String(!isTopUpMode));
  els.destModeTopupBtn.setAttribute('aria-pressed', String(isTopUpMode));
  els.destNewOptions.classList.toggle('hidden', isTopUpMode);
  els.destTopupPanel.classList.toggle('hidden', !isTopUpMode);

  els.destNewOptions.querySelectorAll('[data-dest-id]').forEach((btn) => {
    btn.setAttribute(
      'aria-pressed',
      btn.dataset.destId === state.selectedDestination ? 'true' : 'false'
    );
  });

  if (hasConsolidated) {
    els.topupCardSelect.innerHTML = state.consolidatedCards
      .map(
        (c) => `
          <option value="${escapeHtml(c.id)}" ${c.id === state.topUpTargetId ? 'selected' : ''}>
            ${escapeHtml(c.label)} (${escapeHtml(formatCents(c.balanceCents))} · •••• ${escapeHtml(c.last4)})
          </option>
        `
      )
      .join('');

    if (summary.topUpCard) {
      els.topupProjectedNote.textContent = `Current ${formatCents(
        summary.topUpCard.balanceCents
      )} + ${formatCents(summary.netCents)} = ${formatCents(
        summary.projectedCardBalanceCents
      )} new balance`;
    }
  }

  // Exact ledger summary
  els.summaryCount.textContent = `${summary.selectedCount} ${
    summary.selectedCount === 1 ? 'card' : 'cards'
  }`;
  els.summaryGross.textContent = formatCents(summary.grossCents);
  els.summaryFee.textContent =
    summary.feeCents === 0 ? '$0.00 (Free)' : formatCents(summary.feeCents);

  if (summary.topUpCard) {
    els.summaryNetLabel.textContent = `Updated balance (${summary.topUpCard.label})`;
    els.summaryNet.textContent = formatCents(summary.projectedCardBalanceCents);
  } else {
    els.summaryNetLabel.textContent = `You receive (${summary.destination.shortName})`;
    els.summaryNet.textContent = formatCents(summary.netCents);
  }

  // Primary CTA label & state
  if (summary.selectedCount === 0) {
    els.reviewConsolidateBtn.disabled = true;
    els.reviewConsolidateBtn.textContent = hasCards
      ? 'Select at least 1 card above'
      : 'Add cards to review transfer';
  } else {
    els.reviewConsolidateBtn.disabled = false;
    const ctaText = summary.topUpCard
      ? `Review & add ${formatCents(summary.netCents)} to ${summary.topUpCard.label}`
      : summary.selectedCount === 1
        ? `Review transfer — 1 card (${formatCents(summary.netCents)})`
        : `Consolidate ${summary.selectedCount} cards into 1 (${formatCents(summary.netCents)})`;
    els.reviewConsolidateBtn.innerHTML = `<span>${escapeHtml(ctaText)}</span>${ICONS.arrowRight}`;
  }
}

function renderWallet() {
  const cards = state.consolidatedCards;
  els.navWalletCount.textContent = String(cards.length);

  const totalBalanceCents = sumCents(cards.map((c) => c.balanceCents));
  const totalSources = cards.reduce((acc, c) => acc + c.sourceCount, 0);

  els.statTotalBalance.textContent = formatCents(totalBalanceCents);
  els.statTotalSources.textContent = String(totalSources);
  els.statTotalCards.textContent = String(cards.length);

  if (cards.length === 0) {
    els.walletCardsContainer.innerHTML = `
      <div class="wallet-empty">
        <h2>Your wallet is ready</h2>
        <p>
          Add leftover gift cards under Combine Cards to issue your first consolidated digital card
          with an itemized receipt.
        </p>
        <button type="button" class="btn btn-primary" id="empty-wallet-go-btn">
          Go to Combine Cards
        </button>
      </div>
    `;
    const btn = document.getElementById('empty-wallet-go-btn');
    if (btn) btn.addEventListener('click', () => switchView('consolidate'));
    return;
  }

  els.walletCardsContainer.innerHTML = cards
    .map((card) => {
      const dest = DESTINATIONS[card.destinationId] || DESTINATIONS.cardit_visa;
      const isRevealed = revealedWalletIds.has(card.id);
      const isBarcodeOpen = barcodeOpenIds.has(card.id);
      const displayCode = isRevealed ? card.formattedCode : card.maskedCode;
      const displaySec = card.securityCode
        ? isRevealed
          ? card.securityCode
          : '•'.repeat(card.securityCode.length)
        : 'None';

      const createdDate = new Date(card.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      const verifiedSourceSum = sumCents(card.sources.map((s) => s.balanceCents));

      const sourceRows = card.sources
        .map((src, idx) => {
          const b = BRANDS[src.brand] || BRANDS.other;
          return `
            <tr>
              <td class="mono">${idx + 1}</td>
              <td>
                <span class="brand-tag" style="background:${escapeHtml(b.badgeBg)};color:${escapeHtml(b.badgeText)};">
                  ${escapeHtml(b.shortName)}
                </span>
                ${src.nickname ? ` <span>${escapeHtml(src.nickname)}</span>` : ''}
              </td>
              <td class="mono">${escapeHtml(src.maskedCode)}</td>
              <td class="num mono">${escapeHtml(formatCents(src.balanceCents))}</td>
            </tr>
          `;
        })
        .join('');

      return `
        <article class="vault-card" data-vault-card-id="${escapeHtml(card.id)}">
          <div class="vault-card-main">
            <div class="gift-card-visual ${escapeHtml(dest.finishClass)}">
              <div class="gc-top-row">
                <div class="gc-brand-block">
                  <div class="gc-brand-title-line">
                    <span class="gc-brand-name">${escapeHtml(dest.shortName)}</span>
                    ${dest.kind === 'open_loop' ? `<span class="gc-contactless">${ICONS.contactless}</span>` : ''}
                  </div>
                  <span class="gc-brand-kind">Consolidated Digital Card</span>
                </div>
                <div class="gc-balance-badge">
                  <span class="gc-balance-label">Available</span>
                  <span class="gc-balance-value">${escapeHtml(formatCents(card.balanceCents))}</span>
                </div>
              </div>

              <div class="gc-mid-row">
                ${dest.kind === 'open_loop' ? `<span class="emv-chip-wrap">${ICONS.emvChip}</span>` : ''}
                <div class="gc-number-display">${escapeHtml(displayCode)}</div>
              </div>

              <div class="gc-bottom-row">
                <div class="gc-meta-group">
                  <div>
                    <span class="gc-meta-label">Valid Thru</span>
                    <span class="gc-meta-value">${escapeHtml(card.expiry)}</span>
                  </div>
                  ${
                    card.securityCode
                      ? `<div>
                          <span class="gc-meta-label">${escapeHtml(card.securityLabel)}</span>
                          <span class="gc-meta-value">${escapeHtml(displaySec)}</span>
                        </div>`
                      : ''
                  }
                </div>
                <div class="gc-right-mark">
                  ${renderCardMark(card.destinationId)}
                  <span class="gc-merged-tag">
                    ${card.sourceCount} ${card.sourceCount === 1 ? 'card' : 'cards'} merged
                  </span>
                </div>
              </div>
            </div>

            <div class="vault-details">
              <div class="vault-header">
                <div>
                  <h3 class="vault-title">${escapeHtml(card.label)}</h3>
                  <p class="vault-meta">
                    ${escapeHtml(card.destinationName)} &middot; Issued ${escapeHtml(createdDate)} &middot;
                    ${card.batches.length} ${card.batches.length === 1 ? 'transfer' : 'transfers'}
                  </p>
                </div>
                <button
                  type="button"
                  class="btn btn-secondary"
                  data-topup-from-wallet="${escapeHtml(card.id)}"
                >
                  ${ICONS.plus}<span>Add more cards</span>
                </button>
              </div>

              <div class="credential-grid">
                <div class="credential-box span-wide">
                  <div>
                    <span class="credential-label">Card number / code</span>
                    <span class="credential-val">${escapeHtml(displayCode)}</span>
                  </div>
                  <button
                    type="button"
                    class="btn btn-ghost"
                    data-copy-value="${escapeHtml(card.code)}"
                    data-copy-label="card number"
                  >
                    ${ICONS.copy}<span>Copy</span>
                  </button>
                </div>

                <div class="credential-box">
                  <div>
                    <span class="credential-label">Expiration</span>
                    <span class="credential-val">${escapeHtml(card.expiry)}</span>
                  </div>
                  ${
                    card.expiry !== 'No Expiry'
                      ? `<button
                          type="button"
                          class="btn btn-ghost"
                          data-copy-value="${escapeHtml(card.expiry)}"
                          data-copy-label="expiration"
                        >${ICONS.copy}<span>Copy</span></button>`
                      : ''
                  }
                </div>

                ${
                  card.securityCode
                    ? `
                      <div class="credential-box">
                        <div>
                          <span class="credential-label">${escapeHtml(card.securityLabel)}</span>
                          <span class="credential-val">${escapeHtml(displaySec)}</span>
                        </div>
                        <button
                          type="button"
                          class="btn btn-ghost"
                          data-copy-value="${escapeHtml(card.securityCode)}"
                          data-copy-label="${escapeHtml(card.securityLabel)}"
                        >
                          ${ICONS.copy}<span>Copy</span>
                        </button>
                      </div>
                    `
                    : ''
                }
              </div>

              <div class="vault-actions">
                <button
                  type="button"
                  class="btn btn-secondary"
                  data-toggle-wallet-reveal="${escapeHtml(card.id)}"
                >
                  ${isRevealed ? ICONS.eyeOff : ICONS.eye}
                  <span>${isRevealed ? 'Hide details' : 'Reveal details'}</span>
                </button>
                <button
                  type="button"
                  class="btn btn-secondary"
                  data-toggle-barcode="${escapeHtml(card.id)}"
                >
                  ${ICONS.barcode}
                  <span>${isBarcodeOpen ? 'Hide barcode' : 'Show barcode'}</span>
                </button>
                <button
                  type="button"
                  class="btn btn-ghost"
                  data-download-receipt="${escapeHtml(card.id)}"
                >
                  ${ICONS.download}<span>Receipt (.json)</span>
                </button>
                <button type="button" class="btn btn-ghost" data-print-receipt>
                  ${ICONS.printer}<span>Print</span>
                </button>
              </div>
            </div>
          </div>

          ${
            isBarcodeOpen
              ? `
                <div class="barcode-drawer">
                  ${renderBarcodeSvg(card.barcodeDigits, card.formattedCode)}
                </div>
              `
              : ''
          }

          <details class="provenance-details">
            <summary class="provenance-summary">
              <span>Itemized source receipt (${card.sourceCount} ${
                card.sourceCount === 1 ? 'card' : 'cards'
              })</span>
              <span class="mono" style="display:inline-flex;align-items:center;gap:6px;">
                ${escapeHtml(formatCents(card.balanceCents))} verified ${ICONS.chevronDown}
              </span>
            </summary>
            <div class="provenance-table-wrap">
              <table class="provenance-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Source gift card</th>
                    <th>Card ending</th>
                    <th class="num">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  ${sourceRows}
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="3">
                      Verified total (${card.sourceCount} ${
                        card.sourceCount === 1 ? 'card' : 'cards'
                      } &middot; ${escapeHtml(formatCents(card.totalFeeCents))} fee)
                    </td>
                    <td class="num mono">${escapeHtml(formatCents(verifiedSourceSum))}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </details>
        </article>
      `;
    })
    .join('');
}

function renderAll() {
  renderTray();
  renderWallet();
}

/* ==========================================================================
   Review & Confirmation Modal Logic
   ========================================================================== */

function openConfirmModal() {
  const summary = getSelectionSummary(state);
  if (summary.selectedCount === 0) return;
  setSampleMenuOpen(false);

  if (summary.topUpCard) {
    els.confirmModalTitle.textContent = `Confirm addition to ${summary.topUpCard.label}`;
    els.confirmNoticeText.textContent = `Adding ${summary.selectedCount} source ${
      summary.selectedCount === 1 ? 'card' : 'cards'
    } (${formatCents(summary.netCents)}) into ${
      summary.topUpCard.label
    }. Your balance will increase from ${formatCents(
      summary.topUpCard.balanceCents
    )} to ${formatCents(summary.projectedCardBalanceCents)}.`;
    els.confirmLabelGroup.classList.add('hidden');
    els.confirmDestinationName.textContent = `${summary.topUpCard.label} (•••• ${summary.topUpCard.last4})`;
    els.confirmTotalLabel.textContent = 'New card balance';
    els.confirmTotalAmount.textContent = formatCents(summary.projectedCardBalanceCents);
    els.executeConsolidateBtn.textContent = `Confirm & add ${formatCents(summary.netCents)}`;
  } else {
    els.confirmModalTitle.textContent = 'Review transfer details';
    els.confirmNoticeText.textContent = `Verify every card below. Once confirmed, all ${
      summary.selectedCount
    } source ${
      summary.selectedCount === 1 ? 'card' : 'cards'
    } will be consolidated into 1 digital card with zero fee.`;
    els.confirmLabelGroup.classList.remove('hidden');
    els.confirmCardLabel.value = `${summary.destination.shortName} #${
      state.consolidatedCards.length + 1
    }`;
    els.confirmDestinationName.textContent = summary.destination.name;
    els.confirmTotalLabel.textContent = 'Consolidated card balance';
    els.confirmTotalAmount.textContent = formatCents(summary.netCents);
    els.executeConsolidateBtn.textContent = `Confirm & consolidate ${formatCents(
      summary.netCents
    )}`;
  }

  els.confirmCardCount.textContent = `${summary.selectedCount} ${
    summary.selectedCount === 1 ? 'card' : 'cards'
  }`;
  els.confirmFee.textContent =
    summary.feeCents === 0 ? '$0.00 (Free)' : formatCents(summary.feeCents);

  els.confirmCardList.innerHTML = summary.selectedCards
    .map((c) => {
      const b = BRANDS[c.brand] || BRANDS.other;
      return `
        <div class="review-card-row">
          <div>
            <strong>${escapeHtml(b.shortName)}</strong>
            <span class="mono" style="color: var(--ink-muted); margin-left: 6px;">${escapeHtml(
              c.maskedCode
            )}</span>
            ${c.nickname ? `<span style="color: var(--ink-secondary); margin-left: 6px;">(${escapeHtml(c.nickname)})</span>` : ''}
          </div>
          <span class="mono" style="font-weight: 600;">${escapeHtml(formatCents(c.balanceCents))}</span>
        </div>
      `;
    })
    .join('');

  els.executeConsolidateBtn.disabled = false;
  els.confirmModal.classList.remove('hidden');
  const confirmBody = els.confirmModal.querySelector('.modal-body');
  if (confirmBody) confirmBody.scrollTop = 0;
  els.executeConsolidateBtn.focus({ preventScroll: true });
}

function closeConfirmModal() {
  els.confirmModal.classList.add('hidden');
}

function executeConsolidation() {
  const label = els.confirmCardLabel.value.trim();
  const result = consolidateSelectedCards(state, { label });

  if (!result.ok) {
    showToast(result.error, 'error');
    closeConfirmModal();
    return;
  }

  closeConfirmModal();
  setState(result.state);

  els.walletBannerText.textContent = result.isTopUp
    ? `Added ${result.batch.cardCount} ${
        result.batch.cardCount === 1 ? 'card' : 'cards'
      } (+${formatCents(result.batch.netCents)}) to ${
        result.consolidatedCard.label
      }. Available balance is now ${formatCents(result.consolidatedCard.balanceCents)}.`
    : `Combined ${result.batch.cardCount} ${
        result.batch.cardCount === 1 ? 'card' : 'cards'
      } into ${result.consolidatedCard.label} with a verified balance of ${formatCents(
        result.consolidatedCard.balanceCents
      )} and $0.00 fee.`;
  els.walletBanner.classList.remove('hidden');

  switchView('wallet');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  showToast(
    `Combined ${result.batch.cardCount} cards into ${formatCents(
      result.consolidatedCard.balanceCents
    )}`,
    'success'
  );
}

function downloadJsonReceipt(cardId) {
  const card = state.consolidatedCards.find((c) => c.id === cardId);
  if (!card) return;

  const receipt = {
    provider: 'Cardit (Preview Mode)',
    receiptGeneratedAt: new Date().toISOString(),
    consolidatedCard: {
      id: card.id,
      label: card.label,
      destination: card.destinationName,
      maskedNumber: card.maskedCode,
      expiry: card.expiry,
      balanceUSD: formatCents(card.balanceCents),
      balanceCents: card.balanceCents,
      totalFeesUSD: formatCents(card.totalFeeCents),
      sourceCardCount: card.sourceCount,
    },
    sourceCards: card.sources.map((s) => ({
      brand: BRANDS[s.brand]?.name || s.brand,
      maskedNumber: s.maskedCode,
      nickname: s.nickname || undefined,
      sweptBalanceUSD: formatCents(s.balanceCents),
      sweptBalanceCents: s.balanceCents,
      sweptAt: s.sweptAt,
    })),
    verification: {
      exactIntegerCentSum: sumCents(card.sources.map((s) => s.balanceCents)),
      matchesCardBalance:
        sumCents(card.sources.map((s) => s.balanceCents)) - card.totalFeeCents ===
        card.balanceCents,
    },
  };

  const blob = new Blob([JSON.stringify(receipt, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cardit-receipt-${card.last4}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Downloaded itemized JSON receipt', 'success');
}

/* ==========================================================================
   Event Wiring
   ========================================================================== */

function bindEvents() {
  // Primary nav
  els.brandHomeLink.addEventListener('click', () => switchView('consolidate'));
  els.tabConsolidate.addEventListener('click', () => switchView('consolidate'));
  els.tabWallet.addEventListener('click', () => switchView('wallet'));
  els.walletAddMoreBtn.addEventListener('click', () => switchView('consolidate'));
  els.dismissBannerBtn.addEventListener('click', () => els.walletBanner.classList.add('hidden'));

  // Anchor links ensure Consolidate view is active before jumping
  [els.navHowLink, els.navSecurityLink].forEach((link) => {
    if (!link) return;
    link.addEventListener('click', () => {
      if (activeView !== 'consolidate') {
        switchView('consolidate');
      }
    });
  });

  // Entry mode tabs
  els.modeSingleBtn.addEventListener('click', () => switchEntryMode('single'));
  els.modeBulkBtn.addEventListener('click', () => switchEntryMode('bulk'));

  // Sample popover menu toggle & outside-click dismissal
  els.sampleMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = els.sampleMenu.classList.contains('hidden');
    setSampleMenuOpen(isHidden);
  });

  document.addEventListener('click', (e) => {
    if (
      !els.sampleMenu.classList.contains('hidden') &&
      !e.target.closest('.sample-popover-wrap')
    ) {
      setSampleMenuOpen(false);
    }
  });

  function loadPreset(presetId, description) {
    const drafts = generatePresetBatch(presetId);
    const res = addCardsBatchToState(state, drafts);
    setSampleMenuOpen(false);
    setState(res.state);
    switchView('consolidate');
    showToast(`Added ${res.added.length} cards (${description})`, 'success');
  }

  els.presetTenPennies.addEventListener('click', () =>
    loadPreset('ten_pennies', '10 × $0.01 = $0.10')
  );
  els.presetTenDimes.addEventListener('click', () =>
    loadPreset('ten_dimes', '10 × $0.10 = $1.00')
  );
  els.presetMixedDrawer.addEventListener('click', () =>
    loadPreset('mixed_drawer', '7 mixed cards = $5.00')
  );
  els.bulkPresetPennies.addEventListener('click', () =>
    loadPreset('ten_pennies', '10 × $0.01 = $0.10')
  );
  els.bulkPresetDimes.addEventListener('click', () =>
    loadPreset('ten_dimes', '10 × $0.10 = $1.00')
  );
  els.bulkPresetDrawer.addEventListener('click', () =>
    loadPreset('mixed_drawer', '7 mixed cards = $5.00')
  );

  // Brand quick pills & select
  els.brandQuickPills.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-brand-pill]');
    if (!btn) return;
    els.cardBrand.value = btn.dataset.brandPill;
    syncBrandFormFields();
  });

  els.cardBrand.addEventListener('change', () => {
    syncBrandFormFields();
  });

  // Live formatting & BIN auto-detection on card number
  els.cardNumber.addEventListener('input', () => {
    const currentBrand = BRANDS[els.cardBrand.value] || BRANDS.visa;
    const normalized = normalizeCardCode(els.cardNumber.value);

    if (currentBrand.kind === 'open_loop') {
      const detected = detectOpenLoopNetwork(normalized);
      if (detected && detected !== currentBrand.id) {
        els.cardBrand.value = detected;
        syncBrandFormFields();
      }
    }

    const activeBrand = BRANDS[els.cardBrand.value] || BRANDS.visa;
    const formatted = formatCardCode(normalized, activeBrand.id);
    if (els.cardNumber.value !== formatted) {
      els.cardNumber.value = formatted;
    }

    els.fgNumber.classList.remove('has-error');
    els.errNumber.textContent = '';
    updateLivePreview();
  });

  els.cardBalance.addEventListener('input', () => {
    els.fgBalance.classList.remove('has-error');
    els.errBalance.textContent = '';
    updateLivePreview();
  });

  els.cardExpiry.addEventListener('input', () => {
    els.cardExpiry.value = formatExpiryInput(els.cardExpiry.value);
    els.fgExpiry.classList.remove('has-error');
    els.errExpiry.textContent = '';
    updateLivePreview();
  });

  els.cardSecurity.addEventListener('input', () => {
    els.fgSecurity.classList.remove('has-error');
    els.errSecurity.textContent = '';
    updateLivePreview();
  });

  // Quick amount chips for Single Card
  els.singleEntryPane.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-quick-amount]');
    if (!chip) return;
    els.cardBalance.value = chip.dataset.quickAmount;
    els.fgBalance.classList.remove('has-error');
    els.errBalance.textContent = '';
    updateLivePreview();
  });

  // Sample card inline helper
  els.fillTestCardBtn.addEventListener('click', () => {
    const brandId = els.cardBrand.value || 'visa';
    const currentParsed = parseCents(els.cardBalance.value);
    const cents = currentParsed.ok ? currentParsed.cents : 10;
    const sample = generateValidTestCard(brandId, cents);
    els.cardNumber.value = sample.number;
    els.cardBalance.value = sample.balance;
    els.cardExpiry.value = sample.expiry;
    els.cardSecurity.value = sample.securityCode;
    clearFieldErrors();
    updateLivePreview();
    showToast(`Filled valid ${BRANDS[brandId].shortName} sample card`, 'default');
  });

  // Single Card Submit
  els.singleForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const draft = {
      brand: els.cardBrand.value,
      number: els.cardNumber.value,
      balance: els.cardBalance.value,
      expiry: els.cardExpiry.value,
      securityCode: els.cardSecurity.value,
      nickname: els.cardNickname.value,
    };

    const result = addCardToState(state, draft);
    if (!result.ok) {
      showFieldErrors(result.errors);
      return;
    }

    clearFieldErrors();
    setState(result.state);
    showToast(
      `Added ${BRANDS[result.card.brand].shortName} (${formatCents(result.card.balanceCents)})`,
      'success'
    );

    els.cardNumber.value = '';
    els.cardExpiry.value = '';
    els.cardSecurity.value = '';
    els.cardNickname.value = '';
    updateLivePreview();
    els.cardNumber.focus();
  });

  // Batch generator controls
  els.batchCount.addEventListener('input', updateBatchPreview);
  els.batchAmount.addEventListener('input', updateBatchPreview);
  els.bulkEntryPane.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-batch-amount]');
    if (!chip) return;
    els.batchAmount.value = chip.dataset.batchAmount;
    updateBatchPreview();
  });

  els.batchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const count = Number.parseInt(els.batchCount.value, 10);
    const parsedAmt = parseCents(els.batchAmount.value);
    if (!Number.isInteger(count) || count < 1 || count > 50 || !parsedAmt.ok) {
      updateBatchPreview();
      return;
    }

    const chosenBrand = els.batchBrand.value;
    const pool = ['visa', 'mastercard', 'amex', 'target', 'starbucks', 'amazon', 'discover', 'walmart'];
    const drafts = [];
    for (let i = 0; i < count; i += 1) {
      const brandId = chosenBrand === 'mixed' ? pool[i % pool.length] : chosenBrand;
      drafts.push(
        generateValidTestCard(brandId, parsedAmt.cents, {
          nickname: `Batch Card #${i + 1}`,
        })
      );
    }

    const res = addCardsBatchToState(state, drafts);
    setState(res.state);
    showToast(
      `Added ${res.added.length} cards (${formatCents(
        sumCents(res.added.map((c) => c.balanceCents))
      )})`,
      'success'
    );
  });

  // Bulk Paste Example & Parser
  els.loadBulkExampleBtn.addEventListener('click', () => {
    const lines = [
      generateValidTestCard('visa', 10),
      generateValidTestCard('mastercard', 10),
      generateValidTestCard('amazon', 1),
      generateValidTestCard('target', 29),
    ].map((c) => {
      const cols = [BRANDS[c.brand].shortName, c.number, `$${c.balance}`];
      if (c.expiry) cols.push(c.expiry);
      if (c.securityCode) cols.push(c.securityCode);
      return cols.join(', ');
    });
    els.bulkPasteInput.value = lines.join('\n');
    els.bulkPasteErrors.classList.add('hidden');
  });

  els.parseBulkBtn.addEventListener('click', () => {
    const raw = els.bulkPasteInput.value;
    if (!raw.trim()) {
      els.bulkPasteErrors.innerHTML = '<strong>Nothing to validate:</strong> Paste at least one card line above.';
      els.bulkPasteErrors.classList.remove('hidden');
      return;
    }

    const { validCards, lineErrors } = parseBulkCardLines(raw);
    const dupMessages = [];
    let addedCount = 0;
    let addedCents = 0;

    if (validCards.length > 0) {
      const drafts = validCards.map((vc) => ({
        brand: vc.brand,
        number: vc.formattedCode,
        balance: centsToInputValue(vc.balanceCents),
        expiry: vc.expiry,
        securityCode: vc.securityCode,
        nickname: vc.nickname,
      }));
      const res = addCardsBatchToState(state, drafts);
      addedCount = res.added.length;
      addedCents = sumCents(res.added.map((c) => c.balanceCents));
      if (res.skippedDuplicates.length > 0) {
        dupMessages.push(
          `${res.skippedDuplicates.length} duplicate ${
            res.skippedDuplicates.length === 1 ? 'card was' : 'cards were'
          } skipped.`
        );
      }
      setState(res.state);
    }

    if (lineErrors.length > 0 || dupMessages.length > 0) {
      const items = [
        ...lineErrors.map(
          (err) => `<li><strong>Line ${err.line}:</strong> ${escapeHtml(err.message)}</li>`
        ),
        ...dupMessages.map((msg) => `<li>${escapeHtml(msg)}</li>`),
      ];
      els.bulkPasteErrors.innerHTML = `
        <strong>${addedCount > 0 ? `Added ${addedCount} valid cards, with issues on remaining lines:` : 'Please correct the following lines:'}</strong>
        <ul>${items.join('')}</ul>
      `;
      els.bulkPasteErrors.classList.remove('hidden');
    } else {
      els.bulkPasteErrors.classList.add('hidden');
      els.bulkPasteInput.value = '';
    }

    if (addedCount > 0) {
      showToast(`Added ${addedCount} pasted cards (${formatCents(addedCents)})`, 'success');
    }
  });

  // Tray interactions (delegated)
  els.traySelectAll.addEventListener('change', () => {
    setState(setAllStagedSelection(state, els.traySelectAll.checked));
  });

  els.clearTrayBtn.addEventListener('click', () => {
    editingCardId = null;
    setState(clearStagedCards(state));
    showToast('Cleared transfer list');
  });

  els.trayList.addEventListener('change', (e) => {
    const toggle = e.target.closest('[data-toggle-card]');
    if (!toggle) return;
    setState(toggleStagedCardSelection(state, toggle.dataset.toggleCard));
  });

  els.trayList.addEventListener('click', (e) => {
    const emptyPreset = e.target.closest('[data-empty-preset]');
    if (emptyPreset) {
      const id = emptyPreset.dataset.emptyPreset;
      const labels = {
        ten_pennies: '10 × $0.01 = $0.10',
        ten_dimes: '10 × $0.10 = $1.00',
        mixed_drawer: '7 mixed cards = $5.00',
      };
      loadPreset(id, labels[id] || '');
      return;
    }

    const removeBtn = e.target.closest('[data-remove-card]');
    if (removeBtn) {
      if (editingCardId === removeBtn.dataset.removeCard) editingCardId = null;
      setState(removeStagedCard(state, removeBtn.dataset.removeCard));
      showToast('Removed card from transfer');
      return;
    }

    const revealBtn = e.target.closest('[data-reveal-tray]');
    if (revealBtn) {
      const id = revealBtn.dataset.revealTray;
      if (revealedTrayIds.has(id)) revealedTrayIds.delete(id);
      else revealedTrayIds.add(id);
      renderTray();
      return;
    }

    const editBtn = e.target.closest('[data-edit-balance]');
    if (editBtn) {
      editingCardId = editBtn.dataset.editBalance;
      renderTray();
      return;
    }

    if (e.target.closest('[data-cancel-edit]')) {
      editingCardId = null;
      renderTray();
    }
  });

  els.trayList.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-inline-edit-form]');
    if (!form) return;
    e.preventDefault();
    const id = form.dataset.inlineEditForm;
    const input = form.querySelector('.inline-balance-input');
    const res = updateStagedCardBalance(state, id, input.value);
    if (!res.ok) {
      showToast(res.error, 'error');
      input.focus();
      input.select();
      return;
    }
    editingCardId = null;
    setState(res.state);
    showToast(`Updated balance to ${formatCents(res.cents)}`, 'success');
  });

  els.trayList.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && editingCardId) {
      editingCardId = null;
      renderTray();
    }
  });

  // Destination selectors
  els.destNewOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dest-id]');
    if (!btn) return;
    setState({
      ...state,
      selectedDestination: btn.dataset.destId,
      topUpTargetId: null,
    });
  });

  els.destModeNewBtn.addEventListener('click', () => {
    setState({ ...state, topUpTargetId: null });
  });

  els.destModeTopupBtn.addEventListener('click', () => {
    if (state.consolidatedCards.length === 0) return;
    setState({
      ...state,
      topUpTargetId: state.topUpTargetId || state.consolidatedCards[0].id,
    });
  });

  els.topupCardSelect.addEventListener('change', () => {
    setState({ ...state, topUpTargetId: els.topupCardSelect.value });
  });

  // Review & Confirm Modal
  els.reviewConsolidateBtn.addEventListener('click', openConfirmModal);
  els.closeConfirmModalBtn.addEventListener('click', closeConfirmModal);
  els.cancelConfirmBtn.addEventListener('click', closeConfirmModal);
  els.executeConsolidateBtn.addEventListener('click', executeConsolidation);
  els.confirmModal.addEventListener('click', (e) => {
    if (e.target === els.confirmModal) closeConfirmModal();
  });

  // Wallet delegated actions
  els.walletCardsContainer.addEventListener('click', (e) => {
    const copyBtn = e.target.closest('[data-copy-value]');
    if (copyBtn) {
      copyToClipboard(copyBtn.dataset.copyValue, copyBtn.dataset.copyLabel);
      return;
    }

    const revealBtn = e.target.closest('[data-toggle-wallet-reveal]');
    if (revealBtn) {
      const id = revealBtn.dataset.toggleWalletReveal;
      if (revealedWalletIds.has(id)) revealedWalletIds.delete(id);
      else revealedWalletIds.add(id);
      renderWallet();
      return;
    }

    const barcodeBtn = e.target.closest('[data-toggle-barcode]');
    if (barcodeBtn) {
      const id = barcodeBtn.dataset.toggleBarcode;
      if (barcodeOpenIds.has(id)) barcodeOpenIds.delete(id);
      else barcodeOpenIds.add(id);
      renderWallet();
      return;
    }

    const topupBtn = e.target.closest('[data-topup-from-wallet]');
    if (topupBtn) {
      const targetId = topupBtn.dataset.topupFromWallet;
      setState({ ...state, topUpTargetId: targetId });
      switchView('consolidate');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      const target = state.consolidatedCards.find((c) => c.id === targetId);
      if (target) {
        showToast(`Ready to add cards to ${target.label}`, 'default');
      }
      return;
    }

    const dlBtn = e.target.closest('[data-download-receipt]');
    if (dlBtn) {
      downloadJsonReceipt(dlBtn.dataset.downloadReceipt);
      return;
    }

    if (e.target.closest('[data-print-receipt]')) {
      window.print();
    }
  });

  // Security & Test Mode modal
  function openSandboxModal() {
    setSampleMenuOpen(false);
    els.sandboxModal.classList.remove('hidden');
    const body = els.sandboxModal.querySelector('.modal-body');
    if (body) body.scrollTop = 0;
    els.okSandboxBtn.focus({ preventScroll: true });
  }
  function closeSandboxModal() {
    els.sandboxModal.classList.add('hidden');
  }

  els.openSandboxInfoBtn.addEventListener('click', openSandboxModal);
  els.footerSandboxBtn.addEventListener('click', openSandboxModal);
  els.closeSandboxModalBtn.addEventListener('click', closeSandboxModal);
  els.okSandboxBtn.addEventListener('click', closeSandboxModal);
  els.sandboxModal.addEventListener('click', (e) => {
    if (e.target === els.sandboxModal) closeSandboxModal();
  });

  els.resetSandboxBtn.addEventListener('click', () => {
    editingCardId = null;
    revealedTrayIds.clear();
    revealedWalletIds.clear();
    barcodeOpenIds.clear();
    els.walletBanner.classList.add('hidden');
    els.bulkPasteInput.value = '';
    els.bulkPasteErrors.classList.add('hidden');
    setState(createInitialState());
    closeSandboxModal();
    switchView('consolidate');
    showToast('Cleared all local preview data');
  });

  // Global Escape handler
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!els.sampleMenu.classList.contains('hidden')) setSampleMenuOpen(false);
      if (!els.confirmModal.classList.contains('hidden')) closeConfirmModal();
      if (!els.sandboxModal.classList.contains('hidden')) closeSandboxModal();
    }
  });
}

/* ==========================================================================
   Boot
   ========================================================================== */

initStaticSelectors();
syncBrandFormFields();
updateBatchPreview();
bindEvents();
renderAll();
