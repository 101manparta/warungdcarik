import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { DEFAULT_LOGO_ASSET, useRestaurant } from '../context/RestaurantContext';
import { isSafeHttpUrl, normalizeWhatsappNumber } from '../lib/pricing';

export const Navbar: React.FC = () => {
  const { siteSettings, cartCount, setIsCartOpen } = useRestaurant();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const logoSrc = isSafeHttpUrl(siteSettings.logoUrl)
    ? siteSettings.logoUrl!
    : DEFAULT_LOGO_ASSET;

  const waReady =
    siteSettings.whatsappOrderingEnabled &&
    Boolean(normalizeWhatsappNumber(siteSettings.whatsapp));

  const navItems = [
    { to: '/', label: 'Home' },
    { to: '/menu', label: 'Menu' },
    { to: '/about', label: 'About' },
    { to: '/location', label: 'Location' },
  ];

  return (
    <header className="fixed top-0 inset-x-0 z-40 liquid-glass-nav">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          className="flex items-center gap-3 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-lg"
        >
          <span className="w-9 h-9 rounded-full bg-white p-0.5 overflow-hidden shrink-0 border border-white/25">
            <img
              src={logoSrc}
              alt={siteSettings.restaurantName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover rounded-full"
            />
          </span>
          <span className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
            {siteSettings.restaurantName}
          </span>
        </Link>

        {/* Zone 2: 4 Clean Single-Line Nav Links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#B8B8B8]"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative py-1 whitespace-nowrap shrink-0 transition-colors duration-200 hover:text-white ${
                  isActive ? 'text-white' : 'text-[#B8B8B8]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  <span
                    className={`absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-white transition-transform duration-200 origin-left ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          {waReady && cartCount > 0 ? (
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#080808] text-xs sm:text-sm font-semibold hover:bg-white/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="font-mono-num">Pesanan ({cartCount})</span>
            </button>
          ) : (
            <Link
              to={location.pathname === '/menu' ? '/location' : '/menu'}
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-xl bg-white text-[#080808] text-xs sm:text-sm font-semibold hover:bg-white/90 transition-colors whitespace-nowrap shrink-0"
            >
              {location.pathname === '/menu' ? 'Lihat Lokasi' : 'Explore Menu'}
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
            className="md:hidden w-10 h-10 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#080808]/95 backdrop-blur-2xl px-4 py-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-white/12 text-white'
                    : 'text-[#B8B8B8] hover:text-white hover:bg-white/5'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          {waReady && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setIsCartOpen(true);
              }}
              className="w-full mt-2 flex items-center justify-between px-3 py-2.5 rounded-xl bg-white text-[#080808] text-sm font-semibold cursor-pointer"
            >
              <span>Keranjang Pesanan</span>
              <span className="font-mono-num">{cartCount} item</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
};
