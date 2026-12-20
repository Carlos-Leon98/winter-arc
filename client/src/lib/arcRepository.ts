/**
 * Repositorio de datos de Winter Arc — una sola API usada por la UI,
 * que por debajo habla con localStorage (modo demo) o con Supabase
 * (modo real), según corresponda. La UI nunca sabe cuál de los dos es.
 */
import { supabase } from "./supabaseClient";
import { generateMissionDates, addDays, toISODate, nextMondayFrom } from "./missions";
import { computeRemainingSeconds, focusMinutesIfFinishedNow, DEFAULT_LOCKIN_PROFILES } from "./lockin";
import { evaluateOngoingTrophies, evaluateClosureTrophies } from "./trophies";

const DEMO_KEY = "winterarc_demo_v1";

export interface DemoCommitmentInput {
  name: string;
  category: string;
  daysOfWeek: number[];
  routineId?: string | null;
  recipeId?: string | null;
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
  weeklyNotes: any[];
  trophies: any[];
}

function loadDemoState(): DemoState {
  const raw = localStorage.getItem(DEMO_KEY);
  const empty: DemoState = { arcs: [], commitments: [], schedules: [], missions: [], lockinProfiles: [], lockinSessions: [], weeklyNotes: [], trophies: [] };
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
    end_date: toISODate(addDays(new Date(input.startDate + "T00:00:00"), input.durationDays - 1)),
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
      routine_id: c.routineId ?? null,
      recipe_id: c.recipeId ?? null,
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
      .insert({ arc_id: arc.id, user_id: userId, name: c.name, category: c.category, routine_id: c.routineId ?? null, recipe_id: c.recipeId ?? null })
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

/** Cuántas sesiones Lock-In TERMINÓ el usuario (status completed) en un rango de fechas. */
export async function getCompletedLockinCountInRange(startISO: string, endISO: string): Promise<number> {
  if (isDemoMode()) {
    const state = loadDemoState();
    return state.lockinSessions.filter(
      (s) => s.status === "completed" && s.ended_at && s.ended_at.slice(0, 10) >= startISO && s.ended_at.slice(0, 10) <= endISO
    ).length;
  }
  const { count, error } = await supabase
    .from("lockin_sessions")
    .select("id", { count: "exact", head: true })
    .eq("status", "completed")
    .gte("ended_at", startISO)
    .lte("ended_at", endISO + "T23:59:59");
  if (error) throw error;
  return count ?? 0;
}

// ============================= NOTAS SEMANALES =============================

export async function getWeeklyNote(arcId: string, weekStart: string): Promise<string> {
  if (isDemoMode()) {
    const state = loadDemoState();
    const note = state.weeklyNotes.find((n) => n.arc_id === arcId && n.week_start_date === weekStart);
    return note?.note ?? "";
  }
  const { data, error } = await supabase
    .from("weekly_notes")
    .select("note")
    .eq("arc_id", arcId)
    .eq("week_start_date", weekStart)
    .maybeSingle();
  if (error) throw error;
  return data?.note ?? "";
}

export async function saveWeeklyNote(arcId: string, weekStart: string, note: string): Promise<void> {
  if (isDemoMode()) {
    const state = loadDemoState();
    const existing = state.weeklyNotes.find((n) => n.arc_id === arcId && n.week_start_date === weekStart);
    if (existing) {
      existing.note = note;
    } else {
      state.weeklyNotes.push({ id: uid(), arc_id: arcId, week_start_date: weekStart, note });
    }
    saveDemoState(state);
    return;
  }
  const { data: userData } = await supabase.auth.getUser();
  const { error } = await supabase
    .from("weekly_notes")
    .upsert(
      { arc_id: arcId, week_start_date: weekStart, note, user_id: userData.user?.id },
      { onConflict: "arc_id,week_start_date" }
    );
  if (error) throw error;
}

// ============================= CAMBIO DE HORARIO =============================

export interface ScheduleVersion {
  id: string;
  commitment_id: string;
  days_of_week: number[];
  effective_from: string;
  effective_to: string | null;
}

export async function getSchedulesForArc(arcId: string, commitmentIds: string[]): Promise<ScheduleVersion[]> {
  if (isDemoMode()) {
    const state = loadDemoState();
    return state.schedules.filter((s) => commitmentIds.includes(s.commitment_id));
  }
  if (commitmentIds.length === 0) return [];
  const { data, error } = await supabase.from("commitment_schedules").select("*").in("commitment_id", commitmentIds);
  if (error) throw error;
  return data ?? [];
}

/**
 * Cambia los días de un compromiso A PARTIR DEL PRÓXIMO LUNES, sin tocar el
 * historial ya generado: cierra la versión de horario vigente, crea una
 * nueva versión desde esa fecha, borra las misiones futuras (desde el
 * próximo lunes en adelante, ninguna puede estar completada porque son
 * futuras) y regenera las misiones futuras con el nuevo horario.
 */
export async function changeCommitmentDays(
  arcId: string,
  commitmentId: string,
  arcStart: string,
  arcDurationDays: number,
  newDaysOfWeek: number[]
): Promise<void> {
  const today = toISODate(new Date());
  const effectiveFrom = nextMondayFrom(today);
  const effectiveToForOld = toISODate(addDays(new Date(effectiveFrom + "T00:00:00"), -1));

  if (isDemoMode()) {
    const state = loadDemoState();
    const currentSchedule = state.schedules.find((s) => s.commitment_id === commitmentId && s.effective_to === null);
    if (currentSchedule) currentSchedule.effective_to = effectiveToForOld;

    const newSchedule = { id: uid(), commitment_id: commitmentId, days_of_week: newDaysOfWeek, effective_from: effectiveFrom, effective_to: null };
    state.schedules.push(newSchedule);

    // Borra misiones futuras (>= proximo lunes) de este compromiso y las regenera.
    state.missions = state.missions.filter((m) => !(m.commitment_id === commitmentId && m.mission_date >= effectiveFrom));
    const newDates = generateMissionDates({ arcStart, arcDurationDays, effectiveFrom, effectiveTo: null, daysOfWeek: newDaysOfWeek });
    for (const d of newDates) {
      state.missions.push({ id: uid(), arc_id: arcId, commitment_id: commitmentId, mission_date: d, completed_at: null, schedule_version_id: newSchedule.id });
    }
    saveDemoState(state);
    return;
  }

  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;

  const { data: currentSchedule, error: curErr } = await supabase
    .from("commitment_schedules")
    .select("*")
    .eq("commitment_id", commitmentId)
    .is("effective_to", null)
    .maybeSingle();
  if (curErr) throw curErr;

  if (currentSchedule) {
    const { error: closeErr } = await supabase
      .from("commitment_schedules")
      .update({ effective_to: effectiveToForOld })
      .eq("id", currentSchedule.id);
    if (closeErr) throw closeErr;
  }

  const { data: newSchedule, error: newErr } = await supabase
    .from("commitment_schedules")
    .insert({ commitment_id: commitmentId, user_id: userId, days_of_week: newDaysOfWeek, effective_from: effectiveFrom, effective_to: null })
    .select()
    .single();
  if (newErr) throw newErr;

  const { error: delErr } = await supabase
    .from("missions")
    .delete()
    .eq("commitment_id", commitmentId)
    .gte("mission_date", effectiveFrom);
  if (delErr) throw delErr;

  const newDates = generateMissionDates({ arcStart, arcDurationDays, effectiveFrom, effectiveTo: null, daysOfWeek: newDaysOfWeek });
  if (newDates.length > 0) {
    const rows = newDates.map((d) => ({
      arc_id: arcId,
      commitment_id: commitmentId,
      user_id: userId,
      mission_date: d,
      schedule_version_id: newSchedule.id,
    }));
    const { error: insErr } = await supabase.from("missions").insert(rows);
    if (insErr) throw insErr;
  }
}

// ============================= TROFEOS =============================

export async function getUserTrophyKeys(): Promise<Set<string>> {
  if (isDemoMode()) {
    const state = loadDemoState();
    return new Set(state.trophies.map((t) => t.trophy_key));
  }
  const { data, error } = await supabase.from("user_trophies").select("trophy_key");
  if (error) throw error;
  return new Set((data ?? []).map((t) => t.trophy_key));
}

async function awardTrophies(keys: Set<string>, arcId: string | null): Promise<string[]> {
  const already = await getUserTrophyKeys();
  const newOnes = [...keys].filter((k) => !already.has(k));
  if (newOnes.length === 0) return [];

  if (isDemoMode()) {
    const state = loadDemoState();
    for (const key of newOnes) {
      state.trophies.push({ id: uid(), trophy_key: key, arc_id: arcId, unlocked_at: new Date().toISOString() });
    }
    saveDemoState(state);
    return newOnes;
  }

  const { data: userData } = await supabase.auth.getUser();
  const rows = newOnes.map((key) => ({ trophy_key: key, arc_id: arcId, user_id: userData.user?.id }));
  // Inserción idempotente: la unique constraint (user_id, trophy_key) rechaza duplicados
  // si dos pestañas/recargas evalúan al mismo tiempo — ignoramos ese error puntual.
  const { error } = await supabase.from("user_trophies").insert(rows);
  if (error && !String(error.message).includes("duplicate")) throw error;
  return newOnes;
}

/** Revisa y otorga (una sola vez) los 4 trofeos que se pueden ganar mientras el arco está activo. */
export async function checkOngoingTrophies(bundle: ActiveArcBundle): Promise<string[]> {
  const totalLockinEver = await getCompletedLockinCountInRange("1970-01-01", "9999-12-31");
  const todayISO = toISODate(new Date());
  const earned = evaluateOngoingTrophies(bundle.missions, bundle.arc.start_date, bundle.arc.duration_days, todayISO, totalLockinEver);
  return awardTrophies(earned, bundle.arc.id);
}

// ============================= CIERRE DE ARCO =============================

export async function getClosedArcs(): Promise<any[]> {
  if (isDemoMode()) {
    const state = loadDemoState();
    return state.arcs.filter((a) => a.status === "closed").sort((a, b) => (b.closed_at ?? "").localeCompare(a.closed_at ?? ""));
  }
  const { data, error } = await supabase.from("arcs").select("*").eq("status", "closed").order("closed_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function closeArc(
  arcId: string,
  input: { finalRank: string; finalPercent: number; reflection: string; keptCommitmentIds: string[]; closureSummary: Record<string, unknown> }
): Promise<void> {
  const closedAt = new Date().toISOString();

  if (isDemoMode()) {
    const state = loadDemoState();
    const arc = state.arcs.find((a) => a.id === arcId);
    if (arc) {
      arc.status = "closed";
      arc.closed_at = closedAt;
      arc.final_rank = input.finalRank;
      arc.reflection = input.reflection;
      arc.kept_commitment_ids = input.keptCommitmentIds;
      arc.closure_summary = input.closureSummary;
    }
    saveDemoState(state);
  } else {
    const { error } = await supabase
      .from("arcs")
      .update({
        status: "closed",
        closed_at: closedAt,
        final_rank: input.finalRank,
        reflection: input.reflection,
        kept_commitment_ids: input.keptCommitmentIds,
        closure_summary: input.closureSummary,
      })
      .eq("id", arcId);
    if (error) throw error;
  }

  const earned = evaluateClosureTrophies(input.finalPercent);
  await awardTrophies(earned, arcId);
}
