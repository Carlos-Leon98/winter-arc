import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { COMMITMENT_TEMPLATES, WEEKDAY_LABELS } from "../data/commitmentTemplates";
import { generateMissionDates, toISODate } from "../lib/missions";
import { createArc, type DemoCommitmentInput } from "../lib/arcRepository";
import { getMyRoutines } from "../lib/exerciseRepository";
import { searchRecipes, type RecipeLibraryItem } from "../lib/recipeRepository";

interface DraftCommitment extends DemoCommitmentInput {
  id: string;
}

const DURATIONS: Array<30 | 60 | 90> = [30, 60, 90];

// IMPORTANTE: siempre la fecha LOCAL del usuario (toISODate), nunca
// new Date().toISOString() — esa da la fecha en UTC y se desincroniza con
// "hoy" en cualquier zona horaria detrás de UTC (bug real encontrado probando
// la app: generaba "Día 0" y "sin misiones hoy" por un día de desfase).
function todayISO(): string {
  return toISODate(new Date());
}

export default function CreateArcPage() {
  const navigate = useNavigate();
  const [startDate, setStartDate] = useState(todayISO());
  const [durationDays, setDurationDays] = useState<30 | 60 | 90>(30);
  const [commitments, setCommitments] = useState<DraftCommitment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [routines, setRoutines] = useState<any[]>([]);
  const [recipeSearch, setRecipeSearch] = useState<Record<string, string>>({});
  const [recipeResults, setRecipeResults] = useState<Record<string, RecipeLibraryItem[]>>({});
  const [recipeNames, setRecipeNames] = useState<Record<string, string>>({});

  useEffect(() => {
    getMyRoutines().then(setRoutines).catch(() => setRoutines([]));
  }, []);

  async function runRecipeSearch(commitmentId: string, text: string) {
    setRecipeSearch((prev) => ({ ...prev, [commitmentId]: text }));
    if (!text.trim()) {
      setRecipeResults((prev) => ({ ...prev, [commitmentId]: [] }));
      return;
    }
    const results = await searchRecipes({ search: text });
    setRecipeResults((prev) => ({ ...prev, [commitmentId]: results.slice(0, 6) }));
  }

  function pickRecipe(commitmentId: string, recipe: RecipeLibraryItem) {
    updateCommitment(commitmentId, { recipeId: recipe.id });
    setRecipeNames((prev) => ({ ...prev, [recipe.id]: recipe.name }));
    setRecipeResults((prev) => ({ ...prev, [commitmentId]: [] }));
    setRecipeSearch((prev) => ({ ...prev, [commitmentId]: "" }));
  }

  function addFromTemplate(templateIndex: number) {
    if (commitments.length >= 3) return;
    const t = COMMITMENT_TEMPLATES[templateIndex];
    setCommitments((prev) => [
      ...prev,
      { id: crypto.randomUUID(), name: t.name, category: t.category, daysOfWeek: [...t.defaultDays] },
    ]);
  }

  function addBlank() {
    if (commitments.length >= 3) return;
    setCommitments((prev) => [
      ...prev,
      { id: crypto.randomUUID(), name: "", category: "reflexión", daysOfWeek: [1] },
    ]);
  }

  function updateCommitment(id: string, patch: Partial<DraftCommitment>) {
    setCommitments((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  function removeCommitment(id: string) {
    setCommitments((prev) => prev.filter((c) => c.id !== id));
  }

  function toggleDay(id: string, day: number) {
    setCommitments((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const has = c.daysOfWeek.includes(day);
        const daysOfWeek = has ? c.daysOfWeek.filter((d) => d !== day) : [...c.daysOfWeek, day].sort();
        return { ...c, daysOfWeek };
      })
    );
  }

  // Vista previa del calendario: cuántas misiones totales generaría esta configuración.
  const preview = useMemo(() => {
    return commitments.map((c) => ({
      id: c.id,
      name: c.name || "(sin nombre)",
      dates: generateMissionDates({
        arcStart: startDate,
        arcDurationDays: durationDays,
        effectiveFrom: startDate,
        effectiveTo: null,
        daysOfWeek: c.daysOfWeek,
      }),
    }));
  }, [commitments, startDate, durationDays]);

  const totalMissions = preview.reduce((sum, p) => sum + p.dates.length, 0);
  const canStart = commitments.length >= 1 && commitments.every((c) => c.name.trim().length > 0 && c.daysOfWeek.length > 0);

  async function handleStart() {
    setError(null);
    setBusy(true);
    try {
      await createArc({
        startDate,
        durationDays,
        commitments: commitments.map((c) => ({ name: c.name.trim(), category: c.category, daysOfWeek: c.daysOfWeek, routineId: c.routineId ?? null, recipeId: c.recipeId ?? null })),
      });
      navigate("/hoy");
    } catch (err: any) {
      setError(err.message ?? "No se pudo crear el arco.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wa-screen">
      <div className="wa-panel wa-panel--wide">
        <h1 className="wa-title">Crear mi arco</h1>

        <section className="wa-section">
          <h2 className="wa-section-title">Duración y fecha de inicio</h2>
          <div className="wa-duration-row">
            {DURATIONS.map((d) => (
              <button
                key={d}
                type="button"
                className={`wa-chip ${durationDays === d ? "wa-chip--active" : ""}`}
                onClick={() => setDurationDays(d)}
              >
                {d} días
              </button>
            ))}
          </div>
          <label className="wa-label">
            Fecha de inicio
            <input
              className="wa-input"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </label>
        </section>

        <section className="wa-section">
          <h2 className="wa-section-title">Compromisos ({commitments.length}/3)</h2>

          {commitments.length < 3 && (
            <div className="wa-templates">
              {COMMITMENT_TEMPLATES.map((t, i) => (
                <button key={t.label} type="button" className="wa-template-chip" onClick={() => addFromTemplate(i)}>
                  + {t.label}
                </button>
              ))}
              <button type="button" className="wa-template-chip wa-template-chip--blank" onClick={addBlank}>
                + Desde cero
              </button>
            </div>
          )}

          {commitments.map((c) => (
            <div key={c.id} className="wa-commitment-card">
              <div className="wa-commitment-row">
                <input
                  className="wa-input"
                  placeholder="Nombre del compromiso"
                  value={c.name}
                  onChange={(e) => updateCommitment(c.id, { name: e.target.value })}
                />
                <button type="button" className="wa-btn wa-btn--danger-ghost" onClick={() => removeCommitment(c.id)}>
                  Quitar
                </button>
              </div>
              <div className="wa-days-row">
                {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                  <button
                    key={day}
                    type="button"
                    className={`wa-day-chip ${c.daysOfWeek.includes(day) ? "wa-day-chip--active" : ""}`}
                    onClick={() => toggleDay(c.id, day)}
                  >
                    {WEEKDAY_LABELS[day]}
                  </button>
                ))}
              </div>
              {c.category === "ejercicio" && (
                <div className="wa-routine-picker">
                  <label className="wa-label">
                    Rutina (opcional)
                    <select
                      className="wa-input"
                      value={c.routineId ?? ""}
                      onChange={(e) => updateCommitment(c.id, { routineId: e.target.value || null })}
                    >
                      <option value="">Sin rutina vinculada</option>
                      {routines.map((r) => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </select>
                  </label>
                  <button type="button" className="wa-btn wa-btn--ghost" onClick={() => navigate("/rutinas/nueva")}>
                    + Crear nueva rutina
                  </button>
                  <button type="button" className="wa-btn wa-btn--ghost" onClick={() => navigate("/ejercicios")}>
                    Ver biblioteca de ejercicios
                  </button>
                </div>
              )}
              {c.category === "alimentación" && (
                <div className="wa-routine-picker">
                  <label className="wa-label">
                    Receta vinculada (opcional)
                    {c.recipeId && (
                      <p className="wa-hint">Seleccionada: {recipeNames[c.recipeId] ?? c.recipeId}</p>
                    )}
                    <input
                      className="wa-input"
                      placeholder="Buscar receta…"
                      value={recipeSearch[c.id] ?? ""}
                      onChange={(e) => runRecipeSearch(c.id, e.target.value)}
                    />
                  </label>
                  {(recipeResults[c.id] ?? []).map((r) => (
                    <button key={r.id} type="button" className="wa-recipe-result" onClick={() => pickRecipe(c.id, r)}>
                      {r.image_url && <img src={r.image_url} alt={r.name} />}
                      {r.name}
                    </button>
                  ))}
                  {c.recipeId && (
                    <button type="button" className="wa-btn wa-btn--danger-ghost" onClick={() => updateCommitment(c.id, { recipeId: null })}>
                      Quitar receta
                    </button>
                  )}
                  <button type="button" className="wa-btn wa-btn--ghost" onClick={() => navigate("/recetas")}>
                    Ver biblioteca de recetas
                  </button>
                </div>
              )}
            </div>
          ))}

          {commitments.length === 0 && (
            <p className="wa-hint">Elige al menos una plantilla o crea un compromiso desde cero.</p>
          )}
        </section>

        {commitments.length > 0 && (
          <section className="wa-section">
            <h2 className="wa-section-title">Vista previa</h2>
            <p className="wa-hint">
              Total de misiones en este arco: <strong>{totalMissions}</strong>
            </p>
            {preview.map((p) => (
              <p key={p.id} className="wa-hint">
                {p.name}: {p.dates.length} misiones
              </p>
            ))}
          </section>
        )}

        {error && <p className="wa-error">{error}</p>}

        <button className="wa-btn wa-btn--primary" disabled={!canStart || busy} onClick={handleStart}>
          {busy ? "Creando arco…" : "Comenzar arco"}
        </button>
      </div>
    </div>
  );
}
