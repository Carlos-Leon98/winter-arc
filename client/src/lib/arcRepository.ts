/**
 * Repositorio de datos de Winter Arc — una sola API usada por la UI,
 * que por debajo habla con localStorage (modo demo) o con Supabase
 * (modo real), según corresponda. La UI nunca sabe cuál de los dos es.
 */
import { supabase } from "./supabaseClient";
import { generateMissionDates } from "./missions";

const DEMO_KEY = "winterarc_demo_v1";

export interface DemoCommitmentInput {
  name: string;
  category: string;
  daysOfWeek: number[];
}

export interface CreateArcInput {
  startDate: string; // ISO
  durationDays: 30 | 60 | 90;
  commitments: DemoCommitmentInput[];
}

export interface DemoState {
  arcs: any[];
  commitments: any[];
  schedules: any[];
  missions: any[];
}

function loadDemoState(): DemoState {
  const raw = localStorage.getItem(DEMO_KEY);
  if (!raw) return { arcs: [], commitments: [], schedules: [], missions: [] };
  try {
    return JSON.parse(raw);
  } catch {
    return { arcs: [], commitments: [], schedules: [], missions: [] };
  }
}

function saveDemoState(state: DemoState) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(state));
}

function uid() {
  return crypto.randomUUID();
}

export function isDemoMode(): boolean {
  return localStorage.getItem("winterarc_mode") === "demo";
}

export function enterDemoMode() {
  localStorage.setItem("winterarc_mode", "demo");
}

export function exitDemoMode() {
  localStorage.removeItem("winterarc_mode");
}

/** Crea un arco completo: el arco, sus compromisos, el horario inicial y TODAS las misiones. */
export async function createArc(input: CreateArcInput) {
  if (isDemoMode()) {
    return createArcDemo(input);
  }
  return createArcReal(input);
}

function createArcDemo(input: CreateArcInput) {
  const state = loadDemoState();
  const arcId = uid();
  const arc = {
    id: arcId,
    start_date: input.startDate,
    duration_days: input.durationDays,
    status: "active",
    created_at: new Date().toISOString(),
  };
  state.arcs.push(arc);

  for (const c of input.commitments) {
    const commitmentId = uid();
    state.commitments.push({
      id: commitmentId,
      arc_id: arcId,
      name: c.name,
      category: c.category,
      created_at: new Date().toISOString(),
    });
    const scheduleId = uid();
    state.schedules.push({
      id: scheduleId,
      commitment_id: commitmentId,
      days_of_week: c.daysOfWeek,
      effective_from: input.startDate,
      effective_to: null,
    });
    const dates = generateMissionDates({
      arcStart: input.startDate,
      arcDurationDays: input.durationDays,
      effectiveFrom: input.startDate,
      effectiveTo: null,
      daysOfWeek: c.daysOfWeek,
    });
    for (const d of dates) {
      state.missions.push({
        id: uid(),
        arc_id: arcId,
        commitment_id: commitmentId,
        mission_date: d,
        completed_at: null,
      });
    }
  }

  saveDemoState(state);
  return arc;
}

async function createArcReal(input: CreateArcInput) {
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) throw new Error("No hay sesión activa.");
  const userId = userData.user.id;

  const { data: arc, error: arcErr } = await supabase
    .from("arcs")
    .insert({
      user_id: userId,
      start_date: input.startDate,
      duration_days: input.durationDays,
    })
    .select()
    .single();
  if (arcErr) throw arcErr;

  for (const c of input.commitments) {
    const { data: commitment, error: commitmentErr } = await supabase
      .from("commitments")
      .insert({ arc_id: arc.id, user_id: userId, name: c.name, category: c.category })
      .select()
      .single();
    if (commitmentErr) throw commitmentErr;

    const { data: schedule, error: scheduleErr } = await supabase
      .from("commitment_schedules")
      .insert({
        commitment_id: commitment.id,
        user_id: userId,
        days_of_week: c.daysOfWeek,
        effective_from: input.startDate,
        effective_to: null,
      })
      .select()
      .single();
    if (scheduleErr) throw scheduleErr;

    const dates = generateMissionDates({
      arcStart: input.startDate,
      arcDurationDays: input.durationDays,
      effectiveFrom: input.startDate,
      effectiveTo: null,
      daysOfWeek: c.daysOfWeek,
    });

    if (dates.length > 0) {
      const rows = dates.map((d) => ({
        arc_id: arc.id,
        commitment_id: commitment.id,
        user_id: userId,
        mission_date: d,
        schedule_version_id: schedule.id,
      }));
      const { error: missionsErr } = await supabase.from("missions").insert(rows);
      if (missionsErr) throw missionsErr;
    }
  }

  return arc;
}

export function getDemoState(): DemoState {
  return loadDemoState();
}

export interface ActiveArcBundle {
  arc: any;
  commitments: any[];
  missions: any[];
}

/** Trae el arco activo del usuario (demo o real) con sus compromisos y TODAS sus misiones. */
export async function getActiveArcBundle(): Promise<ActiveArcBundle | null> {
  if (isDemoMode()) return getActiveArcBundleDemo();
  return getActiveArcBundleReal();
}

function getActiveArcBundleDemo(): ActiveArcBundle | null {
  const state = loadDemoState();
  const arc = state.arcs.find((a) => a.status === "active");
  if (!arc) return null;
  const commitments = state.commitments.filter((c) => c.arc_id === arc.id);
  const missions = state.missions.filter((m) => m.arc_id === arc.id);
  return { arc, commitments, missions };
}

async function getActiveArcBundleReal(): Promise<ActiveArcBundle | null> {
  const { data: arc, error: arcErr } = await supabase
    .from("arcs")
    .select("*")
    .eq("status", "active")
    .maybeSingle();
  if (arcErr) throw arcErr;
  if (!arc) return null;

  const { data: commitments, error: commitmentsErr } = await supabase
    .from("commitments")
    .select("*")
    .eq("arc_id", arc.id);
  if (commitmentsErr) throw commitmentsErr;

  const { data: missions, error: missionsErr } = await supabase
    .from("missions")
    .select("*")
    .eq("arc_id", arc.id);
  if (missionsErr) throw missionsErr;

  return { arc, commitments: commitments ?? [], missions: missions ?? [] };
}

/** Completa o deshace una misión. Idempotente: repetir la misma acción no duplica nada. */
export async function setMissionCompleted(missionId: string, completed: boolean): Promise<void> {
  if (isDemoMode()) {
    const state = loadDemoState();
    const mission = state.missions.find((m) => m.id === missionId);
    if (mission) {
      mission.completed_at = completed ? new Date().toISOString() : null;
      saveDemoState(state);
    }
    return;
  }
  const { error } = await supabase
    .from("missions")
    .update({ completed_at: completed ? new Date().toISOString() : null })
    .eq("id", missionId);
  if (error) throw error;
}
