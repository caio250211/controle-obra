import { Routes, Route, Navigate } from "react-router-dom";
import AuthProvider, { useAuth } from "@/components/auth/AuthProvider";
import AppShell from "@/components/AppShell";
import Dashboard from "@/pages/Dashboard";
import Lancamentos from "@/pages/Lancamentos";
import Funcionarios from "@/pages/Funcionarios";
import LoginPage from "@/pages/LoginPage";
import { Toaster } from "@/components/ui/sonner";

// Páginas protegidas: sem sessão, vai para /login.
function RequireAuth() {
  const { pronto, logado } = useAuth();
  if (!pronto)
    return (
      <div className="flex min-h-svh items-center justify-center bg-background text-sm text-muted-foreground">
        Carregando…
      </div>
    );
  if (!logado) return <Navigate to="/login" replace />;
  return <AppShell />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/lancamentos" element={<Lancamentos />} />
          <Route path="/funcionarios" element={<Funcionarios />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster position="bottom-right" />
    </AuthProvider>
  );
}
