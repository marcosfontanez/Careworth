# pulse-board-weekly-shoutouts

Delivers **one official PulseVerse `system_weekly` message** per eligible user per Monday week on their Pulse Board.

## Deploy

```bash
npx supabase functions deploy pulse-board-weekly-shoutouts --no-verify-jwt
```

Set env (Dashboard → Edge Functions → Secrets):

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEYS`)
- `CIRCLE_PROMPTS_CRON_SECRET` or `CRON_SECRET` or `DISPATCH_SCHEDULED_SECRET`

Apply migration **310** first (`supabase db push` or run SQL in dashboard).

## Manual test

CLI QA helper (dry run by default; uses `supabase db query --linked`, no app UI):

```bash
npm run qa:weekly-pulse -- --email you@example.com
npm run qa:weekly-pulse -- --user-id <uuid> --live --campaign weekly_pulseverse_qa
```

On production linked project, add `--allow-production`.

Edge function (batch cron path):

```bash
curl -X POST "https://<project-ref>.supabase.co/functions/v1/pulse-board-weekly-shoutouts" \
  -H "Content-Type: application/json" \
  -H "x-cron-secret: <your-cron-secret>" \
  -d '{"dry_run": true, "batch_size": 10}'
```

Dry run returns segment/template preview without writes.

Live delivery for one batch:

```bash
curl -X POST "..." \
  -H "x-cron-secret: ..." \
  -d '{"batch_size": 500}'
```

Re-run the same week — `skipped_existing` should increase, `delivered` should stay 0.

## Schedule (Supabase Dashboard or migration 321)

**Preferred:** migration **`321_schedule_pulse_board_weekly_shoutouts.sql`** registers
`pg_cron` job `pulse-board-weekly-shoutouts` (Mon **14:00 UTC**) using Vault secrets
`project_url` + `circle_prompts_cron_secret` (same as Circle weekly prompts).

**Manual fallback:** Edge Functions → pulse-board-weekly-shoutouts → Schedules → Create schedule

- Cron: `0 14 * * 1` (Monday 14:00 UTC ≈ 9:00 AM US Eastern during EST)
- HTTP method: POST
- Headers: `x-cron-secret: <same secret as env>`

## Templates

Edit rows in `public.pulse_board_weekly_templates` (service role / SQL). Placeholders:

- `{displayName}` — falls back to `there`
- `{firstName}` — falls back to display name / `there`
- `{communityName}` — falls back to `PulseVerse` when unset

No app release required for copy changes.

## User opt-out

`profiles.weekly_pulseverse_board_enabled = false` skips delivery (Customize My Pulse toggle).
