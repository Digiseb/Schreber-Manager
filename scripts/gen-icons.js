/*
 * Schreber-Manager – erzeugt die PWA-Icons als PNG ohne Zusatzpakete
 * Copyright (c) 2026 Schreber-Manager Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 *
 * Aufruf: node scripts/gen-icons.js
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const OUT_DIR = path.join(__dirname, '..', 'icons');
const ICONS = [
  { file: 'icon-192.png', size: 192, maskable: false },
  { file: 'icon-512.png', size: 512, maskable: false },
  { file: 'icon-maskable-512.png', size: 512, maskable: true },
  { file: 'apple-touch-icon.png', size: 180, maskable: false }
];

function crcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
}

const TABLE = crcTable();

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    c = TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const name = Buffer.from(type, 'ascii');
  const body = Buffer.concat([name, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
}

function encodePng(width, height, pixels) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

function mix(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function insideRoundedRect(u, v, radius) {
  const dx = Math.max(radius - u, 0, u - (1 - radius));
  const dy = Math.max(radius - v, 0, v - (1 - radius));
  return dx * dx + dy * dy <= radius * radius;
}

function leafAt(u, v) {
  const cx = 0.53;
  const cy = 0.53;
  const dx = u - cx;
  const dy = v - cy;
  const angle = -Math.PI / 4;
  const rx = dx * Math.cos(angle) - dy * Math.sin(angle);
  const ry = dx * Math.sin(angle) + dy * Math.cos(angle);
  const body = (rx * rx) / (0.255 * 0.255) + (ry * ry) / (0.115 * 0.115) <= 1;
  const vein = Math.abs(ry) < 0.012 && rx > -0.22 && rx < 0.22;
  return { body, vein };
}

function colorAt(u, v, maskable) {
  const inTile = maskable ? true : insideRoundedRect(u, v, 0.2);
  if (!inTile) {
    return [0, 0, 0, 0];
  }
  let r = 43;
  let g = 90;
  let b = 64;
  // Header band with a calm morning horizon.
  const horizon = 0.36 + 0.05 * Math.sin(u * Math.PI * 2);
  if (v < horizon) {
    const t = Math.max(0, Math.min(1, v / horizon));
    r = mix(205, 244, t);
    g = mix(224, 240, t);
    b = mix(186, 228, t);
  }
  // Soil rows in the lower part.
  if (v >= horizon) {
    const row = Math.floor((v - horizon) / 0.105);
    const line = ((v - horizon) % 0.105) < 0.015;
    if (row % 2 === 0) {
      r = 152;
      g = 112;
      b = 76;
    } else {
      r = 137;
      g = 99;
      b = 66;
    }
    if (line) {
      r = 236;
      g = 225;
      b = 201;
    }
  }
  // Fine grid lines over the soil (garden plot).
  const gridCol = Math.abs((u % 0.25) - 0.125) < 0.008;
  if (v > horizon + 0.02 && gridCol) {
    r = 236;
    g = 225;
    b = 201;
  }
  // Sun in the sky band.
  const sunDx = u - 0.3;
  const sunDy = v - 0.19;
  if (sunDx * sunDx + sunDy * sunDy < 0.058 * 0.058) {
    r = 235;
    g = 178;
    b = 74;
  }
  // Leaf in the foreground.
  const leaf = leafAt(u, v);
  if (leaf.body) {
    r = 244;
    g = 240;
    b = 228;
    if (leaf.vein) {
      r = 43;
      g = 90;
      b = 64;
    }
  }
  // Terracotta pot dot.
  const potDx = u - 0.78;
  const potDy = v - 0.76;
  if (potDx * potDx + potDy * potDy < 0.055 * 0.055) {
    r = 143;
    g = 67;
    b = 39;
  }
  return [r, g, b, 255];
}

function renderIcon(size, maskable) {
  const pixels = Buffer.alloc(size * size * 4);
  const samples = 2;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const u = (x + (sx + 0.5) / samples) / size;
          const v = (y + (sy + 0.5) / samples) / size;
          const c = colorAt(u, v, maskable);
          r += c[0] * c[3];
          g += c[1] * c[3];
          b += c[2] * c[3];
          a += c[3];
        }
      }
      const index = (y * size + x) * 4;
      const alpha = a / (samples * samples);
      if (alpha > 0) {
        pixels[index] = Math.round(r / a);
        pixels[index + 1] = Math.round(g / a);
        pixels[index + 2] = Math.round(b / a);
        pixels[index + 3] = Math.round(alpha);
      }
    }
  }
  return encodePng(size, size, pixels);
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const icon of ICONS) {
    const png = renderIcon(icon.size, icon.maskable);
    fs.writeFileSync(path.join(OUT_DIR, icon.file), png);
    process.stdout.write('Icon geschrieben: icons/' + icon.file + ' (' + png.length + ' Bytes)\n');
  }
}

if (require.main === module) {
  main();
}

module.exports = { ICONS, renderIcon, encodePng };
