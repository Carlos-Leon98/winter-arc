-- Pentest finding (2026-12-20): sin backend propio, cualquier usuario podía
-- otorgarse a sí mismo cualquier trofeo insertando directamente en
-- `user_trophies` (RLS solo valida que la fila sea suya, nunca si de
-- verdad cumplió el requisito). Demostrado: me "gané" el trofeo Eclipse
-- sin haber completado ninguna misión.
--
-- Fix: la lógica de elegibilidad de cada trofeo (antes solo en
-- client/src/lib/trophies.ts) se replica aquí en SQL y se valida en un
-- trigger BEFORE INSERT — así ninguna llamada directa a la API, sin
-- pasar por la app, puede fabricar un trofeo no ganado.

create or replace function public.check_user_trophies_eligibility()
returns trigger language plpgsql as $$
declare
  eligible boolean := false;
begin
  if new.trophy_key = 'primer_paso' then
    eligible := exists (
      select 1 from public.missions where user_id = new.user_id and completed_at is not null
    );

  elsif new.trophy_key = 'semana_impecable' then
    eligible := exists (
      with arc as (select * from public.arcs where id = new.arc_id and user_id = new.user_id),
      weeks as (
        select date_trunc('week', d)::date as week_start, (date_trunc('week', d)::date + 6) as week_end
        from arc, generate_series(arc.start_date, arc.start_date + (arc.duration_days - 1), interval '1 day') as d
        group by 1, 2
      )
      select 1 from weeks w, arc a
      where w.week_start >= a.start_date and w.week_end <= a.end_date and w.week_end < current_date
        and (select count(*) from public.missions m where m.arc_id = a.id and m.mission_date between w.week_start and w.week_end) >= 3
        and (select count(*) from public.missions m where m.arc_id = a.id and m.mission_date between w.week_start and w.week_end and m.completed_at is not null)
            = (select count(*) from public.missions m where m.arc_id = a.id and m.mission_date between w.week_start and w.week_end)
    );

  elsif new.trophy_key = 'constancia' then
    eligible := coalesce((
      with arc as (select * from public.arcs where id = new.arc_id and user_id = new.user_id),
      weeks as (
        select date_trunc('week', d)::date as week_start, (date_trunc('week', d)::date + 6) as week_end
        from arc, generate_series(arc.start_date, arc.start_date + (arc.duration_days - 1), interval '1 day') as d
        group by 1, 2
      )
      select count(*) >= 3 from weeks w, arc a
      where w.week_start >= a.start_date and w.week_end <= a.end_date and w.week_end < current_date
        and exists (select 1 from public.missions m where m.arc_id = a.id and m.mission_date between w.week_start and w.week_end)
        and (
          select (count(*) filter (where m.completed_at is not null))::numeric / nullif(count(*), 0)
          from public.missions m where m.arc_id = a.id and m.mission_date between w.week_start and w.week_end
        ) >= 0.75
    ), false);

  elsif new.trophy_key = 'enfoque_total' then
    eligible := (
      select count(*) from public.lockin_sessions where user_id = new.user_id and status = 'completed'
    ) >= 5;

  elsif new.trophy_key = 'arco_cerrado' then
    eligible := exists (
      select 1 from public.arcs
      where id = new.arc_id and user_id = new.user_id and status = 'closed'
        and reflection is not null and length(trim(reflection)) > 0
    );

  elsif new.trophy_key = 'eclipse' then
    eligible := coalesce((
      select (count(*) filter (where m.completed_at is not null))::numeric / nullif(count(*), 0) >= 0.95
      from public.arcs a
      join public.missions m on m.arc_id = a.id
      where a.id = new.arc_id and a.user_id = new.user_id and a.status = 'closed'
    ), false);

  else
    eligible := false; -- clave de trofeo desconocida: nunca se permite
  end if;

  if not eligible then
    raise exception 'El usuario % no cumple los requisitos del trofeo %', new.user_id, new.trophy_key;
  end if;

  return new;
end;
$$;

create trigger user_trophies_check_eligibility before insert on public.user_trophies
  for each row execute function public.check_user_trophies_eligibility();
