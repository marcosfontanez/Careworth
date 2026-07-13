/**
 * Health Care Horror Stories border — magenta matte knock-out + center hole → true RGBA 1024².
 *
 *   node scripts/process-healthcare-horror-border.mjs
 *
 * Drop raw art at assets/images/pulse-rings/healthcare-horror-stories-border.raw.png
 * (1024², bright magenta #FF00FF matte in center + outside the ring).
 * Shipped bundle: healthcare-horror-stories-border.png (RGBA, written by this script).
 */
import { readFileSync, writeFileSync } from 'fs';
import { loadSharp } from './load-sharp.mjs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const RAW = join(root, 'assets/images/pulse-rings/healthcare-horror-stories-border.raw.png');
const TARGET = join(root, 'assets/images/pulse-rings/healthcare-horror-stories-border.png');
const TEMP_OUT = join(root, 'assets/images/pulse-rings/healthcare-horror-stories-border.processed.png');
const OUTPUT_SIZE = 1024;

/** Key sampled from raw art — bright magenta studio matte. */
const KEY_R = 245;
const KEY_G = 3;
const KEY_B = 242;
/** Full knock-out inside this RGB distance from key. */
const KEY_HARD_DIST = 52;
/** Soft feather band for anti-aliased magenta edges. */
const KEY_SOFT_DIST = 78;

function magentaDistance(r, g, b) {
  const dr = r - KEY_R;
  const dg = g - KEY_G;
  const db = b - KEY_B;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/** Magenta matte: high R/B, low G — preserves dark metal, cyan glow, red sirens. */
function isMagentaMatte(r, g, b) {
  if (r < 150 || b < 150) return false;
  if (g > 95) return false;
  if (r + b - g * 2 < 180) return false;
  return magentaDistance(r, g, b) <= KEY_SOFT_DIST;
}

function alphaFromMagenta(r, g, b, currentAlpha) {
  const dist = magentaDistance(r, g, b);
  if (dist <= KEY_HARD_DIST) return 0;
  if (dist >= KEY_SOFT_DIST) return currentAlpha;
  const t = (dist - KEY_HARD_DIST) / (KEY_SOFT_DIST - KEY_HARD_DIST);
  return Math.round(currentAlpha * t);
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
    .resize(OUTPUT_SIZE, OUTPUT_SIZE, { fit: 'contain', background: { r: KEY_R, g: KEY_G, b: KEY_B, alpha: 1 } })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const buf = Buffer.from(resized.data);
  const w = resized.info.width;
  const h = resized.info.height;
  const ch = 4;

  let keyed = 0;
  for (let i = 0; i < w * h; i++) {
    const o = i * ch;
    const r = buf[o];
    const g = buf[o + 1];
    const b = buf[o + 2];
    if (!isMagentaMatte(r, g, b)) continue;
    const next = alphaFromMagenta(r, g, b, buf[o + 3]);
    if (next < buf[o + 3]) keyed++;
    buf[o + 3] = next;
  }
  console.log(`Magenta key removed/feathered ${keyed} pixels`);

  const innerFracMeasured = measureInnerOpeningFrac(buf, w, h);
  scrubInnerDisk(buf, w, h, Math.min(0.66, innerFracMeasured + 0.015));

  const innerFrac = measureInnerOpeningFrac(buf, w, h);
  const outerFrac = measureOuterArtworkFrac(buf, w, h);
  console.log(`Measured inner opening frac: ${innerFrac.toFixed(4)}`);
  console.log(`Measured outer artwork frac: ${outerFrac.toFixed(4)}`);

  await sharp(buf, { raw: { width: w, height: h, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(TEMP_OUT);

  console.log(`Wrote ${TEMP_OUT} (${w0}×${h0} → ${w}×${h})`);
  console.log(`Update RASTER_HEALTHCARE_HORROR_INNER_OPENING_FRAC to ${innerFrac.toFixed(3)}`);
  console.log(`Update RASTER_HEALTHCARE_HORROR_OUTER_ARTWORK_FRAC to ${outerFrac.toFixed(3)}`);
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
