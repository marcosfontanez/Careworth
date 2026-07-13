/**
 * Manual QA — deliver one test Weekly Pulse board message via Supabase CLI.
 *
 * Uses `supabase db query --linked` (Management API login). No service role key
 * in this script and nothing runs in the mobile app.
 *
 * Usage:
 *   node scripts/deliver-test-weekly-pulse.mjs --user-id <uuid>              # dry run
 *   node scripts/deliver-test-weekly-pulse.mjs --user-id <uuid> --live       # write
 *   node scripts/deliver-test-weekly-pulse.mjs --email marcosfontanez@gmail.com --live
 *
 * Optional:
 *   --campaign weekly_pulseverse_qa   # separate idempotency bucket (default)
 *   --week 2026-06-22                 # Monday YYYY-MM-DD (default: current ISO week)
 *   --allow-production                # required when linked project ref is production
 *
 * Local only (no --linked):
 *   SMOKE_SUPABASE_URL=http://127.0.0.1:54321 node scripts/deliver-test-weekly-pulse.mjs ...
 */
import { execSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const PRODUCTION_REF = 'sakrlbmzmfvdywqgyqxh';
const DEFAULT_CAMPAIGN = 'weekly_pulseverse_qa';

function parseArgs(argv) {
  const out = {
    userId: null,
    email: null,
    live: false,
    campaign: DEFAULT_CAMPAIGN,
    week: null,
    allowProduction: false,
    local: Boolean(process.env.SMOKE_SUPABASE_URL?.includes('127.0.0.1')),
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--user-id') out.userId = argv[++i] ?? null;
    else if (a === '--email') out.email = argv[++i] ?? null;
    else if (a === '--live') out.live = true;
    else if (a === '--campaign') out.campaign = argv[++i] ?? DEFAULT_CAMPAIGN;
    else if (a === '--week') out.week = argv[++i] ?? null;
    else if (a === '--allow-production') out.allowProduction = true;
    else if (a === '--help' || a === '-h') out.help = true;
  }
  return out;
}

function runQuery(sql, { linked = true } = {}) {
  const flag = linked ? '--linked' : '--local';
  const raw = execSync(`npx supabase db query ${flag} -o json ${JSON.stringify(sql)}`, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const parsed = JSON.parse(raw);
  return parsed.rows ?? parsed;
}

function linkedProjectRef() {
  try {
    const raw = execSync('npx supabase projects list -o json', {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    const projects = JSON.parse(raw).projects ?? [];
    return projects.find((p) => p.linked)?.ref ?? null;
  } catch {
    return null;
  }
}

function resolveUserId(args) {
  if (args.userId?.trim()) return args.userId.trim();
  if (!args.email?.trim()) return null;
  const rows = runQuery(
    `select u.id from auth.users u where lower(u.email) = lower('${args.email.trim().replace(/'/g, "''")}') limit 1;`,
  );
  const id = rows[0]?.id;
  if (!id) throw new Error(`No auth user for email ${args.email}`);
  return String(id);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('See script header in scripts/deliver-test-weekly-pulse.mjs');
    process.exit(0);
  }

  const ref = linkedProjectRef();
  if (ref === PRODUCTION_REF && !args.allowProduction && !args.local) {
    console.error(
      'Linked project is production. Re-run with --allow-production if intentional,\n' +
        'or link staging first: npx supabase link --project-ref lcekwexncswbswvzbcfh',
    );
    process.exit(1);
  }

  const userId = resolveUserId(args);
  if (!userId) {
    console.error('Pass --user-id <uuid> or --email <address>');
    process.exit(1);
  }

  const weekExpr = args.week
    ? `'${args.week.replace(/'/g, "''")}'::date`
    : 'public.pulse_board_week_start_monday(now())';
  const campaign = args.campaign.replace(/'/g, "''");
  const dryRun = args.live ? 'false' : 'true';

  const sql = `select public.deliver_pulse_board_weekly_to_user('${userId}'::uuid, ${weekExpr}, '${campaign}', ${dryRun}) as result;`;
  const rows = runQuery(sql);
  const result = rows[0]?.result ?? rows[0];

  console.log(JSON.stringify({ linked_ref: ref, user_id: userId, campaign, live: args.live, result }, null, 2));

  const status = result?.status;
  if (status === 'error') process.exit(1);
  if (!args.live && status !== 'dry_run') process.exit(1);
  if (args.live && !['delivered', 'skipped_existing', 'skipped_ineligible'].includes(status)) {
    process.exit(1);
  }
}

main();
