import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getRoutineExercises } from "../lib/exerciseRepository";

export default function RoutineDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    getRoutineExercises(id)
      .then(setItems)
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="wa-screen">
      <div className="wa-panel wa-panel--wide">
        <button className="wa-btn wa-btn--ghost" style={{ width: "auto", marginBottom: 12 }} onClick={() => navigate(-1)}>
          ← Volver
        </button>
        <h1 className="wa-title">Rutina</h1>
        {loading && <p className="wa-hint">Cargando…</p>}
        {items.map((item) => {
          const ex = item.exercise_library ?? item;
          const imageUrl = ex.image_urls?.[0];
          return (
            <div key={item.id} className="wa-commitment-card">
              <div className="wa-commitment-row">
                {imageUrl && <img src={imageUrl} alt={ex.name} className="wa-staged-thumb" />}
                <div style={{ flex: 1 }}>
                  <div className="wa-mission-name">{ex.name ?? item.exercise_id}</div>
                  <div className="wa-hint">
                    {item.sets ?? "—"} series × {item.reps ?? "—"}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {!loading && items.length === 0 && <p className="wa-hint">Esta rutina no tiene ejercicios.</p>}
      </div>
    </div>
  );
}
