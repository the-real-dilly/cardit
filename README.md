# Cardit

**Consolidate leftover gift card balances ($0.01, $0.10, and stray change) into one usable digital card—with exact integer-cent math.**

## Features

- **Exact Integer-Cent Math (`src/money.js`)**: All dollar values are parsed and summed strictly as integer cents (`10 × $0.01 = $0.10`, `10 × $0.10 = $1.00`, `$0.10 + $0.20 = $0.30`), completely eliminating JavaScript floating-point rounding drift.
- **Strict Card Validation (`src/cards.js`)**:
  - Open-loop prepaid cards (**Visa**, **Mastercard**, **Amex**, **Discover**) validate Luhn checksums, BIN network prefixes, non-expired `MM/YY` dates, and CVV/CVC/CID lengths.
  - Closed-loop store cards (**Amazon**, **Target**, **Starbucks**, **Apple**, **Walmart**, **Steam**, and **Other**) validate brand-specific formats and PINs.
- **Duplicate & Double-Spend Protection (`src/store.js`)**: Blocks adding the same card twice to the tray or re-adding cards already swept to `$0.00`.
- **Single, Custom Batch, & Bulk Paste Entry**: Add cards individually with a live visual card preview, generate custom sandbox batches (`10 × $0.01`, `10 × $0.10`, or custom count/amount), or paste CSV/line-delimited lists with line-by-line error reporting.
- **Multi-Destination Issuance & Top-Ups**: Consolidate into a new **Cardit Virtual Prepaid (Visa)** or partner digital card (**Amazon**, **Target**, **Apple**, **Starbucks**), or top up an existing consolidated card later with more leftover pennies.
- **Digital Wallet & Audit Receipts**: Reveal/mask credentials, one-click copy, inline vector SVG barcodes (`src/barcode.js`), printable view, downloadable `.json` audit receipts, and an expandable penny-for-penny provenance ledger.

## Running Locally

```bash
npm start
```

Then open `http://127.0.0.1:4173` in your browser.

## Running Tests

```bash
npm test
```

## Sandbox Notice

Cardit runs **100% client-side in your browser** in **Interactive Sandbox Mode** using simulated card settlement and local storage (`localStorage`). Do **not** enter real active gift card numbers or PINs. Integrating live payment settlement requires PCI-DSS tokenization, a gift card acquirer/aggregator, and a regulated virtual card issuer API.