import BottomNav from "../components/BottomNav";

export default function ProgresoPage() {
  return (
    <div className="wa-screen wa-screen--with-nav">
      <div className="wa-panel wa-panel--wide">
        <h1 className="wa-title">Progreso</h1>
        <p className="wa-hint">El calendario semanal y los resultados por compromiso llegan en la siguiente fase. 🧡</p>
      </div>
      <BottomNav />
    </div>
  );
}
