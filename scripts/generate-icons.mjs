import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const publicDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(publicDir, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function hexPoints(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const angle = (-90 + i * 60) * (Math.PI / 180);
    pts.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
  }
  return pts;
}

function renderIcon(size, maskable = false) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const hexR = size * (maskable ? 0.30 : 0.36);
  const hexPts = hexPoints(cx, cy, hexR);
  const s = size / 128;
  const pad = maskable ? 0.8 : 1.0;

  const mapPt = (x, y) => [cx + (x - 64) * s * pad, cy + (y - 64) * s * pad];
  const sSegs = [
    [mapPt(46, 51), mapPt(64, 39)],
    [mapPt(64, 39), mapPt(82, 51)],
    [mapPt(82, 51), mapPt(64, 64)],
    [mapPt(64, 64), mapPt(46, 77)],
    [mapPt(46, 77), mapPt(64, 89)],
    [mapPt(64, 89), mapPt(82, 77)],
  ];

  const roundedRectR = maskable ? 0 : size * 0.21;
  const strokeW = Math.max(1.8, size * 0.036 * pad);
  const glyphW = Math.max(2.4, size * 0.052 * pad);
  const glowSpread = size * 0.065;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x + 0.5;
      const py = y + 0.5;

      // Background rounded rect alpha
      let alpha = 1;
      if (roundedRectR > 0) {
        const qx = Math.abs(px - cx) - (size / 2 - roundedRectR);
        const qy = Math.abs(py - cy) - (size / 2 - roundedRectR);
        const sdf = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - roundedRectR;
        alpha = Math.max(0, Math.min(1, 0.5 - sdf));
      }
      if (alpha <= 0) continue;

      // Subtle diagonal emerald gradient background
      const grad = (x + y) / (2 * size);
      let r = 4 + (1 - grad) * 6;
      let g = 8 + (1 - grad) * 14;
      let b = 8 + (1 - grad) * 10;

      // Radial center ambient glow
      const cd = Math.hypot(px - cx, py - cy) / (size * 0.55);
      const ambient = Math.max(0, 1 - cd) ** 2 * 0.24;
      r += 16 * ambient;
      g += 185 * ambient;
      b += 129 * ambient;

      // Outer border ring for non-maskable
      if (!maskable) {
        const qx = Math.abs(px - cx) - (size / 2 - roundedRectR);
        const qy = Math.abs(py - cy) - (size / 2 - roundedRectR);
        const sdf = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - roundedRectR;
        const borderAmt = Math.max(0, 1 - Math.abs(sdf + size * 0.024) / (size * 0.015));
        r += 16 * borderAmt * 0.45;
        g += 185 * borderAmt * 0.45;
        b += 129 * borderAmt * 0.45;
      }

      // Hexagon distance
      let dHex = Infinity;
      for (let i = 0; i < 6; i++) {
        const a = hexPts[i];
        const c = hexPts[(i + 1) % 6];
        dHex = Math.min(dHex, distToSegment(px, py, a[0], a[1], c[0], c[1]));
      }

      // Glyph distance
      let dGlyph = Infinity;
      for (const [a, c] of sSegs) {
        dGlyph = Math.min(dGlyph, distToSegment(px, py, a[0], a[1], c[0], c[1]));
      }

      // Outer glow
      const glowAmt =
        Math.exp(-(dHex * dHex) / (glowSpread * glowSpread * 0.32)) * 0.28 +
        Math.exp(-(dGlyph * dGlyph) / (glowSpread * glowSpread * 0.42)) * 0.42;
      r += 16 * glowAmt;
      g += 225 * glowAmt;
      b += 145 * glowAmt;

      // Hex stroke
      const hexEdge = Math.max(0, Math.min(1, strokeW / 2 + 0.7 - dHex));
      if (hexEdge > 0) {
        r = r * (1 - hexEdge) + 16 * hexEdge;
        g = g * (1 - hexEdge) + 185 * hexEdge;
        b = b * (1 - hexEdge) + 129 * hexEdge;
      }

      // Glyph stroke (brighter neon emerald)
      const glyphEdge = Math.max(0, Math.min(1, glyphW / 2 + 0.7 - dGlyph));
      if (glyphEdge > 0) {
        r = r * (1 - glyphEdge) + 86 * glyphEdge;
        g = g * (1 - glyphEdge) + 245 * glyphEdge;
        b = b * (1 - glyphEdge) + 178 * glyphEdge;
      }

      const idx = (y * size + x) * 4;
      buf[idx] = Math.min(255, Math.max(0, Math.round(r)));
      buf[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      buf[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      buf[idx + 3] = Math.round(alpha * 255);
    }
  }

  return encodePNG(size, size, buf);
}

const targets = [
  { name: 'pwa-192x192.png', size: 192, maskable: false },
  { name: 'pwa-512x512.png', size: 512, maskable: false },
  { name: 'pwa-maskable-512x512.png', size: 512, maskable: true },
  { name: 'apple-touch-icon.png', size: 180, maskable: false },
];

for (const t of targets) {
  const png = renderIcon(t.size, t.maskable);
  fs.writeFileSync(path.join(publicDir, t.name), png);
  console.log(`Generated ${t.name} (${t.size}x${t.size}, ${png.length} bytes)`);
}
