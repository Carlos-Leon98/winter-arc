import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getRecipeCategories, searchRecipes, type RecipeLibraryItem } from "../lib/recipeRepository";

export default function RecipeLibraryPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [recipes, setRecipes] = useState<RecipeLibraryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getRecipeCategories().then(setCategories);
  }, []);

  useEffect(() => {
    setLoading(true);
    searchRecipes({ category: activeCategory ?? undefined, search: search || undefined })
      .then(setRecipes)
      .finally(() => setLoading(false));
  }, [activeCategory, search]);

  const grouped = useMemo(() => recipes, [recipes]);

  return (
    <div className="wa-screen">
      <div className="wa-panel wa-panel--wide">
        <button className="wa-btn wa-btn--ghost" style={{ width: "auto", marginBottom: 12 }} onClick={() => navigate(-1)}>
          ← Volver
        </button>
        <h1 className="wa-title">Biblioteca de recetas</h1>
        <p className="wa-hint">790 recetas con imagen real, de TheMealDB.</p>

        <input className="wa-input" placeholder="Buscar receta…" value={search} onChange={(e) => setSearch(e.target.value)} />

        <div className="wa-templates" style={{ marginTop: 10 }}>
          <button className={`wa-chip ${activeCategory === null ? "wa-chip--active" : ""}`} onClick={() => setActiveCategory(null)}>Todas</button>
          {categories.map((c) => (
            <button key={c} className={`wa-chip ${activeCategory === c ? "wa-chip--active" : ""}`} onClick={() => setActiveCategory(c)}>{c}</button>
          ))}
        </div>

        {loading && <p className="wa-hint">Cargando…</p>}

        <div className="wa-exercise-grid">
          {grouped.map((r) => (
            <button key={r.id} className="wa-exercise-card" onClick={() => navigate(`/recetas/${r.id}`)}>
              {r.image_url && <img src={r.image_url} alt={r.name} loading="lazy" />}
              <div className="wa-exercise-card-name">{r.name}</div>
              <div className="wa-hint">{r.area ?? r.category}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
