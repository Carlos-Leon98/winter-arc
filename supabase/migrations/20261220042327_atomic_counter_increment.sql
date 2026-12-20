-- Bug real encontrado probando la UI: adjustCounterToday() hacía un
-- SELECT seguido de un UPDATE/INSERT separado desde el cliente. Dos
-- toques rápidos y consecutivos (+/+ muy seguidos) disparan ambas
-- peticiones casi en paralelo, ambas leen el mismo valor viejo, y la
-- segunda escritura pisa a la primera -- se pierde un incremento.
-- Confirmado en vivo: 3 clics rápidos subieron el contador de 0 a 1
-- en vez de a 3; con pausa entre clics, funcionaba bien (0->1->... ->3).
--
-- Fix: una función de Postgres que hace el incremento ATÓMICO en una
-- sola sentencia SQL (INSERT ... ON CONFLICT DO UPDATE), sin ida y
-- vuelta de lectura desde el cliente -- elimina la condición de carrera
-- sin importar cuán rápido se toque el botón.
create or replace function public.increment_counter_today(p_counter_id uuid, p_delta integer)
returns integer
language plpgsql
security invoker
as $$
declare
  result_value integer;
begin
  insert into public.counter_entries (counter_id, user_id, entry_date, value)
  values (p_counter_id, auth.uid(), current_date, greatest(0, p_delta))
  on conflict (counter_id, entry_date)
  do update set value = greatest(0, public.counter_entries.value + p_delta)
  returning value into result_value;

  return result_value;
end;
$$;
