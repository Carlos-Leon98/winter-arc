import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getActiveArcBundle, setMissionCompleted, type ActiveArcBundle } from "../lib/arcRepository";
import { calculateArcProgress } from "../lib/ranks";
import { addDays, toISODate } from "../lib/missions";

function arcDayInfo(arc: any) {
  const start = new Date(arc.start_date + "T00:00:00");
  const today = new Date(toISODate(new Date()) + "T00:00:00");
  const dayOfArc = Math.floor((today.getTime() - start.getTime()) / 86400000) + 1;
  const daysRemaining = arc.duration_days - dayOfArc + 1;
  return { dayOfArc, daysRemaining: Math.max(0, daysRemaining) };
}

export default function HoyPage() {
  const navigate = useNavigate();
  const [bundle, setBundle] = useState<ActiveArcBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const todayISO = toISODate(new Date());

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
    await load();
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
      <div className="wa-screen wa-center">
        <div className="wa-panel">
          <h1 className="wa-title">Sin arco activo</h1>
          <p className="wa-hint">Todavía no tienes un arco en curso.</p>
          <button className="wa-btn wa-btn--primary" onClick={() => navigate("/crear-arco")}>
            Crear mi arco
          </button>
        </div>
      </div>
    );
  }

  const { dayOfArc, daysRemaining } = arcDayInfo(bundle.arc);

  return (
    <div className="wa-screen">
      <div className="wa-panel wa-panel--wide">
        <h1 className="wa-title">Hoy</h1>
        <p className="wa-subtitle">
          Día {dayOfArc} de {bundle.arc.duration_days} · {daysRemaining} días restantes
        </p>

        <section className="wa-rank-box">
          <span className="wa-rank-emblem">{progress.currentRank.emblem}</span>
          <div>
            <div className="wa-rank-name">{progress.currentRank.name}</div>
            {progress.nextRank && (
              <div className="wa-hint">
                {progress.missionsToNextRank} misiones para {progress.nextRank.name}
              </div>
            )}
          </div>
        </section>

        <section className="wa-section">
          <h2 className="wa-section-title">Misiones de hoy</h2>
          {todaysMissions.length === 0 && (
            <p className="wa-hint">Hoy no tienes misiones programadas.</p>
          )}
          {todaysMissions.map((m) => {
            const commitment = commitmentsById.get(m.commitment_id);
            const completed = Boolean(m.completed_at);
            return (
              <div key={m.id} className={`wa-mission-card ${completed ? "wa-mission-card--done" : ""}`}>
                <button className="wa-mission-toggle" onClick={() => toggle(m.id, completed)}>
                  {completed ? "✓" : ""}
                </button>
                <div className="wa-mission-info">
                  <div className="wa-mission-name">{commitment?.name ?? "Misión"}</div>
                  <div className="wa-hint">{commitment?.category}</div>
                </div>
                <button className="wa-btn wa-btn--ghost wa-lockin-btn" disabled title="Lock-In llega en la siguiente fase">
                  Iniciar Lock-In
                </button>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
