import React, { useEffect } from 'react';
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AuthProvider } from './context/AuthContext';
import { RestaurantProvider } from './context/RestaurantContext';
import { AboutPage } from './pages/AboutPage';
import { HomePage } from './pages/HomePage';
import { LocationPage } from './pages/LocationPage';
import { MenuPage } from './pages/MenuPage';
import { AdminCategories } from './pages/admin/AdminCategories';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminMenuItems } from './pages/admin/AdminMenuItems';
import { AdminOverview } from './pages/admin/AdminOverview';
import { AdminPackages } from './pages/admin/AdminPackages';
import { AdminPromotions } from './pages/admin/AdminPromotions';
import { AdminSettings } from './pages/admin/AdminSettings';
import { AdminTikTokReviews } from './pages/admin/AdminTikTokReviews';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#080808] text-white">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <RestaurantProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/menu" element={<MenuPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/location" element={<LocationPage />} />
              </Route>

              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminDashboardPage />}>
                <Route index element={<AdminOverview />} />
                <Route path="categories" element={<AdminCategories />} />
                <Route path="menu" element={<AdminMenuItems />} />
                <Route path="promotions" element={<AdminPromotions />} />
                <Route path="packages" element={<AdminPackages />} />
                <Route path="reviews" element={<AdminTikTokReviews />} />
                <Route path="settings" element={<AdminSettings />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </RestaurantProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
