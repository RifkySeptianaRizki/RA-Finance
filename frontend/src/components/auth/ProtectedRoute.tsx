import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { AppLoadingScreen } from "@/components/brand/app-loading-screen";

export function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <AppLoadingScreen message="Memverifikasi sesi akun..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <AppLoadingScreen />;
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
