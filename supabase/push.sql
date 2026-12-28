-- Better-Me phone reminders. Run once in Supabase Dashboard > SQL Editor, after the send-reminders function is deployed.
-- Safe to run again. No keys to fill in: the function creates its own signing key, and it stays in this database.
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- One row per device that allowed notifications. The time and days come from the user's own planner settings.
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  tz text not null,
  last_sent text,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user on public.push_subscriptions(user_id);
create table if not exists public.push_config (
  id boolean primary key default true check (id),
  secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  vapid_public text,
  vapid_private jsonb
);
insert into public.push_config default values on conflict do nothing;

-- No policies: the app can only go through the functions below.
alter table public.push_subscriptions enable row level security;
alter table public.push_config enable row level security;
revoke all on public.push_subscriptions, public.push_config from anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions, public.push_config to service_role;

create or replace function public.push_public_key() returns text
language sql stable security definer set search_path = '' as $$
  select vapid_public from public.push_config
$$;

create or replace function public.save_push(p_endpoint text, p_p256dh text, p_auth text, p_tz text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 or length(p_p256dh) > 200 or length(p_auth) > 100 then raise exception 'invalid subscription'; end if;
  perform now() at time zone p_tz; -- raises if the time zone is unknown
  insert into public.push_subscriptions as s (endpoint, user_id, p256dh, auth, tz)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth, p_tz)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, tz = excluded.tz, user_id = excluded.user_id,
    last_sent = case when s.user_id = excluded.user_id then s.last_sent end;
  delete from public.push_subscriptions where user_id = auth.uid() and endpoint not in
    (select endpoint from public.push_subscriptions where user_id = auth.uid() order by (endpoint = p_endpoint) desc, created_at desc limit 10);
end $$;

create or replace function public.delete_push(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid()
$$;

-- Devices whose reminder time passed within the last 30 minutes, with something still unfinished today.
create or replace function public.due_reminders()
returns table (endpoint text, p256dh text, auth text, lang text, tasks_left int, mark text)
language sql stable security definer set search_path = '' as $$
  select * from (
    select s.endpoint, s.p256dh, s.auth, d.st ->> 'language',
      case when jsonb_typeof(d.payload -> 'tasks') = 'array' then (
        select count(*)::int from jsonb_array_elements(d.payload -> 'tasks') t
        -- Ticks from an earlier day do not count: the app reopens tasks when it is next used.
        where d.payload ->> 'taskDate' is distinct from d.today or (t ->> 'done') is distinct from 'true') else 0 end as tasks_left,
      d.today || ' ' || d.at as mark
    from (
      select sub.*, p.payload, p.payload -> 'settings' as st, l.t as local,
        to_char(l.t, 'YYYY-MM-DD') as today, p.payload -> 'settings' ->> 'reminderTime' as at
      from public.push_subscriptions sub
      join public.growth_profiles p on p.user_id = sub.user_id
      cross join lateral (select now() at time zone sub.tz as t) l
    ) d
    join public.push_subscriptions s on s.endpoint = d.endpoint
    where d.st ->> 'reminderEnabled' = 'true'
      and d.st -> 'reminderDays' @> to_jsonb(extract(dow from d.local)::int)
      and case when d.at ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
        then d.local >= (d.today || ' ' || d.at)::timestamp and d.local < (d.today || ' ' || d.at)::timestamp + interval '30 minutes' else false end
      and s.last_sent is distinct from d.today || ' ' || d.at
      and (
        case when jsonb_typeof(d.payload -> 'tasks') = 'array' then exists (
          select 1 from jsonb_array_elements(d.payload -> 'tasks') t
          where d.payload ->> 'taskDate' is distinct from d.today or (t ->> 'done') is distinct from 'true') else false end
        or case when jsonb_typeof(d.payload -> 'gratitude' -> d.today) = 'array' then jsonb_array_length(d.payload -> 'gratitude' -> d.today) < 5 else true end
      )
  ) due
$$;

-- If a push provider temporarily fails, release that device so the next cron minute can retry.
create or replace function public.release_reminders(p_endpoints text[])
returns void
language sql volatile security definer set search_path = '' as $$
  update public.push_subscriptions
  set last_sent = null
  where endpoint = any(coalesce(p_endpoints, array[]::text[]))
$$;

-- Marks each device before sending, so nobody is reminded twice.
create or replace function public.claim_reminders()
returns table (endpoint text, p256dh text, auth text, lang text, tasks_left int)
language sql volatile security definer set search_path = '' as $$
  update public.push_subscriptions s set last_sent = d.mark
  from public.due_reminders() d
  where s.endpoint = d.endpoint and s.last_sent is distinct from d.mark
  returning s.endpoint, s.p256dh, s.auth, d.lang, d.tasks_left
$$;

revoke all on function public.push_public_key(), public.save_push(text, text, text, text), public.delete_push(text), public.due_reminders(), public.claim_reminders(), public.release_reminders(text[]) from public, anon, authenticated;
grant execute on function public.push_public_key(), public.save_push(text, text, text, text), public.delete_push(text) to authenticated;
grant execute on function public.due_reminders(), public.claim_reminders(), public.release_reminders(text[]) to service_role;

-- Checks every minute; the function is only called when there is something to send (or its key is still missing).
do $better_me_cron$
begin
  if not exists (select 1 from cron.job where jobname = 'better-me-reminders') then
    perform cron.schedule('better-me-reminders', '* * * * *', $job$
      select net.http_post(
        url := 'https://opkwgrwpgrjawukmwmoh.supabase.co/functions/v1/send-reminders',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-reminder-secret', c.secret),
        body := '{}'::jsonb)
      from public.push_config c
      where c.vapid_public is null or exists (select 1 from public.due_reminders())
    $job$);
  end if;
end
$better_me_cron$;
