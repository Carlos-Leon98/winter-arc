import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getRecipeById, type RecipeLibraryItem } from "../lib/recipeRepository";

export default function RecipeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState<RecipeLibraryItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    getRecipeById(id).then(setRecipe).finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="wa-screen">
      <div className="wa-panel wa-panel--wide">
        <button className="wa-btn wa-btn--ghost" style={{ width: "auto", marginBottom: 12 }} onClick={() => navigate(-1)}>
          ← Volver
        </button>
        {loading && <p className="wa-hint">Cargando…</p>}
        {recipe && (
          <>
            {recipe.image_url && <img src={recipe.image_url} alt={recipe.name} className="wa-exercise-detail-img" />}
            <h1 className="wa-title">{recipe.name}</h1>
            <p className="wa-hint">{recipe.area ?? ""} {recipe.category ? `· ${recipe.category}` : ""}</p>

            <section className="wa-section">
              <h2 className="wa-section-title">Ingredientes</h2>
              {recipe.ingredients.map((ing, i) => (
                <p key={i} className="wa-hint">• {ing.measure} {ing.name}</p>
              ))}
            </section>

            <section className="wa-section">
              <h2 className="wa-section-title">Instrucciones</h2>
              <p className="wa-hint" style={{ whiteSpace: "pre-line" }}>{recipe.instructions}</p>
            </section>

            {recipe.youtube_url && (
              <a className="wa-btn wa-btn--ghost" href={recipe.youtube_url} target="_blank" rel="noreferrer">
                Ver video en YouTube
              </a>
            )}
          </>
        )}
        {!loading && !recipe && <p className="wa-hint">Receta no encontrada.</p>}
      </div>
    </div>
  );
}
