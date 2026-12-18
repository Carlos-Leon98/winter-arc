import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getActiveArcBundle,
  setMissionCompleted,
  getWeeklyNote,
  saveWeeklyNote,
  getSchedulesForArc,
  changeCommitmentDays,
  getFocusMinutesInRange,
  getCompletedLockinCountInRange,
  type ActiveArcBundle,
  type ScheduleVersion,
} from "../lib/arcRepository";
import { splitArcIntoWeeks, toISODate } from "../lib/missions";
import { WEEKDAY_LABELS } from "../data/commitmentTemplates";
import BottomNav from "../components/BottomNav";
import { useToast } from "../contexts/ToastContext";

type DayStatus = "completed" | "pending-today" | "missed" | "future" | "no-mission";

export default function ProgresoPage() {
  const navigate = useNavigate();
  const { show } = useToast();
  const [bundle, setBundle] = useState<ActiveArcBundle | null>(null);
  const [schedules, setSchedules] = useState<ScheduleVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [weekIndex, setWeekIndex] = useState<number | null>(null);
  const [noteText, setNoteText] = useState("");
  const [noteSaved, setNoteSaved] = useState(true);
  const [focusMinutes, setFocusMinutes] = useState(0);
  const [lockinCount, setLockinCount] = useState(0);
  const [editingCommitmentId, setEditingCommitmentId] = useState<string | null>(null);
  const [editDays, setEditDays] = useState<number[]>([]);

  const todayISO = toISODate(new Date());

  async function load() {
    setLoading(true);
    const b = await getActiveArcBundle();
    setBundle(b);
    if (b) {
      const s = await getSchedulesForArc(b.arc.id, b.commitments.map((c: any) => c.id));
      setSchedules(s);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const weeks = useMemo(() => {
    if (!bundle) return [];
    return splitArcIntoWeeks(bundle.arc.start_date, bundle.arc.duration_days);
  }, [bundle]);

  useEffect(() => {
    if (weeks.length > 0 && weekIndex === null) {
      const idx = weeks.findIndex((w) => todayISO >= w.rangeStart && todayISO <= w.rangeEnd);
      setWeekIndex(idx >= 0 ? idx : 0);
    }
  }, [weeks, weekIndex, todayISO]);

  const currentWeek = weekIndex !== null ? weeks[weekIndex] : null;

  useEffect(() => {
    if (!bundle || !currentWeek) return;
    getWeeklyNote(bundle.arc.id, currentWeek.weekStart).then(setNoteText);
    getFocusMinutesInRange(currentWeek.rangeStart, currentWeek.rangeEnd).then(setFocusMinutes);
    getCompletedLockinCountInRange(currentWeek.rangeStart, currentWeek.rangeEnd).then(setLockinCount);
    setNoteSaved(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bundle, currentWeek?.weekStart]);

  const missionsByCommitmentAndDate = useMemo(() => {
    const map = new Map<string, Map<string, any>>();
    for (const m of bundle?.missions ?? []) {
      if (!map.has(m.commitment_id)) map.set(m.commitment_id, new Map());
      map.get(m.commitment_id)!.set(m.mission_date, m);
    }
    return map;
  }, [bundle]);

  function dayStatus(commitmentId: string, date: string): { status: DayStatus; mission: any | null } {
    const mission = missionsByCommitmentAndDate.get(commitmentId)?.get(date) ?? null;
    if (!mission) return { status: "no-mission", mission: null };
    if (mission.completed_at) return { status: "completed", mission };
    if (date > todayISO) return { status: "future", mission };
    if (date === todayISO) return { status: "pending-today", mission };
    return { status: "missed", mission };
  }

  async function toggleMission(mission: any, completed: boolean) {
    await setMissionCompleted(mission.id, !completed);
    await load();
    show(!completed ? "Misión registrada" : "Misión deshecha");
  }

  async function handleSaveNote() {
    if (!bundle || !currentWeek) return;
    await saveWeeklyNote(bundle.arc.id, currentWeek.weekStart, noteText);
    setNoteSaved(true);
    show("Nota guardada");
  }

  function currentDaysFor(commitmentId: string): number[] {
    const active = schedules.find((s) => s.commitment_id === commitmentId && !s.effective_to);
    return active?.days_of_week ?? [];
  }

  function openScheduleEditor(commitmentId: string) {
    setEditingCommitmentId(commitmentId);
    setEditDays(currentDaysFor(commitmentId));
  }

  async function confirmScheduleChange() {
    if (!bundle || !editingCommitmentId) return;
    await changeCommitmentDays(bundle.arc.id, editingCommitmentId, bundle.arc.start_date, bundle.arc.duration_days, editDays);
    setEditingCommitmentId(null);
    await load();
    show("Horario actualizado desde el próximo lunes");
  }

  if (loading) return <div className="wa-screen wa-center">Cargando…</div>;

  if (!bundle || !currentWeek) {
    return (
      <div className="wa-screen wa-screen--with-nav wa-center">
        <div className="wa-panel">
          <h1 className="wa-title">Progreso</h1>
          <p className="wa-hint">Todavía no tienes un arco en curso.</p>
          <button className="wa-btn wa-btn--primary" onClick={() => navigate("/crear-arco")}>Crear mi arco</button>
        </div>
        <BottomNav />
      </div>
    );
  }

  const weekDates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(currentWeek.weekStart + "T00:00:00");
    d.setDate(d.getDate() + i);
    return toISODate(d);
  });

  const isCurrentWeek = todayISO >= currentWeek.rangeStart && todayISO <= currentWeek.rangeEnd;

  return (
    <div className="wa-screen wa-screen--with-nav">
      <div className="wa-panel wa-panel--wide">
        <h1 className="wa-title">Progreso</h1>

        <div className="wa-week-nav">
          <button className="wa-btn wa-btn--ghost wa-week-nav-btn" disabled={weekIndex === 0} onClick={() => setWeekIndex((i) => Math.max(0, (i ?? 0) - 1))}>
            Anterior
          </button>
          <span className="wa-hint">
            {currentWeek.rangeStart} a {currentWeek.rangeEnd} {isCurrentWeek && "· semana actual"}
          </span>
          <button className="wa-btn wa-btn--ghost wa-week-nav-btn" disabled={weekIndex === weeks.length - 1} onClick={() => setWeekIndex((i) => Math.min(weeks.length - 1, (i ?? 0) + 1))}>
            Siguiente
          </button>
        </div>

        <section className="wa-section">
          <h2 className="wa-section-title">Calendario semanal</h2>
          <div className="wa-week-grid">
            <div className="wa-week-grid-header">
              <span />
              {weekDates.map((d) => (
                <span key={d} className="wa-week-day-label">{WEEKDAY_LABELS[((new Date(d + "T00:00:00").getDay() + 6) % 7) + 1]}</span>
              ))}
            </div>
            {bundle.commitments.map((c: any) => {
              const completedInWeek = weekDates.filter((d) => dayStatus(c.id, d).status === "completed").length;
              const totalInWeek = weekDates.filter((d) => dayStatus(c.id, d).status !== "no-mission").length;
              return (
                <div key={c.id} className="wa-week-grid-row">
                  <div className="wa-week-commitment-label">
                    <div>{c.name}</div>
                    <div className="wa-hint">{completedInWeek} de {totalInWeek} completadas</div>
                    <button className="wa-btn wa-btn--ghost wa-edit-schedule-btn" onClick={() => openScheduleEditor(c.id)}>
                      Cambiar días
                    </button>
                  </div>
                  {weekDates.map((d) => {
                    const dayInfo = dayStatus(c.id, d);
                    const status = dayInfo.status;
                    const mission = dayInfo.mission;
                    const clickable = Boolean(mission) && (status === "completed" || status === "missed" || status === "pending-today");
                    return (
                      <button
                        key={d}
                        className={"wa-day-cell wa-day-cell--" + status}
                        disabled={!clickable}
                        onClick={() => clickable && toggleMission(mission, status === "completed")}
                        title={c.name + " - " + d}
                      >
                        {status === "completed" ? "✓" : status === "missed" ? "·" : ""}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
          <div className="wa-legend">
            <span><i className="wa-legend-dot wa-day-cell--completed" /> Completada</span>
            <span><i className="wa-legend-dot wa-day-cell--pending-today" /> Hoy</span>
            <span><i className="wa-legend-dot wa-day-cell--missed" /> Omitida</span>
            <span><i className="wa-legend-dot wa-day-cell--future" /> Futura</span>
            <span><i className="wa-legend-dot wa-day-cell--no-mission" /> Sin misión</span>
          </div>
        </section>

        <section className="wa-section">
          <h2 className="wa-section-title">Enfoque esta semana</h2>
          <p className="wa-hint">{lockinCount} sesiones Lock-In terminadas · {focusMinutes} minutos de enfoque</p>
        </section>

        <section className="wa-section">
          <h2 className="wa-section-title">Nota de la semana</h2>
          <textarea
            className="wa-input wa-textarea"
            value={noteText}
            onChange={(e) => { setNoteText(e.target.value); setNoteSaved(false); }}
            placeholder="¿Cómo fue tu semana?"
          />
          <button className="wa-btn wa-btn--primary" onClick={handleSaveNote} disabled={noteSaved}>
            {noteSaved ? "Guardado" : "Guardar nota"}
          </button>
        </section>
      </div>

      {editingCommitmentId && (
        <div className="wa-modal-backdrop" role="dialog" aria-modal="true">
          <div className="wa-panel wa-modal-panel">
            <h2 className="wa-section-title">Cambiar días (desde el próximo lunes)</h2>
            <div className="wa-days-row">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <button
                  key={day}
                  type="button"
                  className={`wa-day-chip ${editDays.includes(day) ? "wa-day-chip--active" : ""}`}
                  onClick={() => setEditDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()))}
                >
                  {WEEKDAY_LABELS[day]}
                </button>
              ))}
            </div>
            <p className="wa-hint">El historial ya generado no cambia. Solo afecta desde el próximo lunes.</p>
            <button className="wa-btn wa-btn--primary" disabled={editDays.length === 0} onClick={confirmScheduleChange}>
              Confirmar cambio
            </button>
            <button className="wa-btn wa-btn--ghost" onClick={() => setEditingCommitmentId(null)}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}
