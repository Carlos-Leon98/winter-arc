/**
 * Mapea cada rango a una "familia visual" para el emblema, según el spec:
 *  - Rangos iniciales (Lodo..Hierro): siluetas simples, textura áspera.
 *  - Rangos medios (Cobre..Zafiro): acabado estándar, con metálico en Plata/Oro.
 *  - Diamante en adelante: acabados más elaborados; hielo en Escarcha/Glaciar.
 *  - Eclipse: disco oscuro con anillo violeta.
 */
import type { RankDefinition } from "./ranks";

export type RankVisualTier = "rough" | "metal-silver" | "metal-gold" | "standard" | "ice" | "eclipse";

export function rankVisualTier(rank: RankDefinition): RankVisualTier {
  if (rank.name === "Eclipse") return "eclipse";
  if (rank.name === "Escarcha" || rank.name === "Glaciar") return "ice";
  if (rank.name === "Plata") return "metal-silver";
  if (rank.name === "Oro") return "metal-gold";
  if (rank.order <= 5) return "rough";
  return "standard";
}
