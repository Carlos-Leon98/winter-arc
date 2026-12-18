import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getActiveArcBundle,
  getClosedArcs,
  closeArc,
  checkOngoingTrophies,
  getUserTrophyKeys,
  getFocusMinutesInRange,
  type ActiveArcBundle,
} from "../lib/arcRepository";
import { calculateArcProgress, RANKS } from "../lib/ranks";
import { TROPHIES } from "../lib/trophies";
import { toISODate } from "../lib/missions";
import RankBadge from "../components/RankBadge";
import BottomNav from "../components/BottomNav";
import { useToast } from "../contexts/ToastContext";

export default function MiArcoPage() {
  const navigate = useNavigate();
  const { show } = useToast();
  const [bundle, setBundle] = useState<ActiveArcBundle | null>(null);
  const [closedArcs, setClosedArcs] = useState<any[]>([]);
  const [trophyKeys, setTrophyKeys] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [closing, setClosing] = useState(false);
  const [reflection, setReflection] = useState("");
  const [keptIds, setKeptIds] = useState<string[]>([]);
  const [showCloseForm, setShowCloseForm] = useState(false);

  const todayISO = toISODate(new Date());

  async function load() {
    setLoading(true);
    const b = await getActiveArcBundle();
    setBundle(b);
    if (b) {
      const newTrophies = await checkOngoingTrophies(b);
      newTrophies.forEach((key) => {
        const t = TROPHIES.find((x) => x.key === key);
        if (t) show(`Trofeo desbloqueado: ${t.name}`);
      });
    }
    setClosedArcs(await getClosedArcs());
    setTrophyKeys(await getUserTrophyKeys());
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const progress = useMemo(() => {
    if (!bundle) return null;
    const total = bundle.missions.length;
    const completed = bundle.missions.filter((m) => m.completed_at).length;
    return calculateArcProgress(total, completed);
  }, [bundle]);

  const perCommitmentResult = useMemo(() => {
    if (!bundle) return [];
    return bundle.commitments.map((c: any) => {
      const own = bundle.missions.filter((m) => m.commitment_id === c.id);
      const completed = own.filter((m) => m.completed_at).length;
      return { commitment: c, completed, total: own.length };
    });
  }, [bundle]);

  const daysIntoArc = useMemo(() => {
    if (!bundle) return 0;
    const start = new Date(bundle.arc.start_date + "T00:00:00");
    const today = new Date(todayISO + "T00:00:00");
    return Math.max(0, Math.floor((today.getTime() - start.getTime()) / 86400000) + 1);
  }, [bundle, todayISO]);

  const arcHasEndedNaturally = bundle ? todayISO > bundle.arc.end_date : false;

  async function openCloseForm() {
    if (!bundle) return;
    setKeptIds(bundle.commitments.map((c: any) => c.id));
    setShowCloseForm(true);
  }

  async function confirmClose() {
    if (!bundle || !progress) return;
    setClosing(true);
    try {
      const focusMinutes = await getFocusMinutesInRange("1970-01-01", "9999-12-31");
      await closeArc(bundle.arc.id, {
        finalRank: progress.currentRank.name,
        finalPercent: progress.percent,
        reflection,
        keptCommitmentIds: keptIds,
        closureSummary: {
          totalMissions: progress.totalMissions,
          completedMissions: progress.completedMissions,
          perCommitment: perCommitmentResult.map((r) => ({ name: r.commitment.name, completed: r.completed, total: r.total })),
          focusMinutes,
        },
      });
      show("Arco cerrado · " + progress.currentRank.name);
      setShowCloseForm(false);
      await load();
    } finally {
      setClosing(false);
    }
  }

  if (loading) return <div className="wa-screen wa-center">Cargando…</div>;

  if (!bundle) {
    return (
      <div className="wa-screen wa-screen--with-nav">
        <div className="wa-panel wa-panel--wide">
          <h1 className="wa-title">Mi arco</h1>
          {closedArcs.length === 0 ? (
            <p className="wa-hint">Todavía no tienes un arco en curso ni arcos cerrados.</p>
          ) : (
            <section className="wa-section">
              <h2 className="wa-section-title">Arcos cerrados</h2>
              {closedArcs.map((a) => (
                <div key={a.id} className="wa-commitment-card">
                  <div className="wa-mission-name">{a.start_date} a {a.end_date}</div>
                  <div className="wa-hint">Rango final: {a.final_rank} · {a.duration_days} días</div>
                  {a.reflection && <div className="wa-hint">"{a.reflection}"</div>}
                </div>
              ))}
            </section>
          )}
          <button className="wa-btn wa-btn--primary" onClick={() => navigate("/crear-arco")}>
            Crear mi arco
          </button>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="wa-screen wa-screen--with-nav">
      <div className="wa-panel wa-panel--wide">
        <h1 className="wa-title">Mi arco</h1>
        <p className="wa-subtitle">
          {bundle.arc.start_date} a {bundle.arc.end_date} · Día {daysIntoArc} de {bundle.arc.duration_days}
        </p>

        <section className="wa-section">
          <h2 className="wa-section-title">Hitos</h2>
          <p className="wa-hint">{progress?.completedMissions} de {progress?.totalMissions} misiones completadas</p>
          <p className="wa-hint">Rango actual: {progress?.currentRank.name} ({Math.round(progress?.percent ?? 0)}%)</p>
        </section>

        <section className="wa-section">
          <h2 className="wa-section-title">Compromisos activos</h2>
          {perCommitmentResult.map(({ commitment, completed, total }) => (
            <p key={commitment.id} className="wa-hint">{commitment.name}: {completed} de {total} completadas</p>
          ))}
        </section>

        <section className="wa-section">
          <h2 className="wa-section-title">Escalera de rangos</h2>
          <div className="wa-rank-ladder">
            {RANKS.map((r) => {
              const reached = (progress?.percent ?? 0) >= r.thresholdPercent;
              const isCurrent = progress?.currentRank.order === r.order;
              return (
                <div key={r.order} className={`wa-ladder-step ${reached ? "wa-ladder-step--reached" : ""} ${isCurrent ? "wa-ladder-step--current" : ""}`}>
                  <RankBadge rank={r} size="sm" />
                  <span className="wa-ladder-name">{r.name}</span>
                  <span className="wa-hint">{r.thresholdPercent}%</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="wa-section">
          <h2 className="wa-section-title">Vitrina de trofeos</h2>
          <div className="wa-trophy-grid">
            {TROPHIES.map((t) => {
              const unlocked = trophyKeys.has(t.key);
              return (
                <div key={t.key} className={`wa-trophy-card ${unlocked ? "wa-trophy-card--unlocked" : ""}`}>
                  <div className="wa-trophy-emblem">{unlocked ? "🏆" : "🔒"}</div>
                  <div className="wa-trophy-name">{t.name}</div>
                  <div className="wa-hint">{t.requirement}</div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="wa-section">
          <h2 className="wa-section-title">Cierre del arco</h2>
          {!arcHasEndedNaturally && (
            <p className="wa-hint">Tu arco natural termina el {bundle.arc.end_date}. Puedes esperar a que termine, o cerrarlo antes de tiempo si lo decides.</p>
          )}
          {!showCloseForm ? (
            <button className="wa-btn wa-btn--primary" onClick={openCloseForm}>
              {arcHasEndedNaturally ? "Cerrar arco" : "Cerrar arco anticipadamente"}
            </button>
          ) : (
            <div>
              <p className="wa-hint">Rango final: <strong>{progress?.currentRank.name}</strong> ({Math.round(progress?.percent ?? 0)}%)</p>
              <label className="wa-label">
                Reflexión final
                <textarea className="wa-input wa-textarea" value={reflection} onChange={(e) => setReflection(e.target.value)} placeholder="¿Qué aprendiste de este arco?" />
              </label>
              <p className="wa-hint">¿Qué hábitos quieres conservar?</p>
              {bundle.commitments.map((c: any) => (
                <label key={c.id} className="wa-keep-habit-row">
                  <input
                    type="checkbox"
                    checked={keptIds.includes(c.id)}
                    onChange={() => setKeptIds((prev) => (prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id]))}
                  />
                  {c.name}
                </label>
              ))}
              <button className="wa-btn wa-btn--primary" onClick={confirmClose} disabled={closing}>
                {closing ? "Cerrando…" : "Confirmar cierre"}
              </button>
              <button className="wa-btn wa-btn--ghost" onClick={() => setShowCloseForm(false)}>
                Cancelar
              </button>
            </div>
          )}
        </section>
      </div>
      <BottomNav />
    </div>
  );
}
