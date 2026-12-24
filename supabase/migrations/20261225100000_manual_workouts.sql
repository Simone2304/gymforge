-- Schede create a mano dall'utente (builder manuale): nuova origine 'manual'.
alter table public.workouts drop constraint if exists workouts_source_check;
alter table public.workouts
  add constraint workouts_source_check check (source in ('local', 'ai', 'manual'));
