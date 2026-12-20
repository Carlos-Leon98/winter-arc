-- Pentest finding (2026-12-20): RLS solo valida que una fila sea "tuya"
-- (user_id = auth.uid()), pero nunca valida que las referencias a arc_id /
-- commitment_id / mission_id apunten a un recurso que TAMBIÉN sea tuyo.
--
-- Demostrado con 2 usuarios reales contra Supabase local: user2 insertó una
-- fila en `missions` con user_id = user2 pero arc_id/commitment_id = de
-- user1, y la operación se aceptó sin error. Riesgo práctico hoy es bajo
-- (los UUID no son adivinables y la app no filtra IDs entre usuarios), pero
-- es una grieta real de integridad — cualquier función futura que confíe en
-- "todas las misiones de este arc_id son del dueño del arco" rompería, y
-- alguien que de algún modo aprenda un UUID ajeno podría usar esto para
-- bloquear fechas de misión ajenas vía el unique(commitment_id, mission_date).
--
-- Fix: triggers BEFORE INSERT/UPDATE que verifican la cadena de propiedad
-- completa, no solo la fila final.

create or replace function public.assert_arc_owner(p_arc_id uuid, p_user_id uuid)
returns void language plpgsql as $$
begin
  if not exists (select 1 from public.arcs where id = p_arc_id and user_id = p_user_id) then
    raise exception 'arc_id % no pertenece al usuario %', p_arc_id, p_user_id;
  end if;
end;
$$;

create or replace function public.assert_commitment_owner(p_commitment_id uuid, p_user_id uuid)
returns void language plpgsql as $$
begin
  if not exists (select 1 from public.commitments where id = p_commitment_id and user_id = p_user_id) then
    raise exception 'commitment_id % no pertenece al usuario %', p_commitment_id, p_user_id;
  end if;
end;
$$;

create or replace function public.assert_mission_owner(p_mission_id uuid, p_user_id uuid)
returns void language plpgsql as $$
begin
  if not exists (select 1 from public.missions where id = p_mission_id and user_id = p_user_id) then
    raise exception 'mission_id % no pertenece al usuario %', p_mission_id, p_user_id;
  end if;
end;
$$;

-- commitments.arc_id debe pertenecer al mismo usuario
create or replace function public.check_commitments_owner()
returns trigger language plpgsql as $$
begin
  perform public.assert_arc_owner(new.arc_id, new.user_id);
  return new;
end;
$$;
create trigger commitments_check_owner before insert or update on public.commitments
  for each row execute function public.check_commitments_owner();

-- commitment_schedules.commitment_id debe pertenecer al mismo usuario
create or replace function public.check_commitment_schedules_owner()
returns trigger language plpgsql as $$
begin
  perform public.assert_commitment_owner(new.commitment_id, new.user_id);
  return new;
end;
$$;
create trigger commitment_schedules_check_owner before insert or update on public.commitment_schedules
  for each row execute function public.check_commitment_schedules_owner();

-- missions.arc_id Y missions.commitment_id deben pertenecer al mismo usuario
create or replace function public.check_missions_owner()
returns trigger language plpgsql as $$
begin
  perform public.assert_arc_owner(new.arc_id, new.user_id);
  perform public.assert_commitment_owner(new.commitment_id, new.user_id);
  return new;
end;
$$;
create trigger missions_check_owner before insert or update on public.missions
  for each row execute function public.check_missions_owner();

-- weekly_notes.arc_id debe pertenecer al mismo usuario
create or replace function public.check_weekly_notes_owner()
returns trigger language plpgsql as $$
begin
  perform public.assert_arc_owner(new.arc_id, new.user_id);
  return new;
end;
$$;
create trigger weekly_notes_check_owner before insert or update on public.weekly_notes
  for each row execute function public.check_weekly_notes_owner();

-- lockin_sessions.arc_id y mission_id, cuando no son null, deben ser del mismo usuario
create or replace function public.check_lockin_sessions_owner()
returns trigger language plpgsql as $$
begin
  if new.arc_id is not null then
    perform public.assert_arc_owner(new.arc_id, new.user_id);
  end if;
  if new.mission_id is not null then
    perform public.assert_mission_owner(new.mission_id, new.user_id);
  end if;
  return new;
end;
$$;
create trigger lockin_sessions_check_owner before insert or update on public.lockin_sessions
  for each row execute function public.check_lockin_sessions_owner();

-- user_trophies.arc_id, cuando no es null, debe ser del mismo usuario
create or replace function public.check_user_trophies_owner()
returns trigger language plpgsql as $$
begin
  if new.arc_id is not null then
    perform public.assert_arc_owner(new.arc_id, new.user_id);
  end if;
  return new;
end;
$$;
create trigger user_trophies_check_owner before insert or update on public.user_trophies
  for each row execute function public.check_user_trophies_owner();
