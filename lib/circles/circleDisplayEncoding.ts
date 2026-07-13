/**
 * Repairs UTF-8 mojibake in Circle copy and resolves icons when DB seed data
 * was saved with the wrong encoding (e.g. "ðŸ…" instead of 🐾).
 */

/** Canonical emoji for general-public circles seeded in migration 294. */
export const GENERAL_PUBLIC_CIRCLE_ICONS: Readonly<Record<string, string>> = {
  petverse: '🐾',
  'foodie-finds': '🍽️',
  'main-character-moments': '🎬',
  'the-drama-room': '🍵',
  'laugh-lab': '😂',
  'diy-home-glow': '🛠️',
  'fandom-lounge': '🌟',
  'creator-corner': '🎥',
  'travel-mode': '✈️',
  'money-moves': '💸',
  'cozy-corner': '☕',
  'glow-up-garage': '✨',
};

const DEFAULT_CIRCLE_ICON = '✦';

const MOJIBAKE_SEQUENCES: ReadonlyArray<readonly [string, string]> = [
  ['â€"', '—'],
  ['â€"', '—'],
  ['â€”', '—'],
  ['â€“', '–'],
  ['â€™', "'"],
  ['â€œ', '"'],
  ['â€\u009d', '"'],
  ['â€˜', "'"],
  ['â€¦', '…'],
];

/** True when a string likely came from UTF-8 bytes read as Latin-1. */
export function looksLikeCircleMojibake(value: string | null | undefined): boolean {
  const s = (value ?? '').trim();
  if (!s) return false;
  return /[âÃ]|ðŸ|ï¸|â€|â˜|âœ/.test(s);
}

/** Fix common punctuation mojibake in titles, welcome copy, rules, and prompts. */
export function repairCircleDisplayText(value: string | null | undefined): string {
  const raw = (value ?? '').trim();
  if (!raw) return '';

  let out = raw;
  for (const [bad, good] of MOJIBAKE_SEQUENCES) {
    out = out.split(bad).join(good);
  }
  return out;
}

function normalizeSlug(slug: string | undefined): string {
  return (slug ?? '').trim().toLowerCase();
}

/** Resolve a Circle icon emoji — never return garbled mojibake. */
export function resolveCircleIcon(
  slug: string | undefined,
  rawIcon: string | null | undefined,
): string {
  const key = normalizeSlug(slug);
  const icon = (rawIcon ?? '').trim();

  if (icon && !looksLikeCircleMojibake(icon)) {
    return icon;
  }

  const slugIcon = key ? GENERAL_PUBLIC_CIRCLE_ICONS[key] : undefined;
  if (slugIcon) return slugIcon;

  return DEFAULT_CIRCLE_ICON;
}
