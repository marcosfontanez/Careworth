# Platform safety rate limits (Phase 1)

Server-enforced rolling-window limits for social, Circle, Pulse Board, report, and gift actions. Configurable in Postgres without an app release. Most rules ship in **observe** mode first; only obvious duplicate spam uses **soft_block** on day one.

Migration: `supabase/migrations/311_platform_safety_rate_limits.sql`  
Hardening: `supabase/migrations/312_platform_safety_rate_limits_hardening.sql`  
Trust fix: `supabase/migrations/313_platform_safety_rate_limits_trust_fix.sql`

## Architecture

| Layer | Purpose |
| --- | --- |
| `platform_rate_limit_rules` | Config: action key, trust tier, window, max count, scope, enforcement mode |
| `platform_action_events` | Audit log for checks and successful actions |
| `user_trust_profiles` | Per-user trust tier / restriction state |
| `platform_cooldowns` | Reserved for explicit cooldowns (Phase 1 uses rolling windows) |
| `check_platform_rate_limit()` | Returns JSON: allowed, mode, message_key, retry_after_seconds, rule_id, trust_tier |
| `assert_platform_rate_limit()` | Raises `platform_rate_limit:<message_key>:<retry_seconds>` (errcode `22000`) when blocked |
| `log_platform_action_success()` | Records allowed=true events after successful actions |
| BEFORE/AFTER triggers | Enforce + log on direct table inserts under RLS |

Master switch: `feature_flags.platform_rate_limits_enabled` (default `true`).

Client mapper: `lib/platformRateLimit.ts` — maps server exceptions to friendly copy (never exposes numeric limits).

## Enforcement modes

| Mode | Behavior |
| --- | --- |
| `observe` | Action proceeds; over-limit attempts logged with `allowed=false` and `metadata.observe_only=true` |
| `soft_block` | Action rejected; event logged; client shows friendly cooldown message |
| `hard_block` | Same as soft_block (reserved for future stricter rollout) |

## Trust tiers

Resolved server-side by `resolve_user_trust_tier(user_id)` — clients cannot set tier.

Priority (Phase 1):

1. **`restricted`** — `user_trust_profiles.is_restricted` and `restricted_until` not expired
2. **`verified`** — manual tier in trust profile, or `profiles.is_verified`
3. **`trusted_creator`** — manual tier `trusted_creator` (and creator flag where applicable)
4. **`new`** — account age &lt; 7 days
5. **`normal`** — default

Staff can override tier via `user_trust_profiles` (staff RLS policy).

Rules may target a specific tier or **`all`** (applies to every tier).

## Actions protected (Phase 1)

### Integrated via DB triggers + logging

| Action key | Table / path | Client service |
| --- | --- | --- |
| `follow_create` | `follows` INSERT | `profilesService.toggleFollow` |
| `follow_delete` | `follows` DELETE | `profilesService.toggleFollow` |
| `comment_create` | `comments` INSERT | `commentsService.create` |
| `comment_duplicate` | `comments` INSERT (normalized text heuristic) | `commentsService.create` |
| `like_create` | `post_likes` INSERT | `postsService.toggleLike` |
| `report_create` | `reports` INSERT | `ReportModal` |
| `circle_join` | `community_members` INSERT | `communitiesService.toggleJoin` |
| `post_create` | `posts` INSERT | `postsService.create` |
| `circle_post_create` | `circle_threads` INSERT | `circleThreadsDb.createThread` |
| `circle_reply_create` | `circle_replies` INSERT | `circleThreadsDb.addReply` |
| `creator_gift_send` | `economy_send_creator_gift` RPC (before wallet debit) + `creator_gifts` AFTER log | `purchaseService.sendCreatorGift` |
| `creator_gift_same_creator` | `economy_send_creator_gift` RPC (before wallet debit) | `purchaseService.sendCreatorGift` |

**312 hardening:** Gift BEFORE trigger removed (was using wrong column names and ran after wallet debit). Duplicate spam uses `assert_platform_observed_limit`. Engine errors in triggers fail open via `_platform_rate_limit_try_assert`.

### Integrated via RPC assert

| Action key | RPC |
| --- | --- |
| `pulse_board_message_create` | `post_profile_board_shoutout` |
| `pulse_board_same_profile_message` | `post_profile_board_shoutout` |
| `pulse_board_duplicate_message` | `post_profile_board_shoutout` |

Pulse Board also keeps legacy **30s cooldown** and **link blocking** in the RPC.

## Default seeded limits

All windows are rolling. Tier **`all`** applies to every trust tier.

### Observe-only (logged, not blocked)

- **Follow** — new: 10/hr, 50/day; normal: 30/hr, 150/day; trusted_creator: 60/hr, 300/day
- **Unfollow** — new: 20/hr; normal: 50/hr; trusted: 100/hr
- **Likes** — 30/min, 300/hr, 2000/day; 50 per creator per 5 min
- **Comments** — new: 3/min, 30/hr, 100/day; normal: 8/min, 100/hr, 500/day
- **Posts** — new: 3/hr, 10/day; normal: 10/hr, 50/day
- **Circle join** — new: 10/day; normal: 30/day
- **Circle posts (threads)** — new: 2/hr, 10/day; normal: 10/hr, 50/day
- **Circle replies** — new: 5/hr; normal: 30/hr
- **Pulse Board** — 30 messages/day total; 3 per target profile/day
- **Reports** — 10/hr, 50/day
- **Creator gifts** — 5/min, 50/hr; 20/hr to same creator

