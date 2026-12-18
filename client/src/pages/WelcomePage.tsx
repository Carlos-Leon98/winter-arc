import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function WelcomePage() {
  const { signIn, signUp, enterDemo } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "login") {
        await signIn(email, password);
      } else {
        await signUp(email, password);
      }
      navigate("/crear-arco");
    } catch (err: any) {
      setError(err.message ?? "Algo salió mal.");
    } finally {
      setBusy(false);
    }
  }

  function handleDemo() {
    enterDemo();
    navigate("/crear-arco");
  }

  return (
    <div className="wa-screen wa-center">
      <div className="wa-panel wa-panel--wide">
        <h1 className="wa-title">Winter Arc</h1>
        <p className="wa-subtitle">Elige tus compromisos. Cumple tu arco. Asciende de rango.</p>

        <div className="wa-tabs">
          <button
            className={`wa-tab ${mode === "login" ? "wa-tab--active" : ""}`}
            onClick={() => setMode("login")}
            type="button"
          >
            Iniciar sesión
          </button>
          <button
            className={`wa-tab ${mode === "signup" ? "wa-tab--active" : ""}`}
            onClick={() => setMode("signup")}
            type="button"
          >
            Crear cuenta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="wa-form">
          <label className="wa-label">
            Correo
            <input
              className="wa-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="wa-label">
            Contraseña
            <input
              className="wa-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </label>
          {error && <p className="wa-error">{error}</p>}
          <button className="wa-btn wa-btn--primary" type="submit" disabled={busy}>
            {busy ? "Un momento…" : mode === "login" ? "Entrar" : "Crear cuenta"}
          </button>
        </form>

        <div className="wa-divider">o</div>

        <button className="wa-btn wa-btn--ghost" type="button" onClick={handleDemo}>
          Probar sin cuenta (modo demo)
        </button>
      </div>
    </div>
  );
}
