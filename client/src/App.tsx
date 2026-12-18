import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import WelcomePage from "./pages/WelcomePage";
import CreateArcPage from "./pages/CreateArcPage";
import HoyPage from "./pages/HoyPage";
import "./winterarc.css";

function RequireAccess({ children }: { children: React.ReactNode }) {
  const { session, demoMode, loading } = useAuth();
  if (loading) return <div className="wa-screen wa-center">Cargando…</div>;
  if (!session && !demoMode) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<WelcomePage />} />
      <Route
        path="/crear-arco"
        element={
          <RequireAccess>
            <CreateArcPage />
          </RequireAccess>
        }
      />
      <Route path="/hoy" element={<RequireAccess><HoyPage /></RequireAccess>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
