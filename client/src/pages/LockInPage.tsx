import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getOngoingLockinSession,
  pauseLockinSession,
  resumeLockinSession,
  finishLockinSession,
  cancelLockinSession,
} from "../lib/arcRepository";
import { computeRemainingSeconds, formatTimer, isExpired } from "../lib/lockin";
import { useToast } from "../contexts/ToastContext";

export default function LockInPage() {
  const navigate = useNavigate();
  const { show } = useToast();
  const [session, setSession] = useState<any | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<{ focusMinutes: number } | null>(null);
  const [askMission, setAskMission] = useState(false);
  const tickRef = useRef<number | null>(null);

  async function load() {
    const s = await getOngoingLockinSession();
    setSession(s);
    if (s) setRemaining(computeRemainingSeconds(s));
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  // Al volver de Spotify / desbloquear el teléfono / recargar, la pestaña se vuelve visible
  // de nuevo: recalculamos el tiempo restante desde cero, nunca confiamos en lo que había en memoria.
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === "visible") load();
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  useEffect(() => {
    if (!session || session.status !== "active") {
      if (tickRef.current) window.clearInterval(tickRef.current);
      return;
    }
    tickRef.current = window.setInterval(() => {
      const r = computeRemainingSeconds(session);
      setRemaining(r);
      if (isExpired(session)) {
        window.clearInterval(tickRef.current!);
        setAskMission(Boolean(session.mission_id));
        if (!session.mission_id) handleFinish(false);
      }
    }, 1000);
    return () => {
      if (tickRef.current) window.clearInterval(tickRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  async function handlePause() {
    await pauseLockinSession(session.id);
    await load();
  }

  async function handleResume() {
    await resumeLockinSession(session.id);
    await load();
  }

  async function handleFinish(markMission: boolean) {
    const result = await finishLockinSession(session.id, markMission);
    setSummary(result);
    setAskMission(false);
    show("Lock-In finalizado");
  }

  function handleCancel() {
    cancelLockinSession(session.id).then(() => navigate("/hoy"));
  }

  function openSpotify() {
    if (session?.spotify_link) {
      window.open(session.spotify_link, "_blank", "noopener,noreferrer");
    }
  }

  if (loading) return <div className="wa-screen wa-center">Cargando…</div>;

  if (summary) {
    return (
      <div className="wa-screen wa-center">
        <div className="wa-panel">
          <h1 className="wa-title">Lock-In finalizado</h1>
          <p className="wa-subtitle">Ascenso · Enfoque registrado</p>
          <p className="wa-hint">Minutos de enfoque: <strong>{summary.focusMinutes}</strong></p>
          <button className="wa-btn wa-btn--primary" onClick={() => navigate("/hoy")}>
            Volver a Hoy
          </button>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="wa-screen wa-center">
        <div className="wa-panel">
          <h1 className="wa-title">Sin sesión activa</h1>
          <button className="wa-btn wa-btn--primary" onClick={() => navigate("/hoy")}>
            Volver a Hoy
          </button>
        </div>
      </div>
    );
  }

  if (askMission) {
    return (
      <div className="wa-screen wa-center">
        <div className="wa-panel">
          <h1 className="wa-title">Tiempo cumplido</h1>
          <p className="wa-hint">¿Completaste la misión asociada a esta sesión?</p>
          <button className="wa-btn wa-btn--primary" onClick={() => handleFinish(true)}>
            Sí, marcar como completada
          </button>
          <button className="wa-btn wa-btn--ghost" onClick={() => handleFinish(false)}>
            No, solo registrar el enfoque
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="wa-screen wa-center">
      <div className="wa-panel wa-lockin-panel">
        <p className="wa-lockin-status">
          {session.status === "paused" ? "Lock-In en pausa" : "Lock-In activo"}
        </p>
        <h2 className="wa-lockin-activity">{session.profile_name}</h2>
        <div className="wa-lockin-timer">{formatTimer(remaining)}</div>

        <div className="wa-lockin-controls">
          {session.status === "active" ? (
            <button className="wa-btn wa-btn--ghost" onClick={handlePause}>Pausar</button>
          ) : (
            <button className="wa-btn wa-btn--primary" onClick={handleResume}>Reanudar</button>
          )}
          <button
            className="wa-btn wa-btn--primary"
            onClick={() => (session.mission_id ? setAskMission(true) : handleFinish(false))}
          >
            Terminar
          </button>
        </div>

        {session.spotify_link && (
          <button className="wa-btn wa-btn--ghost wa-spotify-btn" onClick={openSpotify}>
            🎵 Abrir en Spotify
          </button>
        )}

        <button className="wa-btn wa-btn--danger-ghost wa-lockin-cancel" onClick={handleCancel}>
          Cancelar sesión
        </button>
      </div>
    </div>
  );
}
