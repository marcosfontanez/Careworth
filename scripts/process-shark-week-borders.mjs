/**
 * Remove solid black / near-black backgrounds from Shark Week layered PNGs.
 * Base frame also punches the inner avatar hole via center flood-fill.
 *
 * Usage: node scripts/process-shark-week-borders.mjs
 */
import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { loadSharp } from './load-sharp.mjs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const DIR = join(root, 'assets/borders/shark-week');
const BASE_FRAME = 'shark_week_base_frame.png';

function isBgPixel(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lum = (r + g + b) / 3;
  if (lum <= 28 && delta <= 36) return true;
  if (lum <= 18) return true;
  return false;
}

function floodMask(buf, w, h, seeds) {
  const ch = 4;
  const n = w * h;
  const vis = new Uint8Array(n);
  const q = [];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];

  const tryPush = (sx, sy) => {
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) return;
    const i = sy * w + sx;
    if (vis[i]) return;
    const o = i * ch;
    if (!isBgPixel(buf[o], buf[o + 1], buf[o + 2])) return;
    vis[i] = 1;
    q.push(i);
  };

  for (const [sx, sy] of seeds) tryPush(sx, sy);

  while (q.length) {
    const i = q.pop();
    const x = i % w;
    const y = (i / w) | 0;
    for (const [dx, dy] of dirs) tryPush(x + dx, y + dy);
  }
  return vis;
}

function findInnerSeed(buf, w, h) {
  const ch = 4;
  const cx = (w / 2) | 0;
  const cy = (h / 2) | 0;
  for (let r = 0; r < Math.min(w, h) * 0.45; r += 1) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || x >= w || y < 0 || y >= h) continue;
        const o = (y * w + x) * ch;
        if (isBgPixel(buf[o], buf[o + 1], buf[o + 2])) return [x, y];
      }
    }
  }
  return [cx, cy];
}

function measureInnerOpeningFrac(buf, w, h) {
  const ch = 4;
  const cx = (w / 2) | 0;
  const cy = (h / 2) | 0;
  const rays = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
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
  if (rs.length === 0) return 0.58;
  rs.sort((a, b) => a - b);
  return (2 * rs[rs.length >> 1]) / w;
}

async function processFile(sharp, filename, punchInnerHole) {
  const path = join(DIR, filename);
  const { data, info } = await sharp(readFileSync(path))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const buf = Buffer.from(data);
  const ch = 4;
  const n = w * h;

  const edgeSeeds = [];
  for (let x = 0; x < w; x++) edgeSeeds.push([x, 0], [x, h - 1]);
  for (let y = 0; y < h; y++) edgeSeeds.push([0, y], [w - 1, y]);

  const outer = floodMask(buf, w, h, edgeSeeds);
  let inner = null;
  if (punchInnerHole) {
    const [ix, iy] = findInnerSeed(buf, w, h);
    inner = floodMask(buf, w, h, [[ix, iy]]);
  }

  for (let i = 0; i < n; i++) {
    if (outer[i] || (inner && inner[i])) buf[i * ch + 3] = 0;
  }

  let innerFrac = null;
  if (punchInnerHole) {
    innerFrac = measureInnerOpeningFrac(buf, w, h);
  }

  const out = await sharp(buf, { raw: { width: w, height: h, channels: 4 } })
    .png({ compressionLevel: 9, effort: 10 })
    .toBuffer();

  writeFileSync(path, out);
  console.log(`✓ ${filename}${innerFrac != null ? ` — inner opening ≈ ${innerFrac.toFixed(3)}` : ''}`);
  return innerFrac;
}

async function main() {
  const sharp = await loadSharp();
  const files = readdirSync(DIR).filter((f) => f.endsWith('.png'));
  let measuredInner = null;

  for (const file of files.sort()) {
    const frac = await processFile(sharp, file, file === BASE_FRAME);
    if (frac != null) measuredInner = frac;
  }

  if (measuredInner != null) {
    console.log('\nSet SHARK_WEEK_INNER_OPENING_FRAC to', measuredInner.toFixed(3));
    console.log('Avatar diameter fraction ≈', (measuredInner * 0.98).toFixed(3));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
