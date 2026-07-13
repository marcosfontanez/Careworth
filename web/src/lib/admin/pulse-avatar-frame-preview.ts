/**
 * Static previews for admin catalog — matches mobile {@link resolvePulseRingRaster} / podium tiers.
 * Assets live under `web/public/pulse-rings/` (copied from repo `assets/images/pulse-rings/`).
 */
function webMonthlyLeaderboardCollection(): 'june-solstice' | 'july-independence' | 'legacy' {
  const d = new Date();
  if (d.getFullYear() === 2026 && d.getMonth() === 5) return 'june-solstice';
  if (d.getFullYear() === 2026 && d.getMonth() === 6) return 'july-independence';
  return 'legacy';
}

export function pulseAvatarFramePreviewPath(slug: string, prizeTier: string): string | null {
  const s = String(slug ?? "")
    .trim()
    .toLowerCase();
  const t = String(prizeTier ?? "")
    .trim()
    .toLowerCase();

  if (s === "pride-month-2026-border") return "/pulse-rings/pride-month-2026-border.png";
  if (s === "beta-tester-border") return "/pulse-rings/beta-tester-border.png";
  if (s === "mothers-day-2026-border") return "/pulse-rings/mothers-day-2026-border.png";
  if (s === "fathers-day-2026-border") return "/pulse-rings/fathers-day-2026-border.png";
  if (s === "july-4th-2026-border") return "/pulse-rings/july-4th-2026-border.png";
  if (s === "juneteenth-2026-border") return "/pulse-rings/juneteenth-2026-border.png";
  if (s === "emerald-renewal-may-2026-border") return "/pulse-rings/emerald-renewal-may-2026-border.png";

  if (s.startsWith("2026-07-")) {
    if (t === "gold") return "/pulse-rings/independence-day-2026-gold.png";
    if (t === "silver") return "/pulse-rings/independence-day-2026-silver.png";
    if (t === "bronze") return "/pulse-rings/independence-day-2026-bronze.png";
  }
  if (s.startsWith("2026-06-")) {
    if (t === "gold") return "/pulse-rings/summer-solstice-2026-gold.png";
    if (t === "silver") return "/pulse-rings/summer-solstice-2026-silver.png";
    if (t === "bronze") return "/pulse-rings/summer-solstice-2026-bronze.png";
  }

  const collection = webMonthlyLeaderboardCollection();
  if (t === "gold") {
    if (collection === "june-solstice") return "/pulse-rings/summer-solstice-2026-gold.png";
    if (collection === "july-independence") return "/pulse-rings/independence-day-2026-gold.png";
    return "/pulse-rings/podium-gold.png";
  }
  if (t === "silver") {
    if (collection === "june-solstice") return "/pulse-rings/summer-solstice-2026-silver.png";
    if (collection === "july-independence") return "/pulse-rings/independence-day-2026-silver.png";
    return "/pulse-rings/podium-silver.png";
  }
  if (t === "bronze") {
    if (collection === "june-solstice") return "/pulse-rings/summer-solstice-2026-bronze.png";
    if (collection === "july-independence") return "/pulse-rings/independence-day-2026-bronze.png";
    return "/pulse-rings/podium-bronze.png";
  }

  return null;
}