### Soft-block (enforced on day one)

| Action key | Limit | Message key |
| --- | --- | --- |
| `comment_duplicate` | 3/day (after 3+ distinct posts with same normalized text in 24h triggers check) | `duplicate_content` |
| `pulse_board_duplicate_message` | 3/week (same normalized body) | `duplicate_content` |

## Client messages

Defined in `lib/platformRateLimit.ts` (`PLATFORM_RATE_LIMIT_MESSAGES`). Examples:

- Generic: “Slow down a little — you can try again soon.”
- Comments: “You're commenting pretty fast…”
- Follows: “You can follow more people later.”
- Pulse Board: “You've left a few messages already…”
- Reports: “Thanks for helping keep PulseVerse safe…”
- Gifts: “Gift activity is moving fast…”

Exact internal limits are never shown. No “bot detection” copy.

## Security / RLS

- `platform_rate_limit_rules`, `platform_action_events`, `platform_cooldowns`: **no** authenticated/anon access; service_role + staff read (rules/events).
- `user_trust_profiles`: users read own row; staff manage all.
- Clients cannot insert fake `allowed=true` events or edit rules.
- IP/device hashing hooks exist on `platform_action_events` columns but are **not populated** in Phase 1 (no invasive fingerprinting).

## How to tune limits

Run in Supabase SQL editor (staff/service role):

```sql
-- View rules for an action
select * from public.platform_rate_limit_rules
where action_key = 'comment_create'
order by trust_tier, window_seconds;

-- Enable soft-block for comment volume (example)
update public.platform_rate_limit_rules
set enforcement_mode = 'soft_block', updated_at = now()
where action_key = 'comment_create'
  and trust_tier = 'new'
  and window_seconds = 60;

-- Disable one rule
update public.platform_rate_limit_rules
set enabled = false, updated_at = now()
where id = '<rule-uuid>';

-- Global rollback
update public.feature_flags
set enabled = false
where key = 'platform_rate_limits_enabled';
```

Inspect a user’s recent events (staff):

```sql
select created_at, action_key, allowed, blocked_reason, metadata
from public.platform_action_events
where user_id = '<user-uuid>'
order by created_at desc
limit 100;
```

Dry-run check:

```sql
select public.check_platform_rate_limit(
  '<user-uuid>'::uuid,
  'comment_create',
  null, null, null, '{}'::jsonb
);
```

Verification script: `scripts/sql/verify-platform-rate-limits-311.sql`

## Retention

```sql
select public.prune_platform_action_events(90); -- service_role; keeps 30–90+ days
```

Not scheduled automatically in Phase 1. Run manually or wire to existing cron later.

## How to test

1. Apply migration 311 (`npm run db:push` or Supabase dashboard).
2. Run `scripts/sql/verify-platform-rate-limits-311.sql`.
3. Unit tests: `npx vitest run tests/platformRateLimit.test.ts`

### Manual scenarios

| Area | Steps |
| --- | --- |
| Follow | New account follows rapidly; in observe mode actions succeed; check `platform_action_events`. Flip rule to `soft_block` and confirm friendly message. |
| Comments | Rapid comments → observe logs; paste same text on 4+ posts → duplicate soft_block + friendly message. |
| Pulse Board | Normal message OK; 4+ duplicate bodies/week blocked; weekly system messages unaffected (`entry_type` system). |
| Circles | Thread + reply inserts logged; join limit observable in events. |
| Posts | Creator Studio publish still works; observe logs for `post_create`. |
| Reports | Submit report; excessive volume logged in observe mode. |
| Likes | Rapid likes logged; unlike not rate-limited. |
| Gifts | Normal gift succeeds; observe logs on `creator_gifts`; balances unchanged. |
| Trust | Account &lt;7d uses `new` rules; staff-set `restricted` uses restricted tier. |

## Rollback

1. `update feature_flags set enabled = false where key = 'platform_rate_limits_enabled';`
2. Or set all rules to `observe` / `enabled = false`.
3. Migration is additive; dropping triggers/tables is only needed for full removal.

## Known gaps / follow-up

| Gap | Notes |
| --- | --- |
| Circle **wall** posts | Use `posts` INSERT → `post_create`, not `circle_post_create`. Consider community-scoped rules later. |
| `circle_crosspost` | Not implemented; no cross-post counter yet. |
| Mentions / hashtags | Rules not seeded; caption/hashtag reuse observe-only TBD. |
| Live (create, chat, gifts) | No triggers yet; add when live tables stabilize. |
| Search / profile scrape | No server tracking yet. |
| Account create / login | Observe-only TBD at auth edge. |
| IP / device scope | Columns exist; population deferred. |
| `economy_send_creator_gift` | Gift limits run on `creator_gifts` INSERT trigger; verify idempotency path still inserts once. |
| Promo Sparks metadata | Log `promo` bucket in gift metadata when economy RPC exposes it. |
| Admin UI | Staff use SQL + `viewer_is_staff()` policies; dedicated panel TBD. |
| `platform_cooldowns` | Table created; unused in Phase 1. |
| Legacy client `lib/rateLimit.ts` | Pre-server UX only; not authoritative. |

## Rollout plan

1. Ship migration 311 with **observe** on volume rules.
2. Monitor `platform_action_events` for false positives (7–14 days).
3. Enable **soft_block** on high-confidence rules (duplicates first, then comment/follow volume).
4. Use **hard_block** only after validation.
