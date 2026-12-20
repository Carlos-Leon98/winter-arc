import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getExerciseCategories, searchExercises, type ExerciseLibraryItem } from "../lib/exerciseRepository";

const CATEGORY_LABELS: Record<string, string> = {
  strength: "Fuerza",
  stretching: "Estiramiento",
  cardio: "Cardio",
  plyometrics: "Pliometría",
  powerlifting: "Powerlifting",
  "olympic weightlifting": "Halterofilia",
  strongman: "Strongman",
};

export default function ExerciseLibraryPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [exercises, setExercises] = useState<ExerciseLibraryItem[]>([]);
  const [selected, setSelected] = useState<ExerciseLibraryItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getExerciseCategories().then(setCategories);
  }, []);

  useEffect(() => {
    setLoading(true);
    searchExercises({ category: activeCategory ?? undefined, search: search || undefined })
      .then(setExercises)
      .finally(() => setLoading(false));
  }, [activeCategory, search]);

  const grouped = useMemo(() => exercises, [exercises]);

  return (
    <div className="wa-screen">
      <div className="wa-panel wa-panel--wide">
        <button className="wa-btn wa-btn--ghost" style={{ width: "auto", marginBottom: 12 }} onClick={() => navigate(-1)}>
          ← Volver
        </button>
        <h1 className="wa-title">Biblioteca de ejercicios</h1>
        <p className="wa-hint">897 ejercicios con imagen real, de free-exercise-db (dominio público).</p>

        <input
          className="wa-input"
          placeholder="Buscar ejercicio…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="wa-templates" style={{ marginTop: 10 }}>
          <button className={`wa-chip ${activeCategory === null ? "wa-chip--active" : ""}`} onClick={() => setActiveCategory(null)}>
            Todas
          </button>
          {categories.map((c) => (
            <button key={c} className={`wa-chip ${activeCategory === c ? "wa-chip--active" : ""}`} onClick={() => setActiveCategory(c)}>
              {CATEGORY_LABELS[c] ?? c}
            </button>
          ))}
        </div>

        {loading && <p className="wa-hint">Cargando…</p>}

        <div className="wa-exercise-grid">
          {grouped.map((ex) => (
            <button key={ex.id} className="wa-exercise-card" onClick={() => setSelected(ex)}>
              {ex.image_urls[0] && <img src={ex.image_urls[0]} alt={ex.name} loading="lazy" />}
              <div className="wa-exercise-card-name">{ex.name}</div>
              <div className="wa-hint">{ex.primary_muscles.join(", ")}</div>
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <div className="wa-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setSelected(null)}>
          <div className="wa-panel wa-modal-panel" onClick={(e) => e.stopPropagation()}>
            {selected.image_urls[0] && <img src={selected.image_urls[0]} alt={selected.name} className="wa-exercise-detail-img" />}
            <h2 className="wa-section-title">{selected.name}</h2>
            <p className="wa-hint">{CATEGORY_LABELS[selected.category] ?? selected.category} · {selected.level} · {selected.equipment}</p>
            <p className="wa-hint">Músculos: {[...selected.primary_muscles, ...selected.secondary_muscles].join(", ")}</p>
            {selected.instructions.map((step, i) => (
              <p key={i} className="wa-hint">{i + 1}. {step}</p>
            ))}
            <button className="wa-btn wa-btn--ghost" onClick={() => setSelected(null)}>Cerrar</button>
          </div>
        </div>
      )}
    </div>
  );
}
