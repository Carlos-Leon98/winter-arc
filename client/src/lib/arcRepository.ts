/**
 * Repositorio de datos de Winter Arc — una sola API usada por la UI,
 * que por debajo habla con localStorage (modo demo) o con Supabase
 * (modo real), según corresponda. La UI nunca sabe cuál de los dos es.
 */
import { supabase } from "./supabaseClient";
import { generateMissionDates } from "./missions";
import { computeRemainingSeconds, focusMinutesIfFinishedNow, DEFAULT_LOCKIN_PROFILES } from "./lockin";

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
  lockinProfiles: any[];
  lockinSessions: any[];
}

function loadDemoState(): DemoState {
  const raw = localStorage.getItem(DEMO_KEY);
  const empty: DemoState = { arcs: [], commitments: [], schedules: [], missions: [], lockinProfiles: [], lockinSessions: [] };
  if (!raw) return empty;
  try {
    return { ...empty, ...JSON.parse(raw) };
  } catch {
    return empty;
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

// ============================= LOCK-IN =============================

/** Trae los 4 perfiles del usuario, creándolos con los valores por defecto si es la primera vez. */
export async function getLockinProfiles(): Promise<any[]> {
  if (isDemoMode()) {
    const state = loadDemoState();
    if (state.lockinProfiles.length === 0) {
      state.lockinProfiles = DEFAULT_LOCKIN_PROFILES.map((p) => ({ id: uid(), ...p }));
      saveDemoState(state);
    }
    return state.lockinProfiles;
  }

  const { data: existing, error: selErr } = await supabase.from("lockin_profiles").select("*").order("sort_order");
  if (selErr) throw selErr;
  if (existing && existing.length > 0) return existing;

  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  const rows = DEFAULT_LOCKIN_PROFILES.map((p) => ({ ...p, user_id: userId }));
  const { data: inserted, error: insErr } = await supabase.from("lockin_profiles").insert(rows).select();
  if (insErr) throw insErr;
  return inserted ?? [];
}

export async function updateLockinProfile(profileId: string, patch: { duration_minutes?: number; spotify_link?: string | null }): Promise<void> {
  if (isDemoMode()) {
    const state = loadDemoState();
    const profile = state.lockinProfiles.find((p) => p.id === profileId);
    if (profile) Object.assign(profile, patch);
    saveDemoState(state);
    return;
  }
  const { error } = await supabase.from("lockin_profiles").update(patch).eq("id", profileId);
  if (error) throw error;
}

/** Busca una sesión Lock-In activa o pausada sin terminar (para reconstruir el temporizador al recargar). */
export async function getOngoingLockinSession(): Promise<any | null> {
  if (isDemoMode()) {
    const state = loadDemoState();
    return state.lockinSessions.find((s) => s.status === "active" || s.status === "paused") ?? null;
  }
  const { data, error } = await supabase
    .from("lockin_sessions")
    .select("*")
    .in("status", ["active", "paused"])
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function startLockinSession(input: {
  arcId: string | null;
  missionId: string | null;
  profileName: string;
  durationMinutes: number;
  spotifyLink: string | null;
}): Promise<any> {
  const now = new Date();
  const plannedEnd = new Date(now.getTime() + input.durationMinutes * 60000);
  const base = {
    arc_id: input.arcId,
    mission_id: input.missionId,
    profile_name: input.profileName,
    planned_minutes: input.durationMinutes,
    spotify_link: input.spotifyLink,
    status: "active" as const,
    started_at: now.toISOString(),
    planned_end_at: plannedEnd.toISOString(),
    paused_at: null,
    remaining_seconds_at_pause: null,
    ended_at: null,
    focus_minutes: null,
    mission_marked_complete: false,
  };

  if (isDemoMode()) {
    const state = loadDemoState();
    const session = { id: uid(), ...base };
    state.lockinSessions.push(session);
    saveDemoState(state);
    return session;
  }

  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("lockin_sessions")
    .insert({ ...base, user_id: userData.user?.id })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function pauseLockinSession(sessionId: string): Promise<void> {
  const patchFn = (session: any) => {
    const remaining = computeRemainingSeconds(session);
    session.status = "paused";
    session.paused_at = new Date().toISOString();
    session.remaining_seconds_at_pause = remaining;
  };

  if (isDemoMode()) {
    const state = loadDemoState();
    const session = state.lockinSessions.find((s) => s.id === sessionId);
    if (session) patchFn(session);
    saveDemoState(state);
    return;
  }

  const { data: session, error: selErr } = await supabase.from("lockin_sessions").select("*").eq("id", sessionId).single();
  if (selErr) throw selErr;
  const remaining = computeRemainingSeconds(session);
  const { error } = await supabase
    .from("lockin_sessions")
    .update({ status: "paused", paused_at: new Date().toISOString(), remaining_seconds_at_pause: remaining })
    .eq("id", sessionId);
  if (error) throw error;
}

export async function resumeLockinSession(sessionId: string): Promise<void> {
  const resumeFn = (session: any) => {
    const remaining = session.remaining_seconds_at_pause ?? 0;
    session.status = "active";
    session.planned_end_at = new Date(Date.now() + remaining * 1000).toISOString();
    session.paused_at = null;
    session.remaining_seconds_at_pause = null;
  };

  if (isDemoMode()) {
    const state = loadDemoState();
    const session = state.lockinSessions.find((s) => s.id === sessionId);
    if (session) resumeFn(session);
    saveDemoState(state);
    return;
  }

  const { data: session, error: selErr } = await supabase.from("lockin_sessions").select("*").eq("id", sessionId).single();
  if (selErr) throw selErr;
  const remaining = session.remaining_seconds_at_pause ?? 0;
  const plannedEnd = new Date(Date.now() + remaining * 1000).toISOString();
  const { error } = await supabase
    .from("lockin_sessions")
    .update({ status: "active", planned_end_at: plannedEnd, paused_at: null, remaining_seconds_at_pause: null })
    .eq("id", sessionId);
  if (error) throw error;
}

/**
 * Termina la sesión y, si se confirma, marca la misión asociada como completada.
 * Idempotente: si la misión ya estaba completada, no se duplica el registro ni el XP.
 */
export async function finishLockinSession(sessionId: string, markMissionComplete: boolean): Promise<{ focusMinutes: number }> {
  if (isDemoMode()) {
    const state = loadDemoState();
    const session = state.lockinSessions.find((s) => s.id === sessionId);
    if (!session) return { focusMinutes: 0 };
    const focusMinutes = focusMinutesIfFinishedNow(session);
    session.status = "completed";
    session.ended_at = new Date().toISOString();
    session.focus_minutes = focusMinutes;
    if (markMissionComplete && session.mission_id && !session.mission_marked_complete) {
      session.mission_marked_complete = true;
      const mission = state.missions.find((m) => m.id === session.mission_id);
      if (mission && !mission.completed_at) mission.completed_at = new Date().toISOString();
    }
    saveDemoState(state);
    return { focusMinutes };
  }

  const { data: session, error: selErr } = await supabase.from("lockin_sessions").select("*").eq("id", sessionId).single();
  if (selErr) throw selErr;
  const focusMinutes = focusMinutesIfFinishedNow(session);

  const { error: updErr } = await supabase
    .from("lockin_sessions")
    .update({
      status: "completed",
      ended_at: new Date().toISOString(),
      focus_minutes: focusMinutes,
      mission_marked_complete: markMissionComplete && session.mission_id ? true : session.mission_marked_complete,
    })
    .eq("id", sessionId);
  if (updErr) throw updErr;

  if (markMissionComplete && session.mission_id && !session.mission_marked_complete) {
    await setMissionCompleted(session.mission_id, true);
  }

  return { focusMinutes };
}

export async function cancelLockinSession(sessionId: string): Promise<void> {
  if (isDemoMode()) {
    const state = loadDemoState();
    const session = state.lockinSessions.find((s) => s.id === sessionId);
    if (session) {
      session.status = "cancelled";
      session.ended_at = new Date().toISOString();
    }
    saveDemoState(state);
    return;
  }
  const { error } = await supabase
    .from("lockin_sessions")
    .update({ status: "cancelled", ended_at: new Date().toISOString() })
    .eq("id", sessionId);
  if (error) throw error;
}

/** Suma de minutos de enfoque (sesiones completadas) en una semana ISO [weekStart, weekEnd]. */
export async function getFocusMinutesInRange(startISO: string, endISO: string): Promise<number> {
  if (isDemoMode()) {
    const state = loadDemoState();
    return state.lockinSessions
      .filter((s) => s.status === "completed" && s.ended_at && s.ended_at.slice(0, 10) >= startISO && s.ended_at.slice(0, 10) <= endISO)
      .reduce((sum, s) => sum + (s.focus_minutes ?? 0), 0);
  }
  const { data, error } = await supabase
    .from("lockin_sessions")
    .select("focus_minutes, ended_at")
    .eq("status", "completed")
    .gte("ended_at", startISO)
    .lte("ended_at", endISO + "T23:59:59");
  if (error) throw error;
  return (data ?? []).reduce((sum, s) => sum + (s.focus_minutes ?? 0), 0);
}
