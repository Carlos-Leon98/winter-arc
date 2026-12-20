/**
 * Contadores libres del usuario (independientes de arcos/misiones).
 * Mismo patrón demo/real que el resto del repositorio.
 */
import { supabase } from "./supabaseClient";
import { isDemoMode } from "./arcRepository";
import { toISODate } from "./missions";

export interface Counter {
  id: string;
  name: string;
  unit: string | null;
  daily_target: number | null;
  archived_at: string | null;
}

const DEMO_COUNTERS_KEY = "winterarc_demo_counters_v1";

interface DemoCountersState {
  counters: Counter[];
  entries: { id: string; counter_id: string; entry_date: string; value: number }[];
}

function loadDemo(): DemoCountersState {
  const raw = localStorage.getItem(DEMO_COUNTERS_KEY);
  const empty: DemoCountersState = { counters: [], entries: [] };
  if (!raw) return empty;
  try {
    return { ...empty, ...JSON.parse(raw) };
  } catch {
    return empty;
  }
}

function saveDemo(state: DemoCountersState) {
  localStorage.setItem(DEMO_COUNTERS_KEY, JSON.stringify(state));
}

function todayISO(): string {
  return toISODate(new Date());
}

export async function getMyCounters(): Promise<Counter[]> {
  if (isDemoMode()) {
    return loadDemo().counters.filter((c) => !c.archived_at);
  }
  const { data, error } = await supabase.from("counters").select("*").is("archived_at", null).order("created_at");
  if (error) throw error;
  return data ?? [];
}

export async function createCounter(name: string, unit: string | null, dailyTarget: number | null): Promise<Counter> {
  if (isDemoMode()) {
    const state = loadDemo();
    const counter: Counter = { id: crypto.randomUUID(), name, unit, daily_target: dailyTarget, archived_at: null };
    state.counters.push(counter);
    saveDemo(state);
    return counter;
  }
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("counters")
    .insert({ user_id: userData.user?.id, name, unit, daily_target: dailyTarget })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function archiveCounter(counterId: string): Promise<void> {
  if (isDemoMode()) {
    const state = loadDemo();
    const c = state.counters.find((x) => x.id === counterId);
    if (c) c.archived_at = new Date().toISOString();
    saveDemo(state);
    return;
  }
  const { error } = await supabase.from("counters").update({ archived_at: new Date().toISOString() }).eq("id", counterId);
  if (error) throw error;
}

/** Devuelve { counterId: valorDeHoy } para todos los contadores activos. */
export async function getTodayValues(): Promise<Record<string, number>> {
  const today = todayISO();
  if (isDemoMode()) {
    const state = loadDemo();
    const map: Record<string, number> = {};
    for (const e of state.entries) {
      if (e.entry_date === today) map[e.counter_id] = e.value;
    }
    return map;
  }
  const { data, error } = await supabase.from("counter_entries").select("counter_id, value").eq("entry_date", today);
  if (error) throw error;
  const map: Record<string, number> = {};
  for (const row of data ?? []) map[row.counter_id] = row.value;
  return map;
}

/** Suma `delta` (puede ser negativo) al valor de HOY de un contador; nunca baja de 0. */
export async function adjustCounterToday(counterId: string, delta: number): Promise<number> {
  const today = todayISO();
  if (isDemoMode()) {
    const state = loadDemo();
    let entry = state.entries.find((e) => e.counter_id === counterId && e.entry_date === today);
    if (!entry) {
      entry = { id: crypto.randomUUID(), counter_id: counterId, entry_date: today, value: 0 };
      state.entries.push(entry);
    }
    entry.value = Math.max(0, entry.value + delta);
    saveDemo(state);
    return entry.value;
  }

  // IMPORTANTE: el incremento se hace con una función SQL atómica
  // (increment_counter_today), NO con un SELECT seguido de un
  // UPDATE/INSERT separados desde el cliente. Esa versión anterior
  // tenía una condición de carrera real: dos toques rápidos del botón
  // +/− leían el mismo valor viejo y la segunda escritura pisaba a la
  // primera, perdiendo un incremento (confirmado probando la UI: 3
  // clics rápidos daban 1 en vez de 3). El RPC evita esto por completo.
  const { data, error } = await supabase.rpc("increment_counter_today", {
    p_counter_id: counterId,
    p_delta: delta,
  });
  if (error) throw error;
  return data as number;
}
