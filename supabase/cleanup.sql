-- Run every 15 minutes with pg_cron or a scheduled Edge Function.
-- Select the returned keys first and remove them through the Storage admin API,
-- then execute the delete. A service-role Edge Function can perform both steps.
create or replace function public.blinkdrop_expired_objects()
returns table(short_id text, storage_path text) language sql security definer set search_path=public as $$
  select short_id, storage_path from public.short_urls
  where storage_path is not null and (revoked_at is not null or (expires_at is not null and expires_at < now() - interval '1 hour') or (max_opens is not null and open_count >= max_opens and created_at < now() - interval '1 hour'));
$$;
-- After storage deletion succeeds:
-- delete from public.access_challenges where drop_id = $1;
-- delete from public.drop_passkeys where drop_id = $1;
-- delete from public.drop_invites where drop_id = $1;
-- delete from public.short_urls where short_id = $1 and storage_path = $2;
-- Optional pg_cron schedule (after recording/removing objects in an Edge Function):
-- select cron.schedule('blinkdrop-cleanup','*/15 * * * *',$$select public.blinkdrop_expired_objects();$$);
