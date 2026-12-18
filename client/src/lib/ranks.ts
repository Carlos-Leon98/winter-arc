/**
 * Catálogo de rangos de Winter Arc + cálculo de progreso.
 *
 * Esta lógica es PURA (sin dependencias de Supabase ni del DOM) a propósito:
 * debe producir el mismo resultado en modo demo (datos locales) y en modo
 * real (datos de Supabase), así que vive una sola vez aquí y ambos modos la
 * reutilizan — nunca se duplica.
 *
 * Regla de negocio (confirmada por el spec de Carlos):
 *   - El porcentaje = misiones completadas / misiones totales programadas en el arco.
 *   - Cada arco empieza en Lodo. Si el arco tiene 0 misiones, se queda en Lodo.
 *   - Ejemplo de validación (spec, sección 10): con 60 misiones totales,
 *     Plata se alcanza con 21, Diamante con 36 y Eclipse con 57.
 */

export interface RankDefinition {
  order: number;
  name: string;
  thresholdPercent: number;
  emblem: string;
}

export const RANKS: RankDefinition[] = [
  { order: 1, name: "Lodo", thresholdPercent: 0, emblem: "🟤" },
  { order: 2, name: "Madera", thresholdPercent: 5, emblem: "🪵" },
  { order: 3, name: "Piedra", thresholdPercent: 10, emblem: "🪨" },
  { order: 4, name: "Carbón", thresholdPercent: 15, emblem: "⚫" },
  { order: 5, name: "Hierro", thresholdPercent: 20, emblem: "⚙️" },
  { order: 6, name: "Cobre", thresholdPercent: 25, emblem: "🟠" },
  { order: 7, name: "Bronce", thresholdPercent: 30, emblem: "🥉" },
  { order: 8, name: "Plata", thresholdPercent: 35, emblem: "🥈" },
  { order: 9, name: "Oro", thresholdPercent: 40, emblem: "🥇" },
  { order: 10, name: "Platino", thresholdPercent: 45, emblem: "💠" },
  { order: 11, name: "Esmeralda", thresholdPercent: 50, emblem: "💚" },
  { order: 12, name: "Zafiro", thresholdPercent: 55, emblem: "🔷" },
  { order: 13, name: "Diamante", thresholdPercent: 60, emblem: "💎" },
  { order: 14, name: "Obsidiana", thresholdPercent: 65, emblem: "🖤" },
  { order: 15, name: "Escarcha", thresholdPercent: 70, emblem: "❄️" },
  { order: 16, name: "Glaciar", thresholdPercent: 75, emblem: "🧊" },
  { order: 17, name: "Umbral", thresholdPercent: 80, emblem: "🌑" },
  { order: 18, name: "Sombra", thresholdPercent: 85, emblem: "🌘" },
  { order: 19, name: "Soberano", thresholdPercent: 90, emblem: "👑" },
  { order: 20, name: "Eclipse", thresholdPercent: 95, emblem: "⚫🟣" },
];

export interface ArcProgress {
  totalMissions: number;
  completedMissions: number;
  percent: number;
  currentRank: RankDefinition;
  nextRank: RankDefinition | null;
  missionsToNextRank: number | null;
}

/** Cuántas misiones completadas se necesitan para alcanzar un % dado, sobre un total. */
function missionsNeededForPercent(thresholdPercent: number, totalMissions: number): number {
  return Math.ceil((thresholdPercent / 100) * totalMissions);
}

/**
 * Calcula el rango actual y el progreso hacia el siguiente, dado el total de
 * misiones programadas y cuántas se completaron.
 *
 * Si no vas a acertar el "cuántas faltan" cuando el spec diga por ejemplo
 * "Plata · 3 misiones para Oro", revisa aquí primero antes de tocar la UI.
 */
export function calculateArcProgress(totalMissions: number, completedMissions: number): ArcProgress {
  if (totalMissions <= 0) {
    return {
      totalMissions: 0,
      completedMissions: 0,
      percent: 0,
      currentRank: RANKS[0],
      nextRank: RANKS[1] ?? null,
      missionsToNextRank: null,
    };
  }

  const percent = (completedMissions / totalMissions) * 100;

  let currentRank = RANKS[0];
  for (const rank of RANKS) {
    if (percent >= rank.thresholdPercent) {
      currentRank = rank;
    } else {
      break;
    }
  }

  const nextRank = RANKS[currentRank.order] ?? null; // RANKS está 0-indexado, order es 1-indexado => siguiente es RANKS[order]
  const missionsToNextRank = nextRank
    ? Math.max(0, missionsNeededForPercent(nextRank.thresholdPercent, totalMissions) - completedMissions)
    : null;

  return {
    totalMissions,
    completedMissions,
    percent,
    currentRank,
    nextRank,
    missionsToNextRank,
  };
}
