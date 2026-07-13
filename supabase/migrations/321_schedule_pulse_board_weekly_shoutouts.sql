-- Migration 321: Schedule weekly Pulse Board system messages (Mon 14:00 UTC)
--
-- Invokes pulse-board-weekly-shoutouts via pg_cron + pg_net, using Vault secrets
-- already required for Circle weekly prompts:
--   project_url
--   circle_prompts_cron_secret  (same value as CIRCLE_PROMPTS_CRON_SECRET on Edge Functions)
--
-- Idempotent + fail-safe: skips scheduling if pg_cron/pg_net or Vault secrets are missing.

do $$
declare
  v_has_cron boolean;
  v_has_net boolean;
  v_has_url boolean;
  v_has_secret boolean;
begin
  begin
    create extension if not exists pg_net;
  exception when others then
    raise notice '[321] could not enable pg_net (%): pulse board weekly schedule skipped.', sqlerrm;
  end;

  select exists (select 1 from pg_extension where extname = 'pg_cron') into v_has_cron;
  select exists (select 1 from pg_extension where extname = 'pg_net') into v_has_net;

  if not v_has_cron or not v_has_net then
    raise notice '[321] pg_cron/pg_net not available — schedule pulse-board-weekly-shoutouts via Dashboard instead.';
    return;
  end if;

  select exists (select 1 from vault.secrets where name = 'project_url') into v_has_url;
  select exists (select 1 from vault.secrets where name = 'circle_prompts_cron_secret') into v_has_secret;

  if not v_has_url or not v_has_secret then
    raise notice '[321] Vault secrets project_url / circle_prompts_cron_secret missing — schedule skipped. Create them and re-run.';
    return;
  end if;

  perform cron.unschedule(jobid)
  from cron.job
  where jobname = 'pulse-board-weekly-shoutouts';

  perform cron.schedule(
    'pulse-board-weekly-shoutouts',
    '0 14 * * 1',
    $cron$
      select net.http_post(
        url := (
          select decrypted_secret from vault.decrypted_secrets where name = 'project_url' limit 1
        ) || '/functions/v1/pulse-board-weekly-shoutouts',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-cron-secret', (
            select decrypted_secret from vault.decrypted_secrets where name = 'circle_prompts_cron_secret' limit 1
          )
        ),
        body := '{"batch_size": 500}'::jsonb,
        timeout_milliseconds := 120000
      );
    $cron$
  );

  raise notice '[321] Scheduled pulse-board-weekly-shoutouts (Mon 14:00 UTC).';
end;
$$;
