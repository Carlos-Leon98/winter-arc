import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ToastProvider } from "./contexts/ToastContext";
import WelcomePage from "./pages/WelcomePage";
import CreateArcPage from "./pages/CreateArcPage";
import HoyPage from "./pages/HoyPage";
import ProgresoPage from "./pages/ProgresoPage";
import MiArcoPage from "./pages/MiArcoPage";
import LockInPage from "./pages/LockInPage";
import ExerciseLibraryPage from "./pages/ExerciseLibraryPage";
import RoutineBuilderPage from "./pages/RoutineBuilderPage";
import RoutineDetailPage from "./pages/RoutineDetailPage";
import CountersManagePage from "./pages/CountersManagePage";
import RecipeLibraryPage from "./pages/RecipeLibraryPage";
import RecipeDetailPage from "./pages/RecipeDetailPage";
import TipsLibraryPage from "./pages/TipsLibraryPage";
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
      <Route path="/progreso" element={<RequireAccess><ProgresoPage /></RequireAccess>} />
      <Route path="/mi-arco" element={<RequireAccess><MiArcoPage /></RequireAccess>} />
      <Route path="/lockin" element={<RequireAccess><LockInPage /></RequireAccess>} />
      <Route path="/ejercicios" element={<RequireAccess><ExerciseLibraryPage /></RequireAccess>} />
      <Route path="/rutinas/nueva" element={<RequireAccess><RoutineBuilderPage /></RequireAccess>} />
      <Route path="/rutinas/:id" element={<RequireAccess><RoutineDetailPage /></RequireAccess>} />
      <Route path="/contadores" element={<RequireAccess><CountersManagePage /></RequireAccess>} />
      <Route path="/recetas" element={<RequireAccess><RecipeLibraryPage /></RequireAccess>} />
      <Route path="/recetas/:id" element={<RequireAccess><RecipeDetailPage /></RequireAccess>} />
      <Route path="/consejos" element={<RequireAccess><TipsLibraryPage /></RequireAccess>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
