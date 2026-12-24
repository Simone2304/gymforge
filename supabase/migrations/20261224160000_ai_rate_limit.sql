-- =============================================================================
-- GymForge · rate limiting delle richieste AI
-- Contatore per utente gestito SOLO dalla Edge Function (service_role).
-- Gli utenti non possono leggerlo, scriverlo né aggirarlo dal client.
-- =============================================================================

create table public.ai_requests (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('chat', 'generate')),
  created_at timestamptz not null default now()
);
create index ai_requests_user_created_idx on public.ai_requests (user_id, created_at desc);
create index ai_requests_created_idx on public.ai_requests (created_at);

alter table public.ai_requests enable row level security;
alter table public.ai_requests force row level security;
-- nessuna policy: per anon/authenticated la tabella è invisibile e non scrivibile
revoke all on public.ai_requests from anon, authenticated, public;

/**
 * Consuma una richiesta dalla quota dell'utente in modo atomico.
 * Restituisce le richieste rimaste nella finestra oraria del tipo richiesto,
 * oppure -1 (limite per tipo), -2 (limite giornaliero), -3 (limite globale).
 * Il lock per utente serializza richieste concorrenti: niente "corse" per superare il limite.
 */
create or replace function public.consume_ai_quota(
  p_user        uuid,
  p_kind        text,
  p_hourly      int,
  p_daily       int,
  p_global_hour int
) returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  used_kind   int;
  used_day    int;
  used_global int;
begin
  if p_user is null or p_kind not in ('chat', 'generate') then
    raise exception 'invalid arguments';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));

  select count(*) into used_kind from public.ai_requests
   where user_id = p_user and kind = p_kind and created_at > now() - interval '1 hour';
  if used_kind >= p_hourly then return -1; end if;

  select count(*) into used_day from public.ai_requests
   where user_id = p_user and created_at > now() - interval '1 day';
  if used_day >= p_daily then return -2; end if;

  select count(*) into used_global from public.ai_requests
   where created_at > now() - interval '1 hour';
  if used_global >= p_global_hour then return -3; end if;

  insert into public.ai_requests (user_id, kind) values (p_user, p_kind);

  -- pulizia occasionale delle righe vecchie
  if random() < 0.02 then
    delete from public.ai_requests where created_at < now() - interval '2 days';
  end if;

  return p_hourly - used_kind - 1;
end;
$$;

revoke all on function public.consume_ai_quota(uuid, text, int, int, int) from public, anon, authenticated;
grant execute on function public.consume_ai_quota(uuid, text, int, int, int) to service_role;
