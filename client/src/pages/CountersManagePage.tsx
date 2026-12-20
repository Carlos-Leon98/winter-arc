import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getMyCounters, createCounter, archiveCounter, type Counter } from "../lib/counterRepository";

export default function CountersManagePage() {
  const navigate = useNavigate();
  const [counters, setCounters] = useState<Counter[]>([]);
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("");
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setCounters(await getMyCounters());
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate() {
    setError(null);
    if (!name.trim()) return;
    setBusy(true);
    try {
      await createCounter(name.trim(), unit.trim() || null, target ? Number(target) : null);
      setName("");
      setUnit("");
      setTarget("");
      await load();
    } catch (err: any) {
      setError(err.message ?? "No se pudo crear el contador.");
    } finally {
      setBusy(false);
    }
  }

  async function handleArchive(id: string) {
    await archiveCounter(id);
    await load();
  }

  return (
    <div className="wa-screen">
      <div className="wa-panel wa-panel--wide">
        <button className="wa-btn wa-btn--ghost" style={{ width: "auto", marginBottom: 12 }} onClick={() => navigate(-1)}>
          ← Volver
        </button>
        <h1 className="wa-title">Mis contadores</h1>
        <p className="wa-hint">Contadores libres que se reinician solos cada día.</p>

        <section className="wa-section">
          <h2 className="wa-section-title">Contadores activos</h2>
          {counters.length === 0 && <p className="wa-hint">Todavía no tienes contadores.</p>}
          {counters.map((c) => (
            <div key={c.id} className="wa-commitment-card">
              <div className="wa-commitment-row">
                <div style={{ flex: 1 }}>
                  <div className="wa-mission-name">{c.name}</div>
                  <div className="wa-hint">
                    {c.unit ?? "unidades"}
                    {c.daily_target ? ` · meta diaria: ${c.daily_target}` : ""}
                  </div>
                </div>
                <button className="wa-btn wa-btn--danger-ghost" onClick={() => handleArchive(c.id)}>Archivar</button>
              </div>
            </div>
          ))}
        </section>

        <section className="wa-section">
          <h2 className="wa-section-title">Crear nuevo contador</h2>
          <label className="wa-label">
            Nombre
            <input className="wa-input" placeholder="Vasos de agua" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="wa-label">
            Unidad (opcional)
            <input className="wa-input" placeholder="vasos" value={unit} onChange={(e) => setUnit(e.target.value)} />
          </label>
          <label className="wa-label">
            Meta diaria (opcional)
            <input className="wa-input" type="number" placeholder="8" value={target} onChange={(e) => setTarget(e.target.value)} />
          </label>
          {error && <p className="wa-error">{error}</p>}
          <button className="wa-btn wa-btn--primary" disabled={!name.trim() || busy} onClick={handleCreate}>
            {busy ? "Creando…" : "Crear contador"}
          </button>
        </section>
      </div>
    </div>
  );
}
