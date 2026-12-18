import BottomNav from "../components/BottomNav";

export default function MiArcoPage() {
  return (
    <div className="wa-screen wa-screen--with-nav">
      <div className="wa-panel wa-panel--wide">
        <h1 className="wa-title">Mi arco</h1>
        <p className="wa-hint">El plan, el cierre y el historial de arcos llegan en la siguiente fase. 🧡</p>
      </div>
      <BottomNav />
    </div>
  );
}
