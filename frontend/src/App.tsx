import * as React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import {
  focusManager,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { ApiError } from "@/api/client";
import { AuthProvider } from "@/contexts/AuthContext";
import {
  ProtectedRoute,
  PublicOnlyRoute,
} from "@/components/auth/ProtectedRoute";
import { Toaster } from "@/components/ui/sonner";
import { AppLoadingScreen } from "@/components/brand/app-loading-screen";
import { SplashScreen } from "@/components/auth/splash-screen";
import { AuthLayout } from "@/pages/AuthLayout";
import { DashboardLayout } from "@/pages/DashboardLayout";

const LoginPage = React.lazy(() =>
  import("@/pages/LoginPage").then((m) => ({ default: m.LoginPage })),
);
const SignupPage = React.lazy(() =>
  import("@/pages/SignupPage").then((m) => ({ default: m.SignupPage })),
);
const AuthConfirmPage = React.lazy(() =>
  import("@/pages/AuthConfirmPage").then((m) => ({
    default: m.AuthConfirmPage,
  })),
);
const AuthErrorPage = React.lazy(() =>
  import("@/pages/AuthErrorPage").then((m) => ({ default: m.AuthErrorPage })),
);
const DashboardPage = React.lazy(() =>
  import("@/pages/DashboardPage").then((m) => ({ default: m.DashboardPage })),
);
const AccountsPage = React.lazy(() =>
  import("@/pages/AccountsPage").then((m) => ({ default: m.AccountsPage })),
);
const TransactionsPage = React.lazy(() =>
  import("@/pages/TransactionsPage").then((m) => ({
    default: m.TransactionsPage,
  })),
);
const BudgetsPage = React.lazy(() =>
  import("@/pages/BudgetsPage").then((m) => ({ default: m.BudgetsPage })),
);
const SettingsPage = React.lazy(() =>
  import("@/pages/SettingsPage").then((m) => ({ default: m.SettingsPage })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      gcTime: 1000 * 60 * 10,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
          return false;
        }
        return failureCount < 1;
      },
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: false,
      networkMode: "always",
    },
  },
});

export function App() {
  React.useEffect(() => {
    const syncOnlineStatus = () => {
      if (document.visibilityState === "hidden") return;
      // Standalone PWAs may miss the browser `online` event on resume;
      // resync from navigator.onLine so paused queries never stay stuck.
      onlineManager.setOnline(
        typeof navigator === "undefined" ? true : navigator.onLine !== false,
      );
    };

    const onPageShow = (event: PageTransitionEvent) => {
      syncOnlineStatus();
      if (event.persisted) {
        focusManager.onFocus();
      }
    };

    const onOnline = () => {
      onlineManager.setOnline(true);
      focusManager.onFocus();
    };

    document.addEventListener("visibilitychange", syncOnlineStatus);
    window.addEventListener("focus", syncOnlineStatus);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("online", onOnline);

    return () => {
      document.removeEventListener("visibilitychange", syncOnlineStatus);
      window.removeEventListener("focus", syncOnlineStatus);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <React.Suspense fallback={<AppLoadingScreen />}>
            <Routes>
              {/* Public auth routes */}
              <Route element={<PublicOnlyRoute />}>
                <Route element={<AuthLayout />}>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                </Route>
              </Route>

              <Route path="/auth/confirm" element={<AuthConfirmPage />} />
              <Route path="/error" element={<AuthErrorPage />} />

              {/* Protected dashboard routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/accounts" element={<AccountsPage />} />
                  <Route path="/transactions" element={<TransactionsPage />} />
                  <Route path="/budgets" element={<BudgetsPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </React.Suspense>
        </BrowserRouter>
        <SplashScreen />
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
