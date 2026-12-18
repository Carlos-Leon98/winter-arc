import type { RankDefinition } from "../lib/ranks";
import { rankVisualTier } from "../lib/rankVisuals";

export default function RankBadge({ rank, size = "md" }: { rank: RankDefinition; size?: "sm" | "md" | "lg" }) {
  const tier = rankVisualTier(rank);
  return (
    <div className={`wa-badge wa-badge--${tier} wa-badge--${size}`} title={rank.name} aria-label={`Rango: ${rank.name}`}>
      <span className="wa-badge-emblem">{rank.emblem}</span>
    </div>
  );
}
