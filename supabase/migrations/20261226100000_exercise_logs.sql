-- Progressi: ogni riga è una serie eseguita (carico, ripetizioni o secondi).
-- Le righe non si modificano: si inseriscono o si eliminano (niente UPDATE, né privilegio né policy).

create table public.exercise_logs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- "x:<slug>" (libreria) o "m:<id macchina>" (catalogo)
  exercise_id   text not null check (exercise_id ~ '^(x|m):[a-z0-9-]{1,100}$'),
  exercise_name text not null check (char_length(btrim(exercise_name)) between 1 and 80 and exercise_name !~ '[[:cntrl:]<>]'),
  -- nessuna foreign key: la serie resta anche se la scheda viene eliminata (o non è ancora sincronizzata)
  workout_id    uuid,
  performed_at  timestamptz not null check (performed_at >= '2020-01-01' and performed_at <= now() + interval '1 day'),
  weight_kg     numeric(6, 2) check (weight_kg is null or weight_kg between 0 and 1000),
  reps          smallint check (reps is null or reps between 1 and 1000),
  duration_sec  smallint check (duration_sec is null or duration_sec between 1 and 3600),
  note          text check (note is null or (char_length(btrim(note)) between 1 and 120 and note !~ '[[:cntrl:]<>]')),
  created_at    timestamptz not null default now(),
  constraint exercise_logs_measure check (reps is not null or duration_sec is not null)
);
create index exercise_logs_user_performed_idx on public.exercise_logs (user_id, performed_at desc);
create index exercise_logs_user_exercise_idx on public.exercise_logs (user_id, exercise_id, performed_at desc);

-- Limite per utente (anti-abuso del piano gratuito)
create trigger exercise_logs_limit before insert on public.exercise_logs
  for each row execute function public.enforce_row_limit('5000', 'user');

-- Privilegi: niente per anon; per authenticated solo lettura, inserimento ed eliminazione
-- Supabase concede di default tutto ad anon e authenticated sulle nuove tabelle: si revoca e si concede il minimo
revoke all on public.exercise_logs from anon, authenticated, public;
grant select, insert, delete on public.exercise_logs to authenticated;

alter table public.exercise_logs enable row level security;
alter table public.exercise_logs force row level security;

create policy "exercise_logs: select own" on public.exercise_logs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "exercise_logs: insert own" on public.exercise_logs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "exercise_logs: delete own" on public.exercise_logs
  for delete to authenticated using ((select auth.uid()) = user_id);
