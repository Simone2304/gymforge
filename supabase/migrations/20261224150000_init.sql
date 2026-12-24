-- =============================================================================
-- GymForge · schema iniziale
-- Principi:
--   * RLS abilitato e FORZATO su ogni tabella; ogni utente vede/modifica solo i propri record
--   * nessun privilegio per il ruolo `anon` (nemmeno in lettura)
--   * vincoli di integrità e limiti di dimensione lato DB (non ci si fida del client)
--   * chiave esterna composta (gym_id, user_id): impossibile agganciare dati alla palestra di un altro
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Utility: updated_at automatico
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 1 and 60),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Crea il profilo alla registrazione. SECURITY DEFINER con search_path vuoto:
-- gira con i privilegi del proprietario ma non può essere dirottata da oggetti con lo stesso nome.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- gyms
-- ---------------------------------------------------------------------------
create table public.gyms (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id) -- target della FK composta
);
create index gyms_user_id_idx on public.gyms (user_id);

-- ---------------------------------------------------------------------------
-- gym_equipment
-- ---------------------------------------------------------------------------
create table public.gym_equipment (
  gym_id       uuid not null,
  user_id      uuid not null default auth.uid(),
  equipment_id text not null check (equipment_id ~ '^[a-z0-9-]{1,120}$'),
  created_at   timestamptz not null default now(),
  primary key (gym_id, equipment_id),
  foreign key (gym_id, user_id) references public.gyms (id, user_id) on delete cascade
);
create index gym_equipment_user_id_idx on public.gym_equipment (user_id);

-- ---------------------------------------------------------------------------
-- workouts
-- ---------------------------------------------------------------------------
create table public.workouts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  gym_id     uuid,
  title      text not null check (char_length(btrim(title)) between 1 and 80),
  source     text not null default 'local' check (source in ('local', 'ai')),
  data       jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 65536),
  created_at timestamptz not null default now(),
  -- se la palestra viene eliminata la scheda resta, senza riferimento
  foreign key (gym_id, user_id) references public.gyms (id, user_id) on delete set null (gym_id)
);
create index workouts_user_created_idx on public.workouts (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Limiti per utente (anti-abuso del piano gratuito)
-- ---------------------------------------------------------------------------
create or replace function public.enforce_row_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  max_rows int := tg_argv[0]::int;
  scope    text := tg_argv[1];
  n        int;
begin
  if scope = 'user' then
    execute format('select count(*) from %I.%I where user_id = $1', tg_table_schema, tg_table_name)
      into n using new.user_id;
  else -- 'gym'
    execute format('select count(*) from %I.%I where gym_id = $1', tg_table_schema, tg_table_name)
      into n using new.gym_id;
  end if;
  if n >= max_rows then
    raise exception 'Limite raggiunto (% righe)', max_rows using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger gyms_limit before insert on public.gyms
  for each row execute function public.enforce_row_limit('10', 'user');
create trigger gym_equipment_limit before insert on public.gym_equipment
  for each row execute function public.enforce_row_limit('400', 'gym');
create trigger workouts_limit before insert on public.workouts
  for each row execute function public.enforce_row_limit('200', 'user');

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger gyms_updated_at before update on public.gyms
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Privilegi: niente per anon, solo CRUD per authenticated (poi filtrato dall'RLS)
-- ---------------------------------------------------------------------------
revoke all on public.profiles, public.gyms, public.gym_equipment, public.workouts from anon, public;
grant select, insert, update, delete on public.gyms, public.gym_equipment, public.workouts to authenticated;
grant select, update on public.profiles to authenticated; -- insert solo via trigger, delete via cascade
-- Le funzioni trigger non devono essere invocabili via API (Supabase concede EXECUTE ad anon per default)
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.enforce_row_limit() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- (select auth.uid()) viene valutato una volta per query invece che per riga
-- ---------------------------------------------------------------------------
alter table public.profiles      enable row level security;
alter table public.gyms          enable row level security;
alter table public.gym_equipment enable row level security;
alter table public.workouts      enable row level security;
alter table public.profiles      force row level security;
alter table public.gyms          force row level security;
alter table public.gym_equipment force row level security;
alter table public.workouts      force row level security;

-- profiles
create policy "profiles: select own" on public.profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "profiles: update own" on public.profiles
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- gyms
create policy "gyms: select own" on public.gyms
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "gyms: insert own" on public.gyms
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "gyms: update own" on public.gyms
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "gyms: delete own" on public.gyms
  for delete to authenticated using ((select auth.uid()) = user_id);

-- gym_equipment
create policy "gym_equipment: select own" on public.gym_equipment
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "gym_equipment: insert own" on public.gym_equipment
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "gym_equipment: update own" on public.gym_equipment
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "gym_equipment: delete own" on public.gym_equipment
  for delete to authenticated using ((select auth.uid()) = user_id);

-- workouts
create policy "workouts: select own" on public.workouts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "workouts: insert own" on public.workouts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "workouts: update own" on public.workouts
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "workouts: delete own" on public.workouts
  for delete to authenticated using ((select auth.uid()) = user_id);
