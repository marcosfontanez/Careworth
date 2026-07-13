-- July 2026 global Pulse top-5 prize borders (gold 1st · silver 2–3 · bronze 4–5).
-- Art: assets/images/pulse-rings/independence-day-2026-{gold,silver,bronze}.png
-- App: activeMonthlyLeaderboardRasterCollection() during July 2026 (local calendar).

insert into public.pulse_avatar_frames (
  slug,
  label,
  subtitle,
  prize_tier,
  month_start,
  ring_color,
  glow_color,
  ring_caption,
  sort_order
)
values
  (
    '2026-07-gold',
    'Independence Gold',
    'Global leaderboard · 1st place · July 2026',
    'gold',
    '2026-07-01',
    '#F5C518',
    '#DC2626',
    'July 2026 · Gold',
    1
  ),
  (
    '2026-07-silver',
    'Independence Silver',
    'Global leaderboard · 2nd & 3rd · July 2026',
    'silver',
    '2026-07-01',
    '#E2E8F0',
    '#2563EB',
    'July 2026 · Silver',
    2
  ),
  (
    '2026-07-bronze',
    'Independence Bronze',
    'Global leaderboard · 4th & 5th · July 2026',
    'bronze',
    '2026-07-01',
    '#D97706',
    '#B45309',
    'July 2026 · Bronze',
    3
  )
on conflict (slug) do update set
  label = excluded.label,
  subtitle = excluded.subtitle,
  prize_tier = excluded.prize_tier,
  month_start = excluded.month_start,
  ring_color = excluded.ring_color,
  glow_color = excluded.glow_color,
  ring_caption = excluded.ring_caption,
  sort_order = excluded.sort_order;
