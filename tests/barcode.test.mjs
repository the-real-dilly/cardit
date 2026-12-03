import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { encodeBarcodeBits, renderBarcodeSvg } from '../src/barcode.js';

describe('barcode.js SVG renderer', () => {
  it('encodes deterministic guard and data bits for card payloads', () => {
    const bits = encodeBarcodeBits('4815921234567890');
    assert.ok(bits.startsWith('1101001'));
    assert.ok(bits.endsWith('01101011'));
    assert.equal(bits, encodeBarcodeBits('4815921234567890'));
  });

  it('renders valid SVG markup and escapes HTML special characters in labels', () => {
    const svg = renderBarcodeSvg('4815921234567890', '4815 <script>');
    assert.ok(svg.startsWith('<svg '));
    assert.ok(svg.includes('<rect '));
    assert.ok(!svg.includes('<script>'));
    assert.ok(svg.includes('&lt;script&gt;'));
  });
});
