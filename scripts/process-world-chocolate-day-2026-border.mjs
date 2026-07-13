/**
 * World Chocolate Day 2026 charity border — remove green-screen matte + inner hole → RGBA 1024².
 *
 *   node scripts/process-world-chocolate-day-2026-border.mjs
 *
 * Source: assets/images/pulse-rings/world-chocolate-day-2026-border.raw.png
 * Output: assets/images/pulse-rings/world-chocolate-day-2026-border.png (+ web/public copy)
 */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'fs';
import { loadSharp } from './load-sharp.mjs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const RAW = join(root, 'assets/images/pulse-rings/world-chocolate-day-2026-border.raw.png');
const TARGET = join(root, 'assets/images/pulse-rings/world-chocolate-day-2026-border.png');
const WEB = join(root, 'web/public/pulse-rings/world-chocolate-day-2026-border.png');
const OUTPUT_SIZE = 1024;

/** Neon green export matte (#00FF00 and close variants). */
function isGreenMatte(r, g, b) {
  if (g >= 160 && g > r + 35 && g > b + 35) return true;
  if (g >= 120 && r <= 90 && b <= 90 && g > r * 1.35 && g > b * 1.35) return true;
  return false;
}

/** Green spill on chocolate edges after the main key. */
function isGreenSpill(r, g, b) {
  if (g <= r || g <= b) return false;
  const dg = g - Math.max(r, b);
  return dg >= 18 && g >= 80 && (r + b) / 2 <= 140;
}

function floodMask(buf, w, h, seeds, predicate) {
  const ch = 4;
  const n = w * h;
  const vis = new Uint8Array(n);
  const q = [];
  const tryPush = (sx, sy) => {
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) return;
    const i = sy * w + sx;
    if (vis[i]) return;
    const o = i * ch;
    if (!predicate(buf[o], buf[o + 1], buf[o + 2])) return;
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
  if (rs.length === 0) return 0.58;
  rs.sort((a, b) => a - b);
  return (2 * rs[rs.length >> 1]) / w;
}

async function main() {
  const input = existsSync(RAW) ? RAW : TARGET;
  const sharp = await loadSharp();
  const { data, info } = await sharp(readFileSync(input))
    .ensureAlpha()
    .resize(OUTPUT_SIZE, OUTPUT_SIZE, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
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

  const outerGreen = floodMask(buf, w, h, edgeSeeds, isGreenMatte);
  const innerGreen = floodMask(buf, w, h, [[(w / 2) | 0, (h / 2) | 0]], isGreenMatte);

  for (let i = 0; i < n; i++) {
    if (outerGreen[i] || innerGreen[i]) buf[i * ch + 3] = 0;
  }

  const dirs8 = [
    [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1],
  ];
  for (let pass = 0; pass < 64; pass++) {
    let changed = 0;
    const kill = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const o = i * ch;
        if (buf[o + 3] < 16) continue;
        if (!isGreenSpill(buf[o], buf[o + 1], buf[o + 2])) continue;
        let nearHole = false;
        for (const [dx, dy] of dirs8) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) {
            nearHole = true;
            break;
          }
          if (buf[(ny * w + nx) * ch + 3] < 16) {
            nearHole = true;
            break;
          }
        }
        if (nearHole) {
          kill.push(i);
          changed++;
        }
      }
    }
    for (const i of kill) buf[i * ch + 3] = 0;
    if (changed === 0) break;
  }

  const frac = measureInnerOpeningFrac(buf, w, h);
  console.log(`Inner hole diameter / width ≈ ${frac.toFixed(3)}`);
  console.log(`Set RASTER_WORLD_CHOCOLATE_DAY_2026_INNER_OPENING_FRAC = ${frac.toFixed(3)}`);

  const out = await sharp(buf, { raw: { width: w, height: h, channels: 4 } })
    .png({ compressionLevel: 9, effort: 10 })
    .toBuffer();

  writeFileSync(TARGET, out);
  mkdirSync(join(root, 'web/public/pulse-rings'), { recursive: true });
  copyFileSync(TARGET, WEB);
  console.log('Wrote', TARGET);
  console.log('Wrote', WEB);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
