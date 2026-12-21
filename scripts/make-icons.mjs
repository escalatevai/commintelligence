// Draws the PRVAIL brand mark (green arc and blue peak on a white tile) with
// no dependencies: favicon.svg for the browser tab and the PNG icons for the
// manifest and iOS. Run: node scripts/make-icons.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';

const out = new URL('../public/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const GREEN = [52, 168, 83]; // #34a853, the arc
const BLUE = [26, 115, 232]; // #1a73e8, the peak
const BG = [255, 255, 255];
const STROKE = 3.6;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="PRVAiL"><rect width="64" height="64" rx="14" fill="#ffffff"/><g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="${STROKE}" transform="translate(32 32) scale(1.15) translate(-23 -14)"><path d="M22 5A10 10 0 1 0 22 23" stroke="#34a853"/><path d="M19 23 28.5 4.5 38 23" stroke="#1a73e8"/></g></svg>\n`;
fs.writeFileSync(out + 'favicon.svg', svg);
fs.mkdirSync(new URL('../landing/public/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../landing/public/favicon.svg', import.meta.url), svg);

const inRound = (x, y, r) => {
  const cx = Math.min(Math.max(x, r), 64 - r);
  const cy = Math.min(Math.max(y, r), 64 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
};

// Arc centre for "M22 5A10 10 0 1 0 22 23": the left-hand arc of a circle of
// radius 10, open on the right. The endpoints are (22, 5) and (22, 23).
const ARC_CX = 22 - Math.sqrt(100 - 81);
const ARC_CY = 14;
const ARC_R = 10;
const GAP = Math.atan2(9, 22 - ARC_CX);

const distSegment = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
};

function stroke(mx, my) {
  // The peak sits above the arc where they cross.
  if (distSegment(mx, my, 19, 23, 28.5, 4.5) <= STROKE / 2 || distSegment(mx, my, 28.5, 4.5, 38, 23) <= STROKE / 2) {
    return BLUE;
  }
  const dx = mx - ARC_CX, dy = my - ARC_CY;
  const d = Math.hypot(dx, dy);
  const onArc = Math.abs(d - ARC_R) <= STROKE / 2;
  const inGap = dx > 0 && Math.abs(Math.atan2(dy, dx)) < GAP;
  const cap = Math.hypot(mx - 22, my - 5) <= STROKE / 2 || Math.hypot(mx - 22, my - 23) <= STROKE / 2;
  if ((onArc && !inGap) || cap) return GREEN;
  return null;
}

function png(size, { rounded, scale }) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const SS = 4;
  const inverse = (v) => (v - 32) / scale + 23;
  const inverseY = (v) => (v - 32) / scale + 14;
  for (let py = 0; py < size; py++) {
    raw[py * (size * 4 + 1)] = 0;
    for (let px = 0; px < size; px++) {
      let a = 0, f = 0, r = 0, g = 0, b = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const x = ((px + (sx + 0.5) / SS) / size) * 64;
        const y = ((py + (sy + 0.5) / SS) / size) * 64;
        if (!rounded || inRound(x, y, 14)) {
          a++;
          const color = stroke(inverse(x), inverseY(y));
          const c = color || BG;
          r += c[0]; g += c[1]; b += c[2];
          if (color) f++;
        }
      }
      const n = SS * SS, o = py * (size * 4 + 1) + 1 + px * 4;
      raw[o] = a ? Math.round(r / a) : 0;
      raw[o + 1] = a ? Math.round(g / a) : 0;
      raw[o + 2] = a ? Math.round(b / a) : 0;
      raw[o + 3] = Math.round((a / n) * 255);
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const byte of buf) c = crcTable[(c ^ byte) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const t = Buffer.from(type), len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(Buffer.concat([t, data])));
    return Buffer.concat([len, t, data, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.writeFileSync(out + 'icons/icon-192.png', png(192, { rounded: true, scale: 1.15 }));
fs.writeFileSync(out + 'icons/icon-512.png', png(512, { rounded: true, scale: 1.15 }));
fs.writeFileSync(out + 'icons/icon-maskable-512.png', png(512, { rounded: false, scale: 0.82 }));
fs.writeFileSync(out + 'icons/apple-touch-icon.png', png(180, { rounded: false, scale: 1.05 }));
console.log('icons written');
