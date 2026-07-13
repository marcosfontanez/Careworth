/**
 * June 2026 global leaderboard podium PNGs — strip black/checkerboard, true RGBA 1024².
 *
 * Usage:
 *   npm install sharp --save-dev
 *   node scripts/process-june-2026-leaderboard-borders.mjs [folderWithExports]
 *   node scripts/process-june-2026-leaderboard-borders.mjs --silver=<pathToSilverPng>
 *
 * Expects filenames containing: 1st_place_gold (or __1__), 2and3_silver (or __3__), 4and5_bronze (or __2__).
 * Writes summer-solstice-2026-{gold,silver,bronze}.png (app bundle + web/public).
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, copyFileSync } from 'fs';
import { Buffer } from 'node:buffer';
import { join } from 'path';
import { loadSharp } from './load-sharp.mjs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const OUT_DIR = join(root, 'assets/images/pulse-rings');
const WEB_DIR = join(root, 'web/public/pulse-rings');
const OUTPUT_SIZE = 1024;

/** Gold/bronze: black matte, checkerboard, and broad low-saturation fills. */
function isLikelyBgAggressive(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lum = (r + g + b) / 3;
  if (lum <= 18) return true;
  if (lum >= 245 && delta <= 32) return true;
  if (delta <= 52 && lum >= 22 && lum <= 252) return true;
  if (lum >= 232 && delta <= 40) return true;
  return false;
}

function isNeutralResidualAggressive(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lum = (r + g + b) / 3;
  return delta <= 44 && lum >= 18 && lum <= 252;
}

/** Silver: only near-black outer matte + center hole — keeps light metallic frame art. */
function isLikelyBgDarkMatte(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lum = (r + g + b) / 3;
  if (lum <= 44 && delta <= 30) return true;
  if (lum <= 60 && delta <= 18) return true;
  return false;
}

function isNeutralResidualDarkMatte(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lum = (r + g + b) / 3;
  return delta <= 34 && lum <= 70;
}

function bgFns(mode) {
  if (mode === 'dark-matte') {
    return {
      isLikelyBg: isLikelyBgDarkMatte,
      isNeutralResidual: isNeutralResidualDarkMatte,
      innerSeedFromCenter: true,
    };
  }
  return {
    isLikelyBg: isLikelyBgAggressive,
    isNeutralResidual: isNeutralResidualAggressive,
    innerSeedFromCenter: false,
  };
}

function floodMask(buf, w, h, seeds, isLikelyBg) {
  const ch = 4;
  const n = w * h;
  const vis = new Uint8Array(n);
  const q = [];
  const tryPush = (sx, sy) => {
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) return;
    const i = sy * w + sx;
    if (vis[i]) return;
    const o = i * ch;
    if (!isLikelyBg(buf[o], buf[o + 1], buf[o + 2])) return;
    vis[i] = 1;
    q.push(i);
  };
  for (const [sx, sy] of seeds) tryPush(sx, sy);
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
  while (q.length) {
    const i = q.pop();
    const x = i % w;
    const y = (i / w) | 0;
    for (const [dx, dy] of dirs) tryPush(x + dx, y + dy);
  }
  return vis;
}

function findInnerSeed(buf, w, h, isLikelyBg) {
  const ch = 4;
  const cx = (w / 2) | 0;
  const cy = (h / 2) | 0;
  const maxR = Math.min(w, h) * 0.42;
  for (let r = 0; r <= maxR; r += 1) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || x >= w || y < 0 || y >= h) continue;
        const o = (y * w + x) * ch;
        if (isLikelyBg(buf[o], buf[o + 1], buf[o + 2])) return [x, y];
      }
    }
  }
  return [cx, cy];
}

function scrubInnerDisk(buf, w, h, radiusFrac, isLikelyBg) {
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
      if (isLikelyBg(buf[o], buf[o + 1], buf[o + 2])) buf[o + 3] = 0;
    }
  }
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
  const med = rs[rs.length >> 1];
  return (2 * med) / w;
}

