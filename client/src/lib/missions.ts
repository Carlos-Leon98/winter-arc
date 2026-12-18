/**
 * Generación de fechas de misiones a partir de un horario de compromiso.
 *
 * Lógica pura (sin Supabase/DOM) — se usa igual en modo demo (local) y modo
 * real (Supabase), igual que ranks.ts. daysOfWeek usa ISO: 1=lunes..7=domingo.
 */

export function isoWeekday(date: Date): number {
  const js = date.getDay(); // 0=domingo..6=sabado
  return js === 0 ? 7 : js;
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

/** El lunes de la semana ISO a la que pertenece `date`. */
export function startOfIsoWeek(date: Date): Date {
  const weekday = isoWeekday(date);
  return addDays(date, -(weekday - 1));
}

/**
 * Genera las fechas (ISO, "YYYY-MM-DD") en las que debe aparecer una misión
 * para un compromiso, dado:
 *  - el rango total del arco (arcStart, arcDurationDays)
 *  - el rango de vigencia de ESTA versión de horario (effectiveFrom, effectiveTo|null)
 *  - los días de la semana en los que aplica (ISO 1..7)
 *
 * Se recorta automáticamente a la intersección con el arco y con la vigencia.
 */
export function generateMissionDates(params: {
  arcStart: string; // ISO date
  arcDurationDays: number;
  effectiveFrom: string; // ISO date
  effectiveTo: string | null; // ISO date o null = sin fin
  daysOfWeek: number[]; // ISO 1..7
}): string[] {
  const arcStartDate = new Date(params.arcStart + "T00:00:00");
  const arcEndDate = addDays(arcStartDate, params.arcDurationDays - 1);

  const effFrom = new Date(params.effectiveFrom + "T00:00:00");
  const effTo = params.effectiveTo ? new Date(params.effectiveTo + "T00:00:00") : arcEndDate;

  const rangeStart = effFrom > arcStartDate ? effFrom : arcStartDate;
  const rangeEnd = effTo < arcEndDate ? effTo : arcEndDate;

  if (rangeStart > rangeEnd) return [];

  const daysSet = new Set(params.daysOfWeek);
  const dates: string[] = [];
  let cursor = new Date(rangeStart);
  while (cursor <= rangeEnd) {
    if (daysSet.has(isoWeekday(cursor))) {
      dates.push(toISODate(cursor));
    }
    cursor = addDays(cursor, 1);
  }
  return dates;
}

/**
 * Divide el rango del arco en semanas ISO (lunes-domingo), recortando la
 * primera y última semana a los límites reales del arco — tal como pide el
 * spec: "En la primera y última semana, cuenta únicamente las fechas que
 * caen dentro del arco."
 */
export function splitArcIntoWeeks(arcStart: string, arcDurationDays: number): Array<{
  weekStart: string; // lunes ISO de esa semana (puede ser anterior al arco)
  rangeStart: string; // primer dia de esa semana QUE SI pertenece al arco
  rangeEnd: string; // ultimo dia de esa semana que pertenece al arco
}> {
  const arcStartDate = new Date(arcStart + "T00:00:00");
  const arcEndDate = addDays(arcStartDate, arcDurationDays - 1);

  const weeks: Array<{ weekStart: string; rangeStart: string; rangeEnd: string }> = [];
  let weekCursor = startOfIsoWeek(arcStartDate);

  while (weekCursor <= arcEndDate) {
    const weekEnd = addDays(weekCursor, 6);
    const rangeStart = weekCursor < arcStartDate ? arcStartDate : weekCursor;
    const rangeEnd = weekEnd > arcEndDate ? arcEndDate : weekEnd;
    weeks.push({
      weekStart: toISODate(weekCursor),
      rangeStart: toISODate(rangeStart),
      rangeEnd: toISODate(rangeEnd),
    });
    weekCursor = addDays(weekCursor, 7);
  }
  return weeks;
}

/** Todas las fechas ISO entre start y end (ambas incluidas). */
export function datesBetween(startISO: string, endISO: string): string[] {
  const start = new Date(startISO + "T00:00:00");
  const end = new Date(endISO + "T00:00:00");
  const dates: string[] = [];
  let cursor = new Date(start);
  while (cursor <= end) {
    dates.push(toISODate(cursor));
    cursor = addDays(cursor, 1);
  }
  return dates;
}

/**
 * El "próximo lunes" para cambiar un horario: si hoy ya es lunes, el cambio
 * aplica desde hoy mismo; si no, aplica desde el lunes de la semana siguiente
 * (nunca a mitad de la semana actual, para no alterar lo ya planeado).
 */
export function nextMondayFrom(todayISO: string): string {
  const today = new Date(todayISO + "T00:00:00");
  const weekday = isoWeekday(today);
  if (weekday === 1) return todayISO;
  return toISODate(addDays(startOfIsoWeek(today), 7));
}
