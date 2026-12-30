import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { DEMO_MODE } from '../config/demo';
import { LANDING_ONLY } from '../config/site';
import { useLanguageEffect } from '../hooks/useLanguageEffect';
import { GuestRoute, ProtectedRoute } from './auth/AuthProvider';
import FullPageSpinner from './ui/FullPageSpinner';

// Each screen is its own chunk: visitors of the public pages never download
// the editors or the PDF viewer.
const Landing = lazy(() => import('./landing/Landing'));
const BlogIndex = lazy(() => import('./blog/BlogIndex'));
const BlogPost = lazy(() => import('./blog/BlogPost'));
const DemoRequestScreen = lazy(() => import('./public/DemoRequestScreen'));
const Login = lazy(() => import('./auth/Login'));
const AuthCallback = lazy(() => import('./auth/AuthCallback'));
const Layout = lazy(() => import('./Layout'));
const InstanceManagementScreen = lazy(() => import('./InstanceManagementScreen'));
const InstanceCreationScreen = lazy(() => import('./InstanceCreationScreen'));
const InstanceDetailScreen = lazy(() => import('./InstanceDetailScreen'));
const ValidationStudio = lazy(() => import('./validation-studio/ValidationStudio'));
const TemplateManagementScreen = lazy(() => import('./TemplateManagementScreen'));
const TemplateEditorScreen = lazy(() => import('./TemplateEditorScreen'));
const BackgroundJobsScreen = lazy(() => import('./BackgroundJobsScreen'));
const AccountScreen = lazy(() => import('./AccountScreen'));
const PricingScreen = lazy(() => import('./PricingScreen'));

/** Back to the top on every page change, except for links to a section (`/#features`). */
const ScrollToTop: React.FC = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
};

/** Pages open to everybody, in every build. */
const publicRoutes = (
  <>
    <Route path="/" element={<Landing />} />
    <Route path="/demo" element={<DemoRequestScreen />} />
    <Route path="/blog" element={<BlogIndex />} />
    <Route path="/blog/:slug" element={<BlogPost />} />
    {/* No public sign-up: accounts are opened on invitation. */}
    <Route path="/signup" element={<Navigate to="/demo" replace />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </>
);

const ShowcaseRoutes: React.FC = () => (
  <Routes>
    {publicRoutes}
    <Route path="/login" element={<Navigate to="/demo" replace />} />
  </Routes>
);

const AppRoutes: React.FC = () => (
  <Routes>
    {publicRoutes}
    <Route
      path="/login"
      element={DEMO_MODE ? <Navigate to="/instances" replace /> : <GuestRoute><Login /></GuestRoute>}
    />
    <Route path="/auth/callback" element={<AuthCallback />} />

    <Route element={<ProtectedRoute><Outlet /></ProtectedRoute>}>
      <Route element={<Layout />}>
        <Route path="/instances" element={<InstanceManagementScreen />} />
        <Route path="/instances/new" element={<InstanceCreationScreen />} />
        <Route path="/instances/:instanceId" element={<InstanceDetailScreen />} />
        <Route path="/instances/:instanceId/extractions/:extractionId/validate" element={<ValidationStudio />} />
        <Route path="/templates" element={<TemplateManagementScreen />} />
        <Route path="/templates/:id/edit" element={<TemplateEditorScreen />} />
        <Route path="/background-jobs" element={<BackgroundJobsScreen />} />
        <Route path="/account" element={<AccountScreen />} />
        <Route path="/pricing" element={<PricingScreen />} />
      </Route>
    </Route>
  </Routes>
);

const AppRouter: React.FC = () => {
  useLanguageEffect();
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Suspense fallback={<FullPageSpinner />}>{LANDING_ONLY ? <ShowcaseRoutes /> : <AppRoutes />}</Suspense>
    </BrowserRouter>
  );
};

export default AppRouter;
