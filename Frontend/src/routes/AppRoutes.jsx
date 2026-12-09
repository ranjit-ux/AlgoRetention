import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { initGA4, trackPageView } from "@/lib/ga4";

import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";

import ProtectedRoute from "../components/ProtectedRoute";
import DashboardLayout from "../components/layout/DashboardLayout";

// Landing page
const Home = lazy(() => import("../pages/Home"));

// Protected pages — loaded only when visited
const Dashboard = lazy(() => import("../pages/Dashboard"));
const Problems = lazy(() => import("../pages/Problems"));
const Revisions = lazy(() => import("../pages/Revisions"));
const Analytics = lazy(() => import("../pages/Analytics"));
const TargetCompanies = lazy(() => import("../pages/TargetCompanies"));
const Support = lazy(() => import("../pages/Support"));

const PageLoader = () => (
  <div className="flex min-h-[60vh] items-center justify-center bg-[#0b0b0c]">
    <div className="flex items-center gap-3">
      <span className="h-2 w-2 animate-pulse rounded-full bg-[#c6f432]" />
      <span className="text-sm text-white/50">Loading Laddr...</span>
    </div>
  </div>
);

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) return <PageLoader />;
  if (user) return <Navigate to="/dashboard" replace />;

  return children;
};

const ProtectedLayout = ({ children }) => (
  <ProtectedRoute>
    <DashboardLayout>
      {children}
    </DashboardLayout>
  </ProtectedRoute>
);

const AppRoutes = () => {

  const location = useLocation();

  useEffect(() => {
    initGA4();
  }, []);

  useEffect(() => {
    trackPageView(location.pathname);
  }, [location.pathname]);

  
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route
          path="/"
          element={
            <PublicRoute>
              <Home />
            </PublicRoute>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedLayout>
              <Dashboard />
            </ProtectedLayout>
          }
        />

        <Route
          path="/problems"
          element={
            <ProtectedLayout>
              <Problems />
            </ProtectedLayout>
          }
        />

        <Route
          path="/revisions"
          element={
            <ProtectedLayout>
              <Revisions />
            </ProtectedLayout>
          }
        />

        <Route
          path="/analytics"
          element={
            <ProtectedLayout>
              <Analytics />
            </ProtectedLayout>
          }
        />

        <Route
          path="/target-companies"
          element={
            <ProtectedLayout>
              <TargetCompanies />
            </ProtectedLayout>
          }
        />

        <Route
          path="/support"
          element={
            <ProtectedLayout>
              <Support />
            </ProtectedLayout>
          }
        />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
