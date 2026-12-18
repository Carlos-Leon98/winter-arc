/**
 * Lógica pura de las sesiones Lock-In — temporizador resistente a pausas,
 * recargas de página y salir a abrir Spotify. Nada de I/O aquí.
 *
 * Idea clave: en vez de "contar hacia atrás" con un intervalo que se pueda
 * perder, cada sesión guarda planned_end_at (cuando DEBERÍA terminar si
 * sigue activa) o remaining_seconds_at_pause (si está pausada). El tiempo
 * restante se recalcula siempre a partir de la hora actual, nunca se
 * acumula en memoria — así sobrevive un reload o volver de otra app.
 */

export interface LockinSessionLike {
  status: "active" | "paused" | "completed" | "cancelled";
  planned_minutes: number;
  planned_end_at: string; // ISO
  remaining_seconds_at_pause: number | null;
}

export function computeRemainingSeconds(session: LockinSessionLike, nowMs: number = Date.now()): number {
  if (session.status === "paused") {
    return Math.max(0, session.remaining_seconds_at_pause ?? 0);
  }
  if (session.status === "active") {
    const plannedEnd = new Date(session.planned_end_at).getTime();
    return Math.max(0, Math.round((plannedEnd - nowMs) / 1000));
  }
  return 0;
}

export function isExpired(session: LockinSessionLike, nowMs: number = Date.now()): boolean {
  return session.status === "active" && computeRemainingSeconds(session, nowMs) <= 0;
}

/** Minutos de enfoque reales si la sesión terminara AHORA (excluye el tiempo en pausa). */
export function focusMinutesIfFinishedNow(session: LockinSessionLike, nowMs: number = Date.now()): number {
  const remaining = computeRemainingSeconds(session, nowMs);
  const elapsedSeconds = session.planned_minutes * 60 - remaining;
  return Math.max(0, Math.round(elapsedSeconds / 60));
}

export function formatTimer(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export const DEFAULT_LOCKIN_PROFILES = [
  { name: "Estudio", duration_minutes: 45, spotify_link: null, sort_order: 0 },
  { name: "Trabajo profundo", duration_minutes: 50, spotify_link: null, sort_order: 1 },
  { name: "Entrenamiento", duration_minutes: 60, spotify_link: null, sort_order: 2 },
  { name: "Personalizado", duration_minutes: 25, spotify_link: null, sort_order: 3 },
];
