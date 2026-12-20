import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getExerciseCategories, searchExercises, createRoutine, type ExerciseLibraryItem, type RoutineExerciseInput } from "../lib/exerciseRepository";

interface StagedExercise extends RoutineExerciseInput {
  key: string;
  name: string;
  imageUrl: string | null;
}

export default function RoutineBuilderPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<ExerciseLibraryItem[]>([]);
  const [staged, setStaged] = useState<StagedExercise[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getExerciseCategories().then(setCategories);
  }, []);

  useEffect(() => {
    searchExercises({ category: activeCategory ?? undefined, search: search || undefined }).then(setResults);
  }, [activeCategory, search]);

  function addExercise(ex: ExerciseLibraryItem) {
    setStaged((prev) => [
      ...prev,
      { key: crypto.randomUUID(), exerciseId: ex.id, name: ex.name, imageUrl: ex.image_urls[0] ?? null, sets: 3, reps: "12", notes: null },
    ]);
  }

  function updateStaged(key: string, patch: Partial<StagedExercise>) {
    setStaged((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  }

  function removeStaged(key: string) {
    setStaged((prev) => prev.filter((s) => s.key !== key));
  }

  async function handleSave() {
    setError(null);
    if (!name.trim() || staged.length === 0) return;
    setSaving(true);
    try {
      await createRoutine(
        name.trim(),
        staged.map((s) => ({ exerciseId: s.exerciseId, sets: s.sets, reps: s.reps, notes: s.notes }))
      );
      navigate("/crear-arco");
    } catch (err: any) {
      setError(err.message ?? "No se pudo guardar la rutina.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="wa-screen">
      <div className="wa-panel wa-panel--wide">
        <button className="wa-btn wa-btn--ghost" style={{ width: "auto", marginBottom: 12 }} onClick={() => navigate(-1)}>
          ← Volver
        </button>
        <h1 className="wa-title">Crear rutina</h1>

        <label className="wa-label">
          Nombre de la rutina
          <input className="wa-input" placeholder="Día de pierna" value={name} onChange={(e) => setName(e.target.value)} />
        </label>

        {staged.length > 0 && (
          <section className="wa-section">
            <h2 className="wa-section-title">Ejercicios de la rutina ({staged.length})</h2>
            {staged.map((s) => (
              <div key={s.key} className="wa-commitment-card">
                <div className="wa-commitment-row">
                  {s.imageUrl && <img src={s.imageUrl} alt={s.name} className="wa-staged-thumb" />}
                  <div style={{ flex: 1 }}>
                    <div className="wa-mission-name">{s.name}</div>
                  </div>
                  <button className="wa-btn wa-btn--danger-ghost" onClick={() => removeStaged(s.key)}>Quitar</button>
                </div>
                <div className="wa-staged-inputs">
                  <input
                    className="wa-input"
                    type="number"
                    placeholder="Series"
                    value={s.sets ?? ""}
                    onChange={(e) => updateStaged(s.key, { sets: e.target.value ? Number(e.target.value) : null })}
                  />
                  <input
                    className="wa-input"
                    placeholder="Reps (ej. 12, 8-10, AMRAP)"
                    value={s.reps ?? ""}
                    onChange={(e) => updateStaged(s.key, { reps: e.target.value || null })}
                  />
                </div>
              </div>
            ))}
          </section>
        )}

        <section className="wa-section">
          <h2 className="wa-section-title">Agregar ejercicios</h2>
          <input className="wa-input" placeholder="Buscar ejercicio…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="wa-templates" style={{ marginTop: 10 }}>
            <button className={`wa-chip ${activeCategory === null ? "wa-chip--active" : ""}`} onClick={() => setActiveCategory(null)}>Todas</button>
            {categories.map((c) => (
              <button key={c} className={`wa-chip ${activeCategory === c ? "wa-chip--active" : ""}`} onClick={() => setActiveCategory(c)}>{c}</button>
            ))}
          </div>
          <div className="wa-exercise-grid">
            {results.map((ex) => (
              <button key={ex.id} className="wa-exercise-card" onClick={() => addExercise(ex)}>
                {ex.image_urls[0] && <img src={ex.image_urls[0]} alt={ex.name} loading="lazy" />}
                <div className="wa-exercise-card-name">+ {ex.name}</div>
              </button>
            ))}
          </div>
        </section>

        {error && <p className="wa-error">{error}</p>}

        <button className="wa-btn wa-btn--primary" disabled={!name.trim() || staged.length === 0 || saving} onClick={handleSave}>
          {saving ? "Guardando…" : "Guardar rutina"}
        </button>
      </div>
    </div>
  );
}
