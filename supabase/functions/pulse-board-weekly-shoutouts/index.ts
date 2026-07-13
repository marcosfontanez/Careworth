// Deploy: npx supabase functions deploy pulse-board-weekly-shoutouts --no-verify-jwt
//
// Intended caller: Supabase Scheduled Function (cron) every Monday morning UTC,
// or manual POST for testing.
//
// Delivers one official PulseVerse system_weekly shoutout per eligible user per
// week via public.run_pulse_board_weekly_deliveries (service role RPC).
//
// Auth: x-cron-secret header (see _shared/circle-prompts/cronAuth.ts).
//
// Body (all optional):
//   {
//     "week_start_date": "YYYY-MM-DD",   // Monday; defaults to current ISO week (UTC)
//     "batch_size": 500,                 // max 1000 per RPC call
//     "campaign_key": "weekly_pulseverse",
//     "dry_run": false,
//     "max_batches": 200                 // safety cap per invocation
//   }

import { createClient } from "npm:@supabase/supabase-js@2";

import { edgeCorsHeaders } from "../_shared/edgeCors.ts";
import { getSupabaseSecretKey, getSupabaseUrl } from "../_shared/supabaseEnv.ts";
import { checkCronAuth } from "../_shared/circle-prompts/cronAuth.ts";

const corsHeaders = edgeCorsHeaders({
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
});

const DEFAULT_BATCH = 500;
const MAX_BATCH = 1000;
const MAX_BATCHES_PER_RUN = 200;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

type BatchResult = {
  week_start_date?: string;
  campaign_key?: string;
  users_considered?: number;
  delivered?: number;
  skipped_existing?: number;
  skipped_ineligible?: number;
  errors?: number;
  next_cursor?: string | null;
  dry_run?: boolean;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const auth = checkCronAuth(req);
  if (!auth.ok) return json({ error: auth.error }, auth.status);

  const supabaseUrl = getSupabaseUrl();
  const secretKey = getSupabaseSecretKey();
  if (!supabaseUrl || !secretKey) {
    return json({ error: "SUPABASE_URL or secret API key missing" }, 503);
  }

  let weekStart: string | null = null;
  let batchSize = DEFAULT_BATCH;
  let campaignKey = "weekly_pulseverse";
  let dryRun = false;
  let maxBatches = MAX_BATCHES_PER_RUN;

  try {
    const body = await req.json().catch(() => ({}));
    if (body && typeof body.week_start_date === "string" && body.week_start_date.trim()) {
      weekStart = body.week_start_date.trim();
    }
    if (typeof body.batch_size === "number" && body.batch_size > 0) {
      batchSize = Math.min(Math.floor(body.batch_size), MAX_BATCH);
    }
    if (typeof body.campaign_key === "string" && body.campaign_key.trim()) {
      campaignKey = body.campaign_key.trim();
    }
    if (body.dry_run === true) dryRun = true;
    if (typeof body.max_batches === "number" && body.max_batches > 0) {
      maxBatches = Math.min(Math.floor(body.max_batches), MAX_BATCHES_PER_RUN);
    }
  } catch {
    // defaults OK
  }

  const supabase = createClient(supabaseUrl, secretKey);

  let cursor: string | null = null;
  let batches = 0;
  const totals = {
    users_considered: 0,
    delivered: 0,
    skipped_existing: 0,
    skipped_ineligible: 0,
    errors: 0,
  };
  let resolvedWeek: string | null = weekStart;

  while (batches < maxBatches) {
    const { data, error } = await supabase.rpc("run_pulse_board_weekly_deliveries", {
      p_week_start: weekStart,
      p_batch_size: batchSize,
      p_after_user_id: cursor,
      p_campaign_key: campaignKey,
      p_dry_run: dryRun,
    });

    if (error) {
      return json({ ok: false, error: error.message, totals, batches_run: batches }, 500);
    }

    const batch = (data ?? {}) as BatchResult;
    if (!resolvedWeek && batch.week_start_date) {
      resolvedWeek = batch.week_start_date;
    }

    totals.users_considered += batch.users_considered ?? 0;
    totals.delivered += batch.delivered ?? 0;
    totals.skipped_existing += batch.skipped_existing ?? 0;
    totals.skipped_ineligible += batch.skipped_ineligible ?? 0;
    totals.errors += batch.errors ?? 0;

    batches += 1;
    cursor = batch.next_cursor ?? null;
    if (!cursor) break;
  }

  return json({
    ok: true,
    week_start_date: resolvedWeek,
    campaign_key: campaignKey,
    dry_run: dryRun,
    batches_run: batches,
    completed: cursor == null,
    next_cursor: cursor,
    ...totals,
  });
});
