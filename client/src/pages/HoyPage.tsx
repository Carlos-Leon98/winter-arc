import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getActiveArcBundle, setMissionCompleted, startLockinSession, type ActiveArcBundle } from "../lib/arcRepository";
import { calculateArcProgress } from "../lib/ranks";
import { toISODate } from "../lib/missions";
import { getMyCounters, getTodayValues, adjustCounterToday, type Counter } from "../lib/counterRepository";
import { getTipOfTheDay, type Tip } from "../lib/tipsRepository";
import RankBadge from "../components/RankBadge";
import BottomNav from "../components/BottomNav";
import LockInStartModal from "../components/LockInStartModal";
import { useToast } from "../contexts/ToastContext";

function arcDayInfo(arc: any) {
  const start = new Date(arc.start_date + "T00:00:00");
  const today = new Date(toISODate(new Date()) + "T00:00:00");
  const dayOfArc = Math.floor((today.getTime() - start.getTime()) / 86400000) + 1;
  const daysRemaining = arc.duration_days - dayOfArc + 1;
  return { dayOfArc, daysRemaining: Math.max(0, daysRemaining) };
}

function TipOfTheDayCard({ tip, onSeeAll }: { tip: Tip | null; onSeeAll: () => void }) {
  if (!tip) return null;
  return (
    <section className="wa-tip-card">
      <div className="wa-tip-label">Consejo del día</div>
      <p className="wa-tip-text">{tip.text}</p>
      <button type="button" className="wa-btn wa-btn--ghost" onClick={onSeeAll}>
        Ver todos los consejos
      </button>
    </section>
  );
}

function CountersSection({
  counters,
  values,
  onAdjust,
  onManage,
}: {
  counters: Counter[];
  values: Record<string, number>;
  onAdjust: (id: string, delta: number) => void;
  onManage: () => void;
}) {
  return (
    <section className="wa-section">
      <h2 className="wa-section-title">Contadores de hoy</h2>
      {counters.length === 0 && <p className="wa-hint">Todavía no tienes contadores.</p>}
      {counters.map((c) => {
        const value = values[c.id] ?? 0;
        const overTarget = c.daily_target != null && value >= c.daily_target;
        return (
          <div key={c.id} className="wa-counter-card">
            <div className="wa-counter-info">
              <div className="wa-mission-name">{c.name}</div>
              <div className="wa-hint">
                {value} {c.unit ?? ""}
                {c.daily_target ? ` / ${c.daily_target}` : ""}
                {overTarget ? " ✓" : ""}
              </div>
            </div>
            <div className="wa-counter-controls">
              <button className="wa-btn wa-btn--ghost wa-counter-btn" onClick={() => onAdjust(c.id, -1)} disabled={value <= 0}>−</button>
              <button className="wa-btn wa-btn--primary wa-counter-btn" onClick={() => onAdjust(c.id, 1)}>+</button>
            </div>
          </div>
        );
      })}
      <button className="wa-btn wa-btn--ghost" onClick={onManage}>Gestionar contadores</button>
    </section>
  );
}

