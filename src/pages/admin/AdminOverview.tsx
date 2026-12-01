import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { GlassIcon } from '../../components/GlassIcons';
import { useRestaurant } from '../../context/RestaurantContext';
import {
  formatDateTimeID,
  isPromoExpiringSoon,
  isPromotionCurrentlyActive,
} from '../../lib/pricing';

export const AdminOverview: React.FC = () => {
  const {
    categories,
    menuItems,
    promotions,
    packages,
    tiktokReviews,
    getMenuPricing,
    hasSavedSettings,
  } = useRestaurant();

  const stats = useMemo(() => {
    const activeMenus = menuItems.filter((m) => m.isActive).length;
    const unavailableMenus = menuItems.filter((m) => !m.isAvailable).length;
    const menusOnPromo = menuItems.filter((m) => getMenuPricing(m).hasActivePromo).length;
    const expiringPromos = promotions.filter(
      (p) => isPromotionCurrentlyActive(p) && isPromoExpiringSoon(p.endAt, 72)
    );
    const needsConfirmCount = menuItems.filter((m) => m.needsConfirmation).length;

    return {
      totalMenu: menuItems.length,
      totalCategories: categories.length,
      activeMenus,
      unavailableMenus,
      menusOnPromo,
      totalPackages: packages.length,
      totalReviews: tiktokReviews.length,
      expiringPromos,
      needsConfirmCount,
    };
  }, [categories, menuItems, promotions, packages, tiktokReviews, getMenuPricing]);

  const statCards = [
    { label: 'Total Menu', value: stats.totalMenu, icon: 'menu' as const },
    { label: 'Total Kategori', value: stats.totalCategories, icon: 'bookmark' as const },
    { label: 'Menu Aktif', value: stats.activeMenus, icon: 'check' as const },
    { label: 'Menu Habis', value: stats.unavailableMenus, icon: 'bell' as const },
    { label: 'Menu Sedang Promo', value: stats.menusOnPromo, icon: 'tag' as const },
    { label: 'Total Paket Makanan', value: stats.totalPackages, icon: 'package' as const },
    { label: 'Video Review TikTok', value: stats.totalReviews, icon: 'play' as const },
    { label: 'Promo Segera Berakhir', value: stats.expiringPromos.length, icon: 'clock' as const },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-white">Ringkasan Restoran</h1>
        <p className="text-sm text-[#B8B8B8] mt-1">
          Statistik langsung dari database Cloud Firestore Warung D’carik Soeper.
        </p>
      </div>

      {!hasSavedSettings && (
        <div className="p-4 rounded-2xl border border-amber-400/30 bg-amber-400/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-white">
                Pengaturan Restoran Belum Disimpan
              </p>
              <p className="text-xs text-amber-100/80">
                Lengkapi deskripsi restoran, alamat detail, jam operasional, dan nomor WhatsApp di menu Pengaturan Website.
              </p>
            </div>
          </div>
          <Link
            to="/admin/settings"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#080808] text-xs font-semibold shrink-0"
          >
            <span>Lengkapi Sekarang</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {stats.needsConfirmCount > 0 && (
        <div className="p-4 rounded-2xl border border-amber-400/30 bg-amber-400/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-amber-200">
            Terdapat <span className="font-mono-num font-semibold text-white">{stats.needsConfirmCount}</span> menu yang ditandai perlu konfirmasi admin terhadap buku menu asli.
          </p>
          <Link
            to="/admin/menu"
            className="text-xs font-semibold text-white underline underline-offset-4 shrink-0"
          >
            Tinjau Menu
          </Link>
        </div>
      )}

      {/* Real Firestore Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="liquid-glass-subtle rounded-2xl p-5 flex items-center justify-between gap-4"
          >
            <div>
              <p className="text-xs text-[#B8B8B8]">{card.label}</p>
              <p className="text-3xl font-mono-num font-semibold text-white mt-1.5">
                {card.value}
              </p>
            </div>
            <GlassIcon name={card.icon} size={42} />
          </div>
        ))}
      </div>

      {/* Expiring Promos & Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 liquid-glass-subtle rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              Promo Berakhir dalam 72 Jam
            </h2>
            <Link
              to="/admin/promotions"
              className="text-xs text-[#B8B8B8] hover:text-white"
            >
              Kelola Diskon →
            </Link>
          </div>
          {stats.expiringPromos.length === 0 ? (
            <p className="text-sm text-[#B8B8B8]">
              Tidak ada promo aktif yang akan berakhir dalam 72 jam ke depan.
            </p>
          ) : (
            <div className="divide-y divide-white/10">
              {stats.expiringPromos.map((promo) => (
                <div key={promo.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-white">{promo.name}</p>
                    <p className="text-xs text-[#B8B8B8]">
                      {promo.menuItemIds.length} menu terpilih
                    </p>
                  </div>
                  <span className="text-xs font-mono-num text-white">
                    Berakhir {formatDateTimeID(promo.endAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 liquid-glass-subtle rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Aksi Cepat</h2>
          <div className="grid grid-cols-1 gap-2.5">
            <Link
              to="/admin/categories"
              className="px-4 py-3 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-sm text-white flex items-center justify-between transition-colors"
            >
              <span>Kelola Kategori Menu</span>
              <ArrowRight className="w-4 h-4 text-[#B8B8B8]" />
            </Link>
            <Link
              to="/admin/menu"
              className="px-4 py-3 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-sm text-white flex items-center justify-between transition-colors"
            >
              <span>Tambah & Edit Menu</span>
              <ArrowRight className="w-4 h-4 text-[#B8B8B8]" />
            </Link>
            <Link
              to="/admin/packages"
              className="px-4 py-3 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-sm text-white flex items-center justify-between transition-colors"
            >
              <span>Buat Paket Makanan</span>
              <ArrowRight className="w-4 h-4 text-[#B8B8B8]" />
            </Link>
            <Link
              to="/admin/reviews"
              className="px-4 py-3 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-sm text-white flex items-center justify-between transition-colors"
            >
              <span>Kelola Gallery Review TikTok</span>
              <ArrowRight className="w-4 h-4 text-[#B8B8B8]" />
            </Link>
            <Link
              to="/admin/settings"
              className="px-4 py-3 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-sm text-white flex items-center justify-between transition-colors"
            >
              <span>Pengaturan Website & WhatsApp</span>
              <ArrowRight className="w-4 h-4 text-[#B8B8B8]" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
