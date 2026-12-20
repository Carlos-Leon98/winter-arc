-- Contadores libres del usuario (independientes del sistema de arcos/
-- misiones). Cada contador tiene un valor por día que se reinicia solo
-- al cambiar de fecha (no hay "reset" explícito: cada día es una fila
-- nueva en counter_entries, empezando en 0 si no existe aún).

create table public.counters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  unit text, -- ej. "vasos", "páginas"; opcional
  daily_target integer, -- meta diaria opcional, solo informativa
  archived_at timestamptz, -- soft-delete: se oculta pero conserva el historial
  created_at timestamptz not null default now()
);

create index counters_user_idx on public.counters (user_id);

create table public.counter_entries (
  id uuid primary key default gen_random_uuid(),
  counter_id uuid not null references public.counters(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  value integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (counter_id, entry_date)
);

create index counter_entries_user_date_idx on public.counter_entries (user_id, entry_date);

create trigger counter_entries_set_updated_at before update on public.counter_entries
  for each row execute function public.set_updated_at();

alter table public.counters enable row level security;
alter table public.counter_entries enable row level security;

create policy "own counters" on public.counters for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own counter_entries" on public.counter_entries for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Mismo patron de guardia de propiedad que el resto del esquema.
create or replace function public.check_counter_entries_owner()
returns trigger language plpgsql as $$
begin
  if not exists (select 1 from public.counters where id = new.counter_id and user_id = new.user_id) then
    raise exception 'counter_id % no pertenece al usuario %', new.counter_id, new.user_id;
  end if;
  return new;
end;
$$;
create trigger counter_entries_check_owner before insert or update on public.counter_entries
  for each row execute function public.check_counter_entries_owner();
