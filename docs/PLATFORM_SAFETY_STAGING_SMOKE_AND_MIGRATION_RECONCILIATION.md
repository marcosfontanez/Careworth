# Platform Safety — staging smoke test + migration reconciliation

Use this after pointing a **staging app build** at the linked Supabase project.

---

## 1. App smoke test checklist (manual)

Run each test with `platform_rate_limits_enabled = true` (default on staging).

### A. Comments

1. Post a normal comment on a post → should succeed.
2. Post the **same text** (e.g. `staging duplicate smoke test 2026`) on **4 different posts**.
3. On the 4th attempt expect: **“Try writing something a little different before posting again.”**
4. Confirm the comment button **leaves loading state** and you can try again.

### B. Pulse Board

1. Leave a normal user message on someone’s board → should succeed.
2. Repeat the **same normalized text** until blocked (4th duplicate within 7 days).
3. Expect duplicate friendly copy (same as comments duplicate).
4. As board owner: hide a message → still works.
5. Confirm **Weekly PulseVerse** system card still renders (not blocked by user duplicate rules).

### C. Creator gifts

1. Send one **small** creator gift (profile or post context).
2. Confirm success toast / UI completes (not stuck loading).
3. In Supabase SQL (after test):

```sql
-- Replace sender/creator ids from your test accounts
select cg.id, cg.sparks_spent, cg.diamonds_earned, cg.idempotency_key, cg.created_at
from creator_gifts cg
where cg.sender_user_id = '<sender-uuid>'
order by cg.created_at desc limit 5;

select id, wallet_type, transaction_type, direction, amount, idempotency_key
from wallet_transactions
where user_id = '<sender-uuid>' or creator_id = '<creator-uuid>'
order by created_at desc limit 10;
```

4. Retry the **same idempotency key** from app (if exposed) or repeat gift tap quickly → **no double debit**.
5. Confirm `platform_action_events` has `creator_gift_send` with `allowed = true`:

```sql
select * from platform_action_events
where action_key = 'creator_gift_send'
order by created_at desc limit 5;
```

### D. Normal actions (observe-only — should never block)

| Action | Expect |
|--------|--------|
| Follow / unfollow | Works; optional observe log |
| Like / unlike | Works |
| Create post | Works |
| Join Circle | Works |
| Circle thread + reply | Works |
| Submit report | Works; friendly message only if you spam reports |

After each, optional log check:

```sql
select action_key, allowed, metadata->>'observe_only', created_at
from platform_action_events
where user_id = '<your-uuid>'
order by created_at desc limit 20;
```

---

## 2. Rollback flag app test

In **Supabase → SQL Editor** (staging only):

```sql
update public.feature_flags
set enabled = false
where key = 'platform_rate_limits_enabled';
```

Then in the app:

- Post a comment (even duplicate spam text) → **must succeed**
- Pulse Board message → **must succeed**
- Creator gift → **must succeed**

Restore:

```sql
update public.feature_flags
set enabled = true
where key = 'platform_rate_limits_enabled';
```

---

## 3. Migration drift diagnosis (staging, as of audit)

| Range | Local `supabase/migrations/` | Remote `schema_migrations` | Schema on staging | Classification |
|-------|------------------------------|------------------------------|-------------------|----------------|
| **253–278** | **Missing** (copies in `migrations-parked/wip-253-278/`) | **Present** | **Present** (e.g. `audience_role`, `pulse_status_text`, `circle_weekly_prompts`) | Remote history + schema exist; local files missing → **restore local files only** |
| **305** | Present | **Missing** | **Present** (`shop_items.diamond_unlock_enabled`) | Schema applied; history missing → **`repair --status applied`** |
| **306** | Present | **Missing** | **Present** (`posts.post_sound_metadata`) | Same |
| **307** | Present | **Missing** | Likely present (constraint refresh) | Same |
| **308** | Present | **Missing** | **Present** (`get_sound_usage_count`) | Same |
| **309** | Present | **Missing** | Data-only (shop_items metadata) | Same |
| **310** | Present | **Missing** | **Present** (`pulse_board_weekly_templates`) | Same |
| **311** | Present | Present | **Present** | Synced |
| **312** | Present | Present | **Present** (`assert_platform_observed_limit`, gift fix) | Synced |
| **313** | Present | Present | **Present** (trust fail-open) | Synced |

**Why `npm run db:push` fails:** CLI sees remote versions **253–278** with no matching local files under `supabase/migrations/`.

**Do not** run `db:push` to “apply” 305–310 again — schema is already on staging; only history is missing.

---

## 4. Safe reconciliation plan (staging only)

### Step 1 — Restore local migration files 253–278

1. Copy every file from `supabase/migrations-parked/wip-253-278/` into `supabase/migrations/`.
2. Confirm filenames match remote versions (`253_…sql` through `278_…sql`).
3. **Do not re-run SQL** — remote already applied these changes.

```powershell
Copy-Item "supabase/migrations-parked/wip-253-278/*.sql" "supabase/migrations/"
```

### Step 2 — Repair history for 305–310 (schema already exists)

```powershell
npx supabase migration repair --status applied 305 306 307 308 309 310
```

Only do this **after** confirming schema probes above (or re-run `scripts/sql/verify-platform-rate-limits-311.sql` plus 305/310 checks).

### Step 3 — Verify CLI alignment

```powershell
npx supabase migration list
```

Expect **Local | Remote** filled for 253–313 with no remote-only gaps.

### Step 4 — Test push (dry run mindset)

```powershell
npx supabase db push
```

Should report **nothing pending** or only migrations **newer than 313**. If it tries to re-apply 253–310, **stop** and re-check history repair.

### Step 5 — Regenerate types

```powershell
npm run db:types
npx tsc --noEmit
```

---

## 5. Production — do not run yet

- Do **not** repair production history until staging reconciliation is verified.
- Do **not** enable new `soft_block` volume rules in production.
- Do **not** add production cron for `prune_platform_action_events` yet.
- Production rollout blocked until: (1) staging app smoke pass, (2) staging `db:push` clean, (3) explicit production migration runbook.

---

## 6. Post-smoke SQL verification

Run in Supabase SQL Editor after app tests:

```sql
-- Rate limit config
select enforcement_mode, count(*) from platform_rate_limit_rules where enabled group by 1;

-- Recent events for your test user
select action_key, allowed, metadata, blocked_reason, created_at
from platform_action_events
where user_id = '<your-uuid>'
order by created_at desc limit 30;

-- Gift trigger sanity (312): no BEFORE trigger on creator_gifts
select tgname from pg_trigger t
join pg_class c on c.oid = t.tgrelid
where c.relname = 'creator_gifts' and tgname like '%rate_limit%';
```

Expected: only `trg_platform_rate_limit_creator_gift_insert_after`.
