import { NavLink } from "react-router-dom";

const ITEMS = [
  { to: "/hoy", label: "Hoy", icon: "☀" },
  { to: "/progreso", label: "Progreso", icon: "📈" },
  { to: "/mi-arco", label: "Mi arco", icon: "🗺" },
];

export default function BottomNav() {
  return (
    <nav className="wa-bottom-nav" aria-label="Navegación principal">
      {ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) => `wa-nav-item ${isActive ? "wa-nav-item--active" : ""}`}
        >
          <span className="wa-nav-icon" aria-hidden="true">{item.icon}</span>
          <span className="wa-nav-label">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
