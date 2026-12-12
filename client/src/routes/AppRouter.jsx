import { Navigate, Route, Routes } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import SiteLayout from '../components/layout/SiteLayout';
import Loading from '../components/ui/Loading';
import HomePage from '../pages/HomePage';
import LoginPage from '../pages/LoginPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';
import NotFoundPage from '../pages/NotFoundPage';
import ProtectedRoute from './ProtectedRoute';
import MarketplacePage from '../pages/MarketplacePage';
import ListingDetailPage from '../pages/ListingDetailPage';
import ListingFormPage from '../pages/ListingFormPage';
import DashboardPage from '../pages/DashboardPage';
import MyListingsPage from '../pages/MyListingsPage';
import RequestsPage from '../pages/RequestsPage';

function GuestRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <Loading label="Restoring your session…" />;
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
}

export default function AppRouter() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<GuestRoute><LoginPage /></GuestRoute>} />
        <Route path="register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
        <Route path="marketplace" element={<MarketplacePage />} />
        <Route path="listings/:id" element={<ListingDetailPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="listings/new" element={<ListingFormPage mode="create" />} />
          <Route path="listings/:id/edit" element={<ListingFormPage mode="edit" />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="my-listings" element={<MyListingsPage />} />
          <Route path="requests" element={<RequestsPage />} />
          <Route path="profile" element={<Navigate to="/dashboard" replace />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
