import { Navigate, Route, Routes } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import SiteLayout from '../components/layout/SiteLayout';
import Loading from '../components/ui/Loading';
import HomePage from '../pages/HomePage';
import LoginPage from '../pages/LoginPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';
import NotFoundPage from '../pages/NotFoundPage';
import PlaceholderPage from '../pages/PlaceholderPage';
import ProtectedRoute from './ProtectedRoute';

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
        <Route path="marketplace" element={<PlaceholderPage title="The marketplace is getting ready." description="Soon you’ll be able to find books, bikes, lab gear and more from students on your campus." />} />
        <Route path="listings/:id" element={<PlaceholderPage title="Listing details are coming soon." description="The marketplace detail view will be available in Phase 2." />} />
        <Route element={<ProtectedRoute />}>
          <Route path="listings/new" element={<PlaceholderPage title="Post an item, soon." description="Listing creation is planned for Phase 2. Your account is ready; this page is not live yet." />} />
          <Route path="listings/:id/edit" element={<PlaceholderPage title="Listing editing is coming soon." description="Manage your existing listings here in Phase 2." />} />
          <Route path="dashboard" element={<PlaceholderPage title="Your dashboard is on its way." description="Your listings and exchange activity will come together here in Phase 2." />} />
          <Route path="my-listings" element={<PlaceholderPage title="Your listings, all in one place." description="Listing management will be available in Phase 2." />} />
          <Route path="requests" element={<PlaceholderPage title="Exchange requests are coming soon." description="Borrow, buy and donation requests will appear here in Phase 2." />} />
          <Route path="profile" element={<PlaceholderPage title="Your profile is coming soon." description="Profile settings will be available in Phase 2." />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
