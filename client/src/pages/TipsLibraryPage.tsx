import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllTips, type Tip } from "../lib/tipsRepository";

const CATEGORY_LABELS: Record<string, string> = {
  disciplina: "Disciplina",
  mentalidad: "Mentalidad",
  fisico: "Físico y salud",
  proposito: "Propósito",
  habitos: "Hábitos",
  resiliencia: "Resiliencia",
  liderazgo: "Liderazgo y relaciones",
};

export default function TipsLibraryPage() {
  const navigate = useNavigate();
  const [tips, setTips] = useState<Tip[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    getAllTips().then(setTips);
  }, []);

  const categories = useMemo(() => [...new Set(tips.map((t) => t.category))], [tips]);
  const filtered = useMemo(
    () => (activeCategory ? tips.filter((t) => t.category === activeCategory) : tips),
    [tips, activeCategory]
  );

  return (
    <div className="wa-screen">
      <div className="wa-panel wa-panel--wide">
        <button className="wa-btn wa-btn--ghost" style={{ width: "auto", marginBottom: 12 }} onClick={() => navigate(-1)}>
          ← Volver
        </button>
        <h1 className="wa-title">Consejos</h1>
        <p className="wa-hint">{tips.length} consejos para construir disciplina, mentalidad y propósito.</p>

        <div className="wa-templates" style={{ marginTop: 10 }}>
          <button className={`wa-chip ${activeCategory === null ? "wa-chip--active" : ""}`} onClick={() => setActiveCategory(null)}>Todos</button>
          {categories.map((c) => (
            <button key={c} className={`wa-chip ${activeCategory === c ? "wa-chip--active" : ""}`} onClick={() => setActiveCategory(c)}>
              {CATEGORY_LABELS[c] ?? c}
            </button>
          ))}
        </div>

        {filtered.map((t) => (
          <div key={t.id} className="wa-tip-card wa-tip-card--list">
            <div className="wa-tip-label">{CATEGORY_LABELS[t.category] ?? t.category}</div>
            <p className="wa-tip-text">{t.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
