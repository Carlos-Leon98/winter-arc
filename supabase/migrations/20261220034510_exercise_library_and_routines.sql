-- Biblioteca de ejercicios (catálogo global, compartido, SOLO LECTURA para
-- los usuarios) + rutinas personales que cada usuario arma a partir de ella.
--
-- Fuente de datos: free-exercise-db (yuhonas/free-exercise-db), dominio
-- público (Unlicense) para los datos. Las imágenes se enlazan directamente
-- desde raw.githubusercontent.com del repo original — NUNCA se copian a
-- este repo, porque su licencia de imagen es distinta a la de los datos
-- (ver README del dataset). Se seedean con scripts/seed-exercises.ts.

create table public.exercise_library (
  id text primary key, -- usa el id original del dataset (slug estable), no un uuid
  name text not null,
  category text not null,
  level text,
  equipment text,
  primary_muscles text[] not null default '{}',
  secondary_muscles text[] not null default '{}',
  instructions text[] not null default '{}',
  image_urls text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index exercise_library_category_idx on public.exercise_library (category);

alter table public.exercise_library enable row level security;
-- Catálogo compartido: cualquiera que pueda llamar a la API lo puede LEER,
-- nadie (ni autenticado) puede insertar/editar/borrar desde el cliente —
-- solo se actualiza vía el seed script con la service_role key (que ignora RLS).
create policy "exercise_library is publicly readable" on public.exercise_library
  for select using (true);

-- ============ RUTINAS (del usuario) ============
create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index routines_user_idx on public.routines (user_id);

create table public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references public.routines(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id text not null references public.exercise_library(id),
  sort_order smallint not null default 0,
  sets smallint,
  reps text, -- texto libre: "12", "8-10", "AMRAP", etc.
  notes text,
  created_at timestamptz not null default now()
);

create index routine_exercises_routine_idx on public.routine_exercises (routine_id);

-- Vincula opcionalmente un compromiso de categoría "ejercicio" a una rutina.
alter table public.commitments add column routine_id uuid references public.routines(id) on delete set null;

create trigger routines_set_updated_at before update on public.routines
  for each row execute function public.set_updated_at();

alter table public.routines enable row level security;
alter table public.routine_exercises enable row level security;

create policy "own routines" on public.routines for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own routine_exercises" on public.routine_exercises for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Mismo patron de guardia de propiedad que el resto del esquema: la fila
-- hija (routine_exercises) debe apuntar a una rutina que sea del MISMO usuario.
create or replace function public.check_routine_exercises_owner()
returns trigger language plpgsql as $$
begin
  if not exists (select 1 from public.routines where id = new.routine_id and user_id = new.user_id) then
    raise exception 'routine_id % no pertenece al usuario %', new.routine_id, new.user_id;
  end if;
  return new;
end;
$$;
create trigger routine_exercises_check_owner before insert or update on public.routine_exercises
  for each row execute function public.check_routine_exercises_owner();

-- Si commitments.routine_id se asigna, tambien debe ser una rutina del mismo usuario.
create or replace function public.check_commitments_routine_owner()
returns trigger language plpgsql as $$
begin
  if new.routine_id is not null then
    if not exists (select 1 from public.routines where id = new.routine_id and user_id = new.user_id) then
      raise exception 'routine_id % no pertenece al usuario %', new.routine_id, new.user_id;
    end if;
  end if;
  return new;
end;
$$;
create trigger commitments_check_routine_owner before insert or update on public.commitments
  for each row execute function public.check_commitments_routine_owner();
