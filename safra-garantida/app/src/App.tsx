import { Suspense, lazy } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { PageSkeleton } from './components/Skeleton';
import { PoolsPage } from './pages/pools/PoolsPage';

// Secondary and chart-heavy pages load on demand, so the pools screen stays light.
const AdminPage = lazy(() => import('./pages/admin/AdminPage').then((m) => ({ default: m.AdminPage })));
const FarmerPage = lazy(() => import('./pages/farmer/FarmerPage').then((m) => ({ default: m.FarmerPage })));
const ReplayPage = lazy(() => import('./pages/ReplayPage').then((m) => ({ default: m.ReplayPage })));
const ImpactPage = lazy(() => import('./pages/ImpactPage').then((m) => ({ default: m.ImpactPage })));
const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));

export function App() {
  return (
    <HashRouter>
      <Suspense fallback={<PageSkeleton />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<PoolsPage />} />
            <Route path="admin" element={<AdminPage />} />
            <Route path="protect" element={<FarmerPage />} />
            <Route path="replay" element={<ReplayPage />} />
            <Route path="impact" element={<ImpactPage />} />
            <Route path="about" element={<HomePage />} />
            <Route path="invest" element={<Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
