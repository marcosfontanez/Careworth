/**
 * Retro 80s neon border — knock out black matte + center hole → true RGBA 1024².
 *
 *   node scripts/process-retro-80s-border.mjs
 *
 * Drop raw art at assets/images/pulse-rings/retro-80s-neon-border.raw.png (1024², black matte).
 * Shipped bundle: retro-80s-neon-border.png (RGBA, written by this script).
 */
import { readFileSync, writeFileSync } from 'fs';
import { loadSharp } from './load-sharp.mjs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const RAW = join(root, 'assets/images/pulse-rings/retro-80s-neon-border.raw.png');
const TARGET = join(root, 'assets/images/pulse-rings/retro-80s-neon-border.png');
const TEMP_OUT = join(root, 'assets/images/pulse-rings/retro-80s-neon-border.processed.png');
const OUTPUT_SIZE = 1024;
/** Clears the inner profile-photo hole — tune against raw art (~0.60–0.64). */
const INNER_SCRUB_RADIUS_FRAC = 0.61;

function isLikelyBg(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lum = (r + g + b) / 3;
  if (lum <= 48 && delta <= 32) return true;
  if (lum <= 64 && delta <= 16) return true;
  return false;
}

function isNeutralResidual(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lum = (r + g + b) / 3;
  return delta <= 36 && lum <= 78;
}

function floodMask(buf, w, h, seeds) {
  const ch = 4;
  const n = w * h;
  const vis = new Uint8Array(n);
  const q = [];
  const tryPush = (sx, sy) => {
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) return;
    const i = sy * w + sx;
    if (vis[i]) return;
    const o = i * ch;
    if (buf[o + 3] > 24 && !isLikelyBg(buf[o], buf[o + 1], buf[o + 2])) return;
    vis[i] = 1;
    q.push(i);
  };
  for (const [sx, sy] of seeds) tryPush(sx, sy);
  const dirs = [
    [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1],
  ];
  while (q.length) {
    const i = q.pop();
    const x = i % w;
    const y = (i / w) | 0;
    for (const [dx, dy] of dirs) tryPush(x + dx, y + dy);
  }
  return vis;
}

function scrubInnerDisk(buf, w, h, radiusFrac) {
  const ch = 4;
  const cx = w / 2;
  const cy = h / 2;
  const rMax = Math.min(w, h) * 0.5 * radiusFrac;
  const r2 = rMax * rMax;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy > r2) continue;
      const o = (y * w + x) * ch;
      buf[o + 3] = 0;
    }
  }
}

function measureInnerOpeningFrac(buf, w, h) {
  const ch = 4;
  const cx = (w / 2) | 0;
  const cy = (h / 2) | 0;
  const rays = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const rs = [];
  for (const [dx, dy] of rays) {
    for (let t = 1; t < Math.min(w, h) / 2; t++) {
      const x = cx + dx * t;
      const y = cy + dy * t;
      if (x < 0 || x >= w || y < 0 || y >= h) break;
      const o = (y * w + x) * ch;
      if (buf[o + 3] > 128) {
        rs.push(t);
        break;
      }
    }
  }
  if (rs.length === 0) return 0.5;
  const avg = rs.reduce((a, b) => a + b, 0) / rs.length;
  return (avg * 2) / Math.min(w, h);
}

/** Outermost visible neon/chrome on cardinal rays — for traveling-border trace. */
function measureOuterArtworkFrac(buf, w, h) {
  const ch = 4;
  const cx = w / 2;
  const cy = h / 2;
  const rays = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const rs = [];
  for (const [dx, dy] of rays) {
    let last = 0;
    for (let t = 1; t < Math.min(w, h) / 2; t++) {
      const x = (cx + dx * t) | 0;
      const y = (cy + dy * t) | 0;
      const o = (y * w + x) * ch;
      if (buf[o + 3] > 128) last = t;
    }
    if (last > 0) rs.push(last);
  }
  if (rs.length === 0) return 0.65;
  const avg = rs.reduce((a, b) => a + b, 0) / rs.length;
  return avg / (Math.min(w, h) / 2);
}

async function main() {
  const sharp = await loadSharp();
  const meta = await sharp(RAW).metadata();
  const w0 = meta.width ?? OUTPUT_SIZE;
  const h0 = meta.height ?? OUTPUT_SIZE;

  const resized = await sharp(RAW)
    .resize(OUTPUT_SIZE, OUTPUT_SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const buf = Buffer.from(resized.data);
  const w = resized.info.width;
  const h = resized.info.height;

  const seeds = [];
  for (let x = 0; x < w; x += 4) {
    seeds.push([x, 0], [x, h - 1]);
  }
  for (let y = 0; y < h; y += 4) {
    seeds.push([0, y], [w - 1, y]);
  }
  const mask = floodMask(buf, w, h, seeds);
  const ch = 4;
  for (let i = 0; i < w * h; i++) {
    if (!mask[i]) continue;
    const o = i * ch;
    buf[o + 3] = 0;
  }

  scrubInnerDisk(buf, w, h, INNER_SCRUB_RADIUS_FRAC);

  for (let i = 0; i < w * h; i++) {
    const o = i * ch;
    if (buf[o + 3] < 16) continue;
    if (isNeutralResidual(buf[o], buf[o + 1], buf[o + 2])) buf[o + 3] = 0;
  }

  const innerFrac = measureInnerOpeningFrac(buf, w, h);
  const outerFrac = measureOuterArtworkFrac(buf, w, h);
  console.log(`Measured inner opening frac: ${innerFrac.toFixed(4)}`);
  console.log(`Measured outer artwork frac: ${outerFrac.toFixed(4)}`);

  await sharp(buf, { raw: { width: w, height: h, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(TEMP_OUT);

  console.log(`Wrote ${TEMP_OUT} (${w0}×${h0} → ${w}×${h})`);
  console.log(`Update RASTER_RETRO_80S_NEON_INNER_OPENING_FRAC to ${innerFrac.toFixed(3)}`);
  console.log(`Update RASTER_RETRO_80S_NEON_OUTER_ARTWORK_FRAC to ${outerFrac.toFixed(3)}`);
  try {
    writeFileSync(TARGET, readFileSync(TEMP_OUT));
    console.log(`Also replaced ${TARGET}`);
  } catch {
    console.log(`Could not replace ${TARGET} (file may be locked by Expo) — bundle uses .processed.png until restart`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
