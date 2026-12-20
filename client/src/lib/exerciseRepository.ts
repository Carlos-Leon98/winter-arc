/**
 * Biblioteca de ejercicios (catálogo global, solo lectura) y rutinas
 * personales — siguen el mismo patrón demo/real que arcRepository.ts.
 */
import { supabase } from "./supabaseClient";
import { isDemoMode } from "./arcRepository";

export interface ExerciseLibraryItem {
  id: string;
  name: string;
  category: string;
  level: string | null;
  equipment: string | null;
  primary_muscles: string[];
  secondary_muscles: string[];
  instructions: string[];
  image_urls: string[];
}

export async function getExerciseCategories(): Promise<string[]> {
  const { data, error } = await supabase.from("exercise_library").select("category");
  if (error) throw error;
  return [...new Set((data ?? []).map((r) => r.category))].sort();
}

export async function searchExercises(params: { category?: string; search?: string }): Promise<ExerciseLibraryItem[]> {
  let query = supabase.from("exercise_library").select("*").order("name");
  if (params.category) query = query.eq("category", params.category);
  if (params.search) query = query.ilike("name", `%${params.search}%`);
  const { data, error } = await query.limit(100);
  if (error) throw error;
  return data ?? [];
}

const DEMO_ROUTINES_KEY = "winterarc_demo_routines_v1";

interface DemoRoutineState {
  routines: any[];
  routineExercises: any[];
}

function loadDemoRoutines(): DemoRoutineState {
  const raw = localStorage.getItem(DEMO_ROUTINES_KEY);
  const empty: DemoRoutineState = { routines: [], routineExercises: [] };
  if (!raw) return empty;
  try {
    return { ...empty, ...JSON.parse(raw) };
  } catch {
    return empty;
  }
}

function saveDemoRoutines(state: DemoRoutineState) {
  localStorage.setItem(DEMO_ROUTINES_KEY, JSON.stringify(state));
}

export interface RoutineExerciseInput {
  exerciseId: string;
  sets: number | null;
  reps: string | null;
  notes: string | null;
}

export async function getMyRoutines(): Promise<any[]> {
  if (isDemoMode()) {
    return loadDemoRoutines().routines;
  }
  const { data, error } = await supabase.from("routines").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function getRoutineExercises(routineId: string): Promise<any[]> {
  if (isDemoMode()) {
    const state = loadDemoRoutines();
    const rows = state.routineExercises.filter((re) => re.routine_id === routineId).sort((a, b) => a.sort_order - b.sort_order);
    const ids = [...new Set(rows.map((r) => r.exercise_id))];
    if (ids.length === 0) return rows;
    const { data } = await supabase.from("exercise_library").select("*").in("id", ids);
    const byId = new Map((data ?? []).map((e) => [e.id, e]));
    return rows.map((r) => ({ ...r, exercise_library: byId.get(r.exercise_id) }));
  }
  const { data, error } = await supabase
    .from("routine_exercises")
    .select("*, exercise_library(*)")
    .eq("routine_id", routineId)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function createRoutine(name: string, exercises: RoutineExerciseInput[]): Promise<any> {
  if (isDemoMode()) {
    const state = loadDemoRoutines();
    const routineId = crypto.randomUUID();
    const routine = { id: routineId, name, created_at: new Date().toISOString() };
    state.routines.push(routine);
    exercises.forEach((ex, i) => {
      state.routineExercises.push({
        id: crypto.randomUUID(),
        routine_id: routineId,
        exercise_id: ex.exerciseId,
        sort_order: i,
        sets: ex.sets,
        reps: ex.reps,
        notes: ex.notes,
      });
    });
    saveDemoRoutines(state);
    return routine;
  }

  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  const { data: routine, error: routineErr } = await supabase
    .from("routines")
    .insert({ user_id: userId, name })
    .select()
    .single();
  if (routineErr) throw routineErr;

  if (exercises.length > 0) {
    const rows = exercises.map((ex, i) => ({
      routine_id: routine.id,
      user_id: userId,
      exercise_id: ex.exerciseId,
      sort_order: i,
      sets: ex.sets,
      reps: ex.reps,
      notes: ex.notes,
    }));
    const { error: exErr } = await supabase.from("routine_exercises").insert(rows);
    if (exErr) throw exErr;
  }

  return routine;
}

export async function deleteRoutine(routineId: string): Promise<void> {
  if (isDemoMode()) {
    const state = loadDemoRoutines();
    state.routines = state.routines.filter((r) => r.id !== routineId);
    state.routineExercises = state.routineExercises.filter((re) => re.routine_id !== routineId);
    saveDemoRoutines(state);
    return;
  }
  const { error } = await supabase.from("routines").delete().eq("id", routineId);
  if (error) throw error;
}
