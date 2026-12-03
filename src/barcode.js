/**
 * Pure client-side deterministic SVG barcode generator (Interleaved 2 of 5 style
 * encoding for numeric gift card payloads, with safe fallback encoding for alphanumeric strings).
 */

const DIGIT_PATTERNS = [
  '101100101', // 0
  '110100101', // 1
  '101101001', // 2
  '110101001', // 3
  '101001101', // 4
  '110010101', // 5
  '100110101', // 6
  '101001011', // 7
  '110010011', // 8
  '100110011', // 9
];

/**
 * Convert any string payload into deterministic barcode bits (start guard + digit modules + stop guard).
 *
 * @param {string} payload
 * @returns {string}
 */
export function encodeBarcodeBits(payload) {
  const clean = String(payload ?? '').replace(/[^0-9A-Za-z]/g, '');
  if (!clean) return '1010110101';

  let bits = '1101001'; // start guard
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean.charCodeAt(i);
    const idx = ch >= 48 && ch <= 57 ? ch - 48 : ch % 10;
    bits += '0' + DIGIT_PATTERNS[idx];
  }
  bits += '01101011'; // stop guard
  return bits;
}

/**
 * Render an accessible inline SVG barcode with exact crisp vector bars.
 *
 * @param {string} payload
 * @param {string} [label]
 * @returns {string}
 */
export function renderBarcodeSvg(payload, label = '') {
  const bits = encodeBarcodeBits(payload);
  const barWidth = 2;
  const quietZone = 16;
  const width = bits.length * barWidth + quietZone * 2;
  const barHeight = 52;
  const totalHeight = label ? 74 : 58;

  const rects = [];
  let i = 0;
  while (i < bits.length) {
    if (bits[i] === '1') {
      let run = 1;
      while (i + run < bits.length && bits[i + run] === '1') {
        run += 1;
      }
      const x = quietZone + i * barWidth;
      const w = run * barWidth;
      rects.push(`<rect x="${x}" y="4" width="${w}" height="${barHeight}" fill="currentColor" />`);
      i += run;
    } else {
      i += 1;
    }
  }

  const safeLabel = String(label)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const labelEl = safeLabel
    ? `<text x="${width / 2}" y="${barHeight + 18}" text-anchor="middle" font-family="'JetBrains Mono', ui-monospace, monospace" font-size="11" letter-spacing="1.5" fill="currentColor">${safeLabel}</text>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${totalHeight}" role="img" aria-label="Gift card barcode ${safeLabel}" class="barcode-svg">${rects.join('')}${labelEl}</svg>`;
}
