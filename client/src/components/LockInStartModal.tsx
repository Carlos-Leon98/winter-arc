import { useEffect, useState } from "react";
import { getLockinProfiles, updateLockinProfile, startLockinSession } from "../lib/arcRepository";

export default function LockInStartModal({
  arcId,
  missionId,
  onStarted,
  onClose,
}: {
  arcId: string | null;
  missionId: string | null;
  onStarted: () => void;
  onClose: () => void;
}) {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [duration, setDuration] = useState(45);
  const [spotifyLink, setSpotifyLink] = useState("");

  useEffect(() => {
    getLockinProfiles().then((ps) => {
      setProfiles(ps);
      if (ps[0]) {
        setSelectedId(ps[0].id);
        setDuration(ps[0].duration_minutes);
        setSpotifyLink(ps[0].spotify_link ?? "");
      }
    });
  }, []);

  function selectProfile(p: any) {
    setSelectedId(p.id);
    setDuration(p.duration_minutes);
    setSpotifyLink(p.spotify_link ?? "");
  }

  async function handleStart() {
    const profile = profiles.find((p) => p.id === selectedId);
    // Si el usuario cambió duración o enlace, lo recordamos para la próxima vez en este perfil.
    if (profile && (profile.duration_minutes !== duration || (profile.spotify_link ?? "") !== spotifyLink)) {
      await updateLockinProfile(profile.id, { duration_minutes: duration, spotify_link: spotifyLink || null });
    }
    await startLockinSession({
      arcId,
      missionId,
      profileName: profile?.name ?? "Personalizado",
      durationMinutes: duration,
      spotifyLink: spotifyLink || null,
    });
    onStarted();
  }

  return (
    <div className="wa-modal-backdrop" role="dialog" aria-modal="true" aria-label="Iniciar Lock-In">
      <div className="wa-panel wa-modal-panel">
        <h2 className="wa-section-title">Iniciar Lock-In</h2>
        <div className="wa-templates">
          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`wa-chip ${selectedId === p.id ? "wa-chip--active" : ""}`}
              onClick={() => selectProfile(p)}
            >
              {p.name}
            </button>
          ))}
        </div>
        <label className="wa-label">
          Duración (minutos)
          <input
            className="wa-input"
            type="number"
            min={5}
            max={180}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
          />
        </label>
        <label className="wa-label">
          Enlace de Spotify (opcional)
          <input
            className="wa-input"
            type="url"
            placeholder="https://open.spotify.com/..."
            value={spotifyLink}
            onChange={(e) => setSpotifyLink(e.target.value)}
          />
        </label>
        <button className="wa-btn wa-btn--primary" onClick={handleStart}>
          Iniciar Lock-In
        </button>
        <button className="wa-btn wa-btn--ghost" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