export default function HoyPage() {
  const navigate = useNavigate();
  const { show } = useToast();
  const [bundle, setBundle] = useState<ActiveArcBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [justCompletedId, setJustCompletedId] = useState<string | null>(null);
  const [lockinTarget, setLockinTarget] = useState<{ missionId: string | null } | null>(null);
  const [counters, setCounters] = useState<Counter[]>([]);
  const [counterValues, setCounterValues] = useState<Record<string, number>>({});
  const [tip, setTip] = useState<Tip | null>(null);
  const todayISO = toISODate(new Date());

  useEffect(() => {
    getTipOfTheDay().then(setTip).catch(() => setTip(null));
  }, []);

  async function loadCounters() {
    const [cs, vals] = await Promise.all([getMyCounters(), getTodayValues()]);
    setCounters(cs);
    setCounterValues(vals);
  }

  async function adjustCounter(counterId: string, delta: number) {
    const newValue = await adjustCounterToday(counterId, delta);
    setCounterValues((prev) => ({ ...prev, [counterId]: newValue }));
  }

  async function load() {
    setLoading(true);
    try {
      const b = await getActiveArcBundle();
      setBundle(b);
    } catch (err: any) {
      setError(err.message ?? "No se pudo cargar tu arco.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    loadCounters();
  }, []);

  const commitmentsById = useMemo(() => {
    const map = new Map<string, any>();
    for (const c of bundle?.commitments ?? []) map.set(c.id, c);
    return map;
  }, [bundle]);

  const todaysMissions = useMemo(
    () => (bundle?.missions ?? []).filter((m) => m.mission_date === todayISO),
    [bundle, todayISO]
  );

  const progress = useMemo(() => {
    const missions = bundle?.missions ?? [];
    const total = missions.length;
    const completed = missions.filter((m) => m.completed_at).length;
    return calculateArcProgress(total, completed);
  }, [bundle]);

  async function toggle(missionId: string, currentlyCompleted: boolean) {
    await setMissionCompleted(missionId, !currentlyCompleted);
    if (!currentlyCompleted) {
      setJustCompletedId(missionId);
      window.setTimeout(() => setJustCompletedId((id) => (id === missionId ? null : id)), 900);
    }
    await load();
    show(!currentlyCompleted ? "Misión registrada" : "Misión deshecha");
  }

  if (loading) return <div className="wa-screen wa-center">Cargando tu arco…</div>;

  if (error) {
    return (
      <div className="wa-screen wa-center">
        <div className="wa-panel"><p className="wa-error">{error}</p></div>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="wa-screen wa-screen--with-nav">
        <div className="wa-panel">
          <h1 className="wa-title">Sin arco activo</h1>
          <p className="wa-hint">Todavía no tienes un arco en curso.</p>
          <button className="wa-btn wa-btn--primary" onClick={() => navigate("/crear-arco")}>
            Crear mi arco
          </button>
          <TipOfTheDayCard tip={tip} onSeeAll={() => navigate("/consejos")} />
          <CountersSection
            counters={counters}
            values={counterValues}
            onAdjust={adjustCounter}
            onManage={() => navigate("/contadores")}
          />
        </div>
        <BottomNav />
      </div>
    );
  }

  const { dayOfArc, daysRemaining } = arcDayInfo(bundle.arc);

  return (
    <div className="wa-screen wa-screen--with-nav">
      <div className="wa-panel wa-panel--wide">
        <h1 className="wa-title">Hoy</h1>
        <p className="wa-subtitle">
          Día {dayOfArc} de {bundle.arc.duration_days} · {daysRemaining} días restantes
        </p>

        <section className="wa-rank-box">
          <RankBadge rank={progress.currentRank} size="lg" />
          <div>
            <div className="wa-rank-name">{progress.currentRank.name}</div>
            {progress.nextRank && (
              <div className="wa-hint">
                {progress.missionsToNextRank} misiones para {progress.nextRank.name}
              </div>
            )}
            <div
              className="wa-progress-bar"
              role="progressbar"
              aria-valuenow={Math.round(progress.percent)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="wa-progress-bar-fill" style={{ width: `${Math.min(100, progress.percent)}%` }} />
            </div>
          </div>
        </section>

        <TipOfTheDayCard tip={tip} onSeeAll={() => navigate("/consejos")} />

        <section className="wa-section">
          <h2 className="wa-section-title">Misiones de hoy</h2>
          {todaysMissions.length === 0 && (
            <p className="wa-hint">Hoy no tienes misiones programadas.</p>
          )}
          {todaysMissions.map((m) => {
            const commitment = commitmentsById.get(m.commitment_id);
            const completed = Boolean(m.completed_at);
            const justCompleted = justCompletedId === m.id;
            return (
              <div
                key={m.id}
                className={`wa-mission-card ${completed ? "wa-mission-card--done" : ""} ${justCompleted ? "wa-mission-card--pulse" : ""}`}
              >
                <button
                  className="wa-mission-toggle"
                  onClick={() => toggle(m.id, completed)}
                  aria-pressed={completed}
                  aria-label={completed ? `Deshacer ${commitment?.name}` : `Completar ${commitment?.name}`}
                >
                  {completed ? "✓" : ""}
                </button>
                <div className="wa-mission-info">
                  <div className="wa-mission-name">{commitment?.name ?? "Misión"}</div>
                  <div className="wa-hint">{commitment?.category}</div>
                </div>
                {commitment?.routine_id && (
                  <button
                    type="button"
                    className="wa-btn wa-btn--ghost wa-mission-routine-btn"
                    onClick={() => navigate(`/rutinas/${commitment.routine_id}`)}
                  >
                    Ver rutina
                  </button>
                )}
                {commitment?.recipe_id && (
                  <button
                    type="button"
                    className="wa-btn wa-btn--ghost wa-mission-routine-btn"
                    onClick={() => navigate(`/recetas/${commitment.recipe_id}`)}
                  >
                    Ver receta
                  </button>
                )}
                <button
                  className="wa-btn wa-btn--ghost wa-lockin-btn"
                  onClick={() => setLockinTarget({ missionId: m.id })}
                >
                  Iniciar Lock-In
                </button>
              </div>
            );
          })}
        </section>

        <button
          className="wa-btn wa-btn--ghost"
          onClick={() => setLockinTarget({ missionId: null })}
        >
          Iniciar sesión libre
        </button>

        <CountersSection
          counters={counters}
          values={counterValues}
          onAdjust={adjustCounter}
          onManage={() => navigate("/contadores")}
        />
      </div>

      {lockinTarget && (
        <LockInStartModal
          arcId={bundle.arc.id}
          missionId={lockinTarget.missionId}
          onClose={() => setLockinTarget(null)}
          onStarted={() => navigate("/lockin")}
        />
      )}

      <BottomNav />
    </div>
  );
}
