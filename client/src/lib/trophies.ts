/**
 * Catálogo fijo de los 6 trofeos (ver skill winter-arc-project: lista fija
 * del spec, se mantiene en código, no en una tabla de base de datos) y la
 * lógica PURA para evaluar cuáles se ganaron — sin I/O, para poder probarla
 * con datos de ejemplo antes de conectarla a la base de datos.
 */
import { splitArcIntoWeeks } from "./missions";

export interface TrophyDefinition {
  key: string;
  name: string;
  requirement: string;
}

export const TROPHIES: TrophyDefinition[] = [
  { key: "primer_paso", name: "Primer paso", requirement: "Completa tu primera misión." },
  { key: "semana_impecable", name: "Semana impecable", requirement: "Completa todas las misiones de una semana completa (lun-dom) ya terminada, con al menos 3 misiones." },
  { key: "constancia", name: "Constancia", requirement: "Completa al menos el 75% de tus misiones en 3 semanas terminadas del mismo arco." },
  { key: "enfoque_total", name: "Enfoque total", requirement: "Acumula 5 sesiones Lock-In finalizadas." },
  { key: "arco_cerrado", name: "Arco cerrado", requirement: "Cierra un arco y guarda tu reflexión final." },
  { key: "eclipse", name: "Eclipse", requirement: "Cierra un arco con al menos el 95% de sus misiones completadas." },
];

interface MissionLike {
  mission_date: string;
  completed_at: string | null;
}

/**
 * Evalúa los 4 trofeos que se pueden ganar DURANTE un arco activo (no los
 * 2 de cierre, esos se evalúan aparte en evaluateClosureTrophies).
 */
export function evaluateOngoingTrophies(
  missions: MissionLike[],
  arcStart: string,
  arcDurationDays: number,
  todayISO: string,
  totalCompletedLockinSessionsEver: number
): Set<string> {
  const earned = new Set<string>();

  if (missions.some((m) => m.completed_at)) earned.add("primer_paso");

  const weeks = splitArcIntoWeeks(arcStart, arcDurationDays);
  let fullWeeksAt75OrMore = 0;

  for (const week of weeks) {
    const isFullWeek = week.rangeStart === week.weekStart; // no se recortó el inicio
    const weekEndsOnSunday = new Date(week.rangeEnd + "T00:00:00").getDay() === 0; // domingo = no se recortó el final
    const alreadyEnded = week.rangeEnd < todayISO;
    if (!isFullWeek || !weekEndsOnSunday || !alreadyEnded) continue;

    const weekMissions = missions.filter((m) => m.mission_date >= week.rangeStart && m.mission_date <= week.rangeEnd);
    if (weekMissions.length === 0) continue;

    const completedCount = weekMissions.filter((m) => m.completed_at).length;
    const percent = (completedCount / weekMissions.length) * 100;

    if (weekMissions.length >= 3 && completedCount === weekMissions.length) {
      earned.add("semana_impecable");
    }
    if (percent >= 75) {
      fullWeeksAt75OrMore += 1;
    }
  }

  if (fullWeeksAt75OrMore >= 3) earned.add("constancia");
  if (totalCompletedLockinSessionsEver >= 5) earned.add("enfoque_total");

  return earned;
}

/** Los 2 trofeos que solo se evalúan al confirmar el cierre de un arco. */
export function evaluateClosureTrophies(finalPercent: number): Set<string> {
  const earned = new Set<string>(["arco_cerrado"]);
  if (finalPercent >= 95) earned.add("eclipse");
  return earned;
}
