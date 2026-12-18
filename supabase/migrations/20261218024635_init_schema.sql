-- Winter Arc — initial schema
-- Decisiones de diseño (ver README/PLAN.md para el detalle completo):
--  * Row Level Security activado en TODAS las tablas de usuario.
--  * user_id denormalizado en cada tabla hija para políticas RLS simples y rápidas
--    (evita subconsultas recursivas en cada policy).
--  * Las "misiones" se materializan como filas (no se calculan al vuelo) para poder
--    consultarlas, corregirlas y marcarlas como completadas/pendientes de forma
--    idempotente con una simple columna completed_at.
--  * Los horarios de compromisos son versionados (commitment_schedules) para poder
--    cambiar los días futuros sin alterar el historial ya generado.

create extension if not exists "pgcrypto";
create extension if not exists "btree_gist";

create type arc_status as enum ('active', 'closed');
create type lockin_status as enum ('active', 'paused', 'completed', 'cancelled');

-- ============ ARCOS ============
create table public.arcs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  start_date date not null,
  duration_days smallint not null check (duration_days in (30, 60, 90)),
  end_date date generated always as (start_date + (duration_days - 1)) stored,
  status arc_status not null default 'active',
  closed_at timestamptz,
  final_rank text,
  reflection text,
  kept_commitment_ids uuid[],
  closure_summary jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index arcs_user_idx on public.arcs (user_id);
-- Un usuario solo puede tener UN arco activo a la vez (regla de producto a confirmar con Carlos).
create unique index arcs_one_active_per_user on public.arcs (user_id) where status = 'active';

-- ============ COMPROMISOS (hasta 3 por arco) ============
create table public.commitments (
  id uuid primary key default gen_random_uuid(),
  arc_id uuid not null references public.arcs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null,
  created_at timestamptz not null default now()
);

create index commitments_arc_idx on public.commitments (arc_id);

-- ============ VERSIONES DE HORARIO POR COMPROMISO ============
-- days_of_week usa ISO: 1=lunes ... 7=domingo
create table public.commitment_schedules (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null references public.commitments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  days_of_week smallint[] not null,
  effective_from date not null,
  effective_to date,
  created_at timestamptz not null default now(),
  constraint commitment_schedules_valid_range check (effective_to is null or effective_to >= effective_from),
  constraint commitment_schedules_days_valid check (
    days_of_week <@ array[1,2,3,4,5,6,7]::smallint[] and array_length(days_of_week, 1) > 0
  ),
  exclude using gist (
    commitment_id with =,
    daterange(effective_from, coalesce(effective_to, 'infinity'::date), '[]') with &&
  )
);

create index commitment_schedules_commitment_idx on public.commitment_schedules (commitment_id);

-- ============ MISIONES (instancias materializadas por fecha) ============
create table public.missions (
  id uuid primary key default gen_random_uuid(),
  arc_id uuid not null references public.arcs(id) on delete cascade,
  commitment_id uuid not null references public.commitments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  mission_date date not null,
  schedule_version_id uuid references public.commitment_schedules(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (commitment_id, mission_date)
);

create index missions_arc_date_idx on public.missions (arc_id, mission_date);
create index missions_user_idx on public.missions (user_id);

-- ============ NOTAS SEMANALES (una por arco+semana) ============
create table public.weekly_notes (
  id uuid primary key default gen_random_uuid(),
  arc_id uuid not null references public.arcs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start_date date not null, -- siempre lunes
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (arc_id, week_start_date)
);

-- ============ PERFILES DE LOCK-IN (reutilizables entre arcos) ============
create table public.lockin_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  duration_minutes smallint not null check (duration_minutes > 0),
  spotify_link text,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============ SESIONES LOCK-IN ============
create table public.lockin_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  arc_id uuid references public.arcs(id) on delete set null,
  mission_id uuid references public.missions(id) on delete set null,
  profile_name text,
  planned_minutes smallint not null check (planned_minutes > 0),
  spotify_link text,
  status lockin_status not null default 'active',
  started_at timestamptz not null default now(),
  planned_end_at timestamptz not null,
  paused_at timestamptz,
  remaining_seconds_at_pause integer,
  ended_at timestamptz,
  focus_minutes smallint,
  mission_marked_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index lockin_sessions_user_idx on public.lockin_sessions (user_id);
create index lockin_sessions_arc_idx on public.lockin_sessions (arc_id);

-- ============ TROFEOS DESBLOQUEADOS (catálogo fijo vive en el frontend) ============
create table public.user_trophies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trophy_key text not null,
  arc_id uuid references public.arcs(id) on delete set null,
  unlocked_at timestamptz not null default now(),
  unique (user_id, trophy_key)
);

-- ============ updated_at automático ============
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger arcs_set_updated_at before update on public.arcs
  for each row execute function public.set_updated_at();
create trigger weekly_notes_set_updated_at before update on public.weekly_notes
  for each row execute function public.set_updated_at();
create trigger lockin_profiles_set_updated_at before update on public.lockin_profiles
  for each row execute function public.set_updated_at();
create trigger lockin_sessions_set_updated_at before update on public.lockin_sessions
  for each row execute function public.set_updated_at();

-- ============ ROW LEVEL SECURITY ============
alter table public.arcs enable row level security;
alter table public.commitments enable row level security;
alter table public.commitment_schedules enable row level security;
alter table public.missions enable row level security;
alter table public.weekly_notes enable row level security;
alter table public.lockin_profiles enable row level security;
alter table public.lockin_sessions enable row level security;
alter table public.user_trophies enable row level security;

create policy "own arcs" on public.arcs for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own commitments" on public.commitments for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own commitment_schedules" on public.commitment_schedules for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own missions" on public.missions for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own weekly_notes" on public.weekly_notes for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own lockin_profiles" on public.lockin_profiles for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own lockin_sessions" on public.lockin_sessions for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own user_trophies" on public.user_trophies for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