async function processOne(sharp, inputPath, outputPath, label, mode = 'aggressive') {
  const { isLikelyBg, isNeutralResidual, innerSeedFromCenter } = bgFns(mode);
  const { data, info } = await sharp(readFileSync(inputPath))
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
  for (let x = 0; x < w; x++) {
    edgeSeeds.push([x, 0], [x, h - 1]);
  }
  for (let y = 0; y < h; y++) {
    edgeSeeds.push([0, y], [w - 1, y]);
  }

  const outer = floodMask(buf, w, h, edgeSeeds, isLikelyBg);
  const innerSeed = innerSeedFromCenter
    ? [(w / 2) | 0, (h / 2) | 0]
    : findInnerSeed(buf, w, h, isLikelyBg);
  const inner = floodMask(buf, w, h, [innerSeed], isLikelyBg);

  for (let i = 0; i < n; i++) {
    if (outer[i] || inner[i]) buf[i * ch + 3] = 0;
  }

  const dirs8 = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  function spreadTransparentIntoNeutral(maxPasses) {
    for (let pass = 0; pass < maxPasses; pass++) {
      let changed = 0;
      const kill = [];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const o = i * ch;
          if (buf[o + 3] < 16) continue;
          if (!isNeutralResidual(buf[o], buf[o + 1], buf[o + 2])) continue;
          let nearHole = false;
          for (const [dx, dy] of dirs8) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || nx >= w || ny < 0 || ny >= h) {
              nearHole = true;
              break;
            }
            const ni = ny * w + nx;
            if (buf[ni * ch + 3] < 16) {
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
  }
  spreadTransparentIntoNeutral(48);
  scrubInnerDisk(buf, w, h, mode === 'dark-matte' ? 0.42 : 0.48, isLikelyBg);

  const frac = measureInnerOpeningFrac(buf, w, h);
  console.log(`[${label}] mode=${mode} inner hole diameter / width ≈ ${frac.toFixed(3)}`);

  const out = await sharp(buf, { raw: { width: w, height: h, channels: 4 } })
    .png({ compressionLevel: 9, effort: 10 })
    .toBuffer();

  writeFileSync(outputPath, out);
  console.log('Wrote', outputPath);
  return frac;
}

function pickExports(folder) {
  const names = readdirSync(folder).filter((n) => n.endsWith('.png'));
  const lower = (n) => n.toLowerCase();
  const gold =
    names.find((n) => lower(n).includes('1st') && lower(n).includes('gold')) ??
    names.find((n) => lower(n).includes('gold') && !lower(n).includes('silver') && !lower(n).includes('bronze'));
  const silver =
    names.find((n) => lower(n).includes('silver') || lower(n).includes('2and3')) ?? names.find((n) => lower(n).includes('__3_'));
  const bronze =
    names.find((n) => lower(n).includes('bronze') || lower(n).includes('4and5')) ?? names.find((n) => lower(n).includes('__2_'));
  if (!gold || !silver || !bronze) {
    throw new Error(
      `Need gold, silver, bronze PNGs in ${folder}; found: ${names.join(', ') || '(none)'}`,
    );
  }
  return {
    gold: join(folder, gold),
    silver: join(folder, silver),
    bronze: join(folder, bronze),
  };
}

function argValue(flag) {
  const hit = process.argv.find((a) => a.startsWith(`${flag}=`));
  return hit ? hit.slice(flag.length + 1) : null;
}

async function main() {
  const onlySilver = argValue('--silver');
  if (onlySilver) {
    const sharp = await loadSharp();
    mkdirSync(OUT_DIR, { recursive: true });
    mkdirSync(WEB_DIR, { recursive: true });
    const outPath = join(OUT_DIR, 'summer-solstice-2026-silver.png');
    const silverFrac = await processOne(sharp, onlySilver, outPath, 'SILVER', 'dark-matte');
    copyFileSync(outPath, join(WEB_DIR, 'summer-solstice-2026-silver.png'));
    console.log('\nUpdate lib/pulseRingRasterAssets.ts if needed:');
    console.log(`  RASTER_SOLSTICE_2026_SILVER_INNER_OPENING_FRAC = ${silverFrac.toFixed(3)};`);
    return;
  }

  const folder =
    process.argv[2] ??
    join(
      root,
      '../.cursor/projects/c-Users-marco-CareWorth/assets',
    );
  const assetsAlt = join(
    'C:',
    'Users',
    'marco',
    '.cursor',
    'projects',
    'c-Users-marco-CareWorth',
    'assets',
  );
  const resolved = existsSync(folder) ? folder : assetsAlt;
  if (!existsSync(resolved)) {
    console.error('Usage: node scripts/process-june-2026-leaderboard-borders.mjs <folderWithGoldSilverBronzePngs>');
    process.exit(1);
  }
  const paths = pickExports(resolved);
  const sharp = await loadSharp();
  mkdirSync(OUT_DIR, { recursive: true });
  mkdirSync(WEB_DIR, { recursive: true });

  const goldFrac = await processOne(
    sharp,
    paths.gold,
    join(OUT_DIR, 'summer-solstice-2026-gold.png'),
    'GOLD',
  );
  const silverFrac = await processOne(
    sharp,
    paths.silver,
    join(OUT_DIR, 'summer-solstice-2026-silver.png'),
    'SILVER',
    'dark-matte',
  );
  const bronzeFrac = await processOne(
    sharp,
    paths.bronze,
    join(OUT_DIR, 'summer-solstice-2026-bronze.png'),
    'BRONZE',
  );

  for (const name of ['summer-solstice-2026-gold.png', 'summer-solstice-2026-silver.png', 'summer-solstice-2026-bronze.png']) {
    copyFileSync(join(OUT_DIR, name), join(WEB_DIR, name));
  }

  console.log('\nUpdate lib/pulseRingRasterAssets.ts if needed:');
  console.log(`  RASTER_SOLSTICE_2026_GOLD_INNER_OPENING_FRAC = ${goldFrac.toFixed(3)};`);
  console.log(`  RASTER_SOLSTICE_2026_SILVER_INNER_OPENING_FRAC = ${silverFrac.toFixed(3)};`);
  console.log(`  RASTER_SOLSTICE_2026_BRONZE_INNER_OPENING_FRAC = ${bronzeFrac.toFixed(3)};`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
