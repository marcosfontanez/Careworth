/**
 * Theme pack My Pulse banner strips — export Android-safe JPEG (not mislabeled PNG).
 *
 *   npm run assets:premium-pack-banners
 *
 * Drop source art (any format) at:
 *   assets/images/premium-packs/retro-80s-banner.source.*
 *   assets/images/premium-packs/healthcare-horror-stories-banner.source.*
 */
import { readdirSync, writeFileSync } from 'fs';
import { loadSharp } from './load-sharp.mjs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const OUT_DIR = join(root, 'assets/images/premium-packs');

const BANNERS = [
  { slug: 'retro-80s-banner', width: 1024, height: 512 },
  { slug: 'healthcare-horror-stories-banner', width: 1024, height: 576 },
];

function findSource(slug) {
  const prefix = `${slug}.source.`;
  const hit = readdirSync(OUT_DIR).find((name) => name.startsWith(prefix));
  if (!hit) throw new Error(`Missing ${OUT_DIR}/${prefix}* — add source art first.`);
  return join(OUT_DIR, hit);
}

async function main() {
  const sharp = await loadSharp();
  for (const { slug, width, height } of BANNERS) {
    const src = findSource(slug);
    const out = join(OUT_DIR, `${slug}.jpg`);
    const buf = await sharp(src)
      .resize(width, height, { fit: 'cover', position: 'centre' })
      .jpeg({ quality: 88, mozjpeg: true })
      .toBuffer();
    writeFileSync(out, buf);
    console.log(`Wrote ${out} (${Math.round(buf.length / 1024)} KB)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
