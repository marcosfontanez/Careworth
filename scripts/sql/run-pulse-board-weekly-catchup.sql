-- One-time catch-up: deliver this week's Pulse Board messages to all eligible users.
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
) as request_id;
