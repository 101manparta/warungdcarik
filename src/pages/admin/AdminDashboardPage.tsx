import React, { useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package as PackageIcon,
  Percent,
  Settings,
  UtensilsCrossed,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_LOGO_ASSET } from '../../context/RestaurantContext';

export const AdminDashboardPage: React.FC = () => {
  const { user, isAuthReady, isAdmin, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-white/60" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  const navItems = [
    { to: '/admin', label: 'Ringkasan', icon: LayoutDashboard, end: true },
    { to: '/admin/categories', label: 'Kategori', icon: FolderKanban, end: false },
    { to: '/admin/menu', label: 'Menu Makanan', icon: UtensilsCrossed, end: false },
    { to: '/admin/promotions', label: 'Diskon & Promo', icon: Percent, end: false },
    { to: '/admin/packages', label: 'Paket Makanan', icon: PackageIcon, end: false },
    { to: '/admin/reviews', label: 'Gallery Review TikTok', icon: Video, end: false },
    { to: '/admin/settings', label: 'Pengaturan Website', icon: Settings, end: false },
  ];

  const currentPageTitle =
    navItems.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))
      ?.label || 'Dashboard';

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between p-5">
      <div className="space-y-6">
        <div className="flex items-center gap-3 px-1">
          <span className="w-9 h-9 rounded-full bg-white p-0.5 overflow-hidden border border-white/25 shrink-0">
            <img
              src={DEFAULT_LOGO_ASSET}
              alt="Warung D’carik Soeper"
              className="w-full h-full object-cover rounded-full"
            />
          </span>
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold text-white truncate">
              D’carik Soeper
            </p>
            <p className="text-[11px] text-[#B8B8B8] truncate">Admin Panel</p>
          </div>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-white text-[#080808]'
                      : 'text-[#B8B8B8] hover:text-white hover:bg-white/5'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-white/10 space-y-3">
        <div className="px-2">
          <p className="text-[11px] uppercase tracking-wider text-[#B8B8B8]">Admin Aktif</p>
          <p className="text-xs text-white truncate mt-0.5">{user.email}</p>
        </div>

        <Link
          to="/"
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-xs font-medium text-white hover:bg-white/10 transition-colors"
        >
          <span>Lihat Website</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>

        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-white/10 text-xs font-medium text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#080808] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-white/10 bg-[#0B0B0B] sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm lg:hidden flex"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="w-64 h-full bg-[#0B0B0B] border-r border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end p-3 pb-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="w-8 h-8 rounded-lg border border-white/15 flex items-center justify-center text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 sm:px-8 border-b border-white/10 bg-[#080808]/90 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka navigasi admin"
              className="lg:hidden w-9 h-9 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center text-white"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs sm:text-sm text-[#B8B8B8] flex items-center gap-2">
              <span>Admin</span>
              <span aria-hidden="true">/</span>
              <span className="text-white font-medium">{currentPageTitle}</span>
            </div>
          </div>

          <Link
            to="/menu"
            className="px-3.5 py-1.5 rounded-lg border border-white/15 bg-white/5 text-xs text-white hover:bg-white/10 transition-colors whitespace-nowrap"
          >
            Pratinjau Menu Publik
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
