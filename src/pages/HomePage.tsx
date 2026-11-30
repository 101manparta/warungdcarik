import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, Navigation, Plus, UtensilsCrossed } from 'lucide-react';
import { motion } from 'motion/react';
import { GlassFolderCard } from '../components/GlassFolderCard';
import { GlassIcon } from '../components/GlassIcons';
import { MenuCard } from '../components/MenuCard';
import { MenuItemModal } from '../components/MenuItemModal';
import {
  DEFAULT_ABOUT_ASSET,
  DEFAULT_HERO_ASSET,
  useRestaurant,
} from '../context/RestaurantContext';
import {
  computePackagePricing,
  formatDateID,
  formatRupiah,
  isPromotionCurrentlyActive,
  isSafeHttpUrl,
  normalizeWhatsappNumber,
} from '../lib/pricing';
import type { MenuItem } from '../types/restaurant';

export const HomePage: React.FC = () => {
  const {
    siteSettings,
    categories,
    menuItems,
    promotions,
    packages,
    isLoading,
    getMenuPricing,
    addPackageToCart,
    setIsCartOpen,
  } = useRestaurant();

  const navigate = useNavigate();
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories]
  );

  const activeMenuItems = useMemo(
    () => menuItems.filter((m) => m.isActive),
    [menuItems]
  );

  const bestSellers = useMemo(
    () => activeMenuItems.filter((m) => m.isBestSeller).slice(0, 6),
    [activeMenuItems]
  );

  const promoMenuItems = useMemo(
    () =>
      activeMenuItems
        .filter((m) => getMenuPricing(m).hasActivePromo)
        .slice(0, 4),
    [activeMenuItems, getMenuPricing]
  );

  const activePromotions = useMemo(
    () => promotions.filter((p) => isPromotionCurrentlyActive(p)),
    [promotions]
  );

  const activePackages = useMemo(
    () => packages.filter((p) => p.isActive).slice(0, 4),
    [packages]
  );

  const heroSrc = isSafeHttpUrl(siteSettings.heroImageUrl)
    ? siteSettings.heroImageUrl!
    : DEFAULT_HERO_ASSET;

  const aboutSrc = isSafeHttpUrl(siteSettings.aboutImageUrl)
    ? siteSettings.aboutImageUrl!
    : DEFAULT_ABOUT_ASSET;

  const waOrderReady =
    siteSettings.whatsappOrderingEnabled &&
    Boolean(normalizeWhatsappNumber(siteSettings.whatsapp));

  return (
    <div className="min-h-screen bg-[#080808] text-white">
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[86vh] flex items-end pt-24 pb-16 sm:pb-24 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={heroSrc}
            alt={siteSettings.restaurantName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-70"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/65 to-[#080808]/45"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#080808]/90 via-[#080808]/40 to-transparent"
            aria-hidden="true"
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <p className="text-xs sm:text-sm uppercase tracking-[0.2em] text-[#B8B8B8] mb-4">
              Sanur Kaja · Denpasar Selatan · Bali
            </p>
            <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.04] text-white text-balance">
              {siteSettings.restaurantName}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#B8B8B8] leading-relaxed max-w-xl">
              {siteSettings.tagline ||
                'Sajian kuliner pilihan di Sanur Kaja dengan daftar menu, promo, dan paket hidangan yang diperbarui langsung oleh restoran.'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-white text-[#080808] text-sm font-semibold hover:bg-white/90 transition-colors"
              >
                <span>Explore Menu</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/location"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl liquid-glass text-sm font-medium text-white hover:bg-white/10 transition-colors"
              >
                <MapPin className="w-4 h-4 text-white" />
                <span>Petunjuk Lokasi</span>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. MENU CATEGORIES — 3D LIQUID GLASS FOLDERS */}
      <section className="py-16 sm:py-24 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div className="flex items-center gap-4">
              <GlassIcon name="menu" size={48} />
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#B8B8B8]">
                  Koleksi Hidangan
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                  Kategori Menu
                </h2>
              </div>
            </div>
            <Link
              to="/menu"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B8B8B8] hover:text-white transition-colors"
            >
              <span>Semua Menu</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 rounded-3xl bg-white/[0.04] border border-white/10 animate-pulse"
                />
              ))}
            </div>
          ) : activeCategories.length === 0 ? (
            <div className="liquid-glass-subtle rounded-3xl p-10 text-center">
              <UtensilsCrossed className="w-8 h-8 text-white/35 mx-auto mb-3" />
              <h3 className="font-display text-2xl font-semibold text-white">
                Kategori Menu Belum Ditambahkan
              </h3>
              <p className="mt-2 text-sm text-[#B8B8B8] max-w-md mx-auto">
                Kategori dari buku menu asli Warung D’carik Soeper dapat ditambahkan oleh pengelola melalui Dashboard Admin.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {activeCategories.map((category) => {
                const catItems = activeMenuItems.filter(
                  (m) => m.categoryId === category.id
                );
                return (
                  <GlassFolderCard
                    key={category.id}
                    category={category}
                    items={catItems}
                    onClick={() => navigate(`/menu?kategori=${category.slug}`)}
                  />
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. BEST SELLER SECTION */}
      <section className="py-16 sm:py-24 border-t border-white/10 bg-[#0B0B0B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="flex items-center gap-4">
              <GlassIcon name="star" size={48} />
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#B8B8B8]">
                  Pilihan Favorit
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                  Best Seller
                </h2>
              </div>
            </div>
            <Link
              to="/menu"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B8B8B8] hover:text-white transition-colors"
            >
              <span>Jelajahi Menu Lengkap</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-80 rounded-2xl bg-white/[0.04] border border-white/10 animate-pulse"
                />
              ))}
            </div>
          ) : bestSellers.length === 0 ? (
            <div className="liquid-glass-subtle rounded-3xl p-10 text-center">
              <p className="text-sm text-[#B8B8B8]">
                Menu Best Seller akan tampil di sini setelah ditandai oleh admin melalui Dashboard Admin.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {bestSellers.map((item) => (
                <MenuCard
                  key={item.id}
                  item={item}
                  onSelect={(m) => setSelectedItem(m)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. SPECIAL OFFERS & PACKAGES */}
      <section className="py-16 sm:py-24 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="flex items-center gap-4">
              <GlassIcon name="tag" size={48} />
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#B8B8B8]">
                  Penawaran Aktif
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                  Special Offers & Paket
                </h2>
              </div>
            </div>
          </div>

          {activePromotions.length === 0 && activePackages.length === 0 ? (
            <div className="liquid-glass-subtle rounded-3xl p-10 text-center">
              <p className="text-sm text-[#B8B8B8]">
                Belum ada promo atau paket makanan yang sedang berlangsung saat ini.
              </p>
            </div>
          ) : (
            <div className="space-y-10">
              {promoMenuItems.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {promoMenuItems.map((item) => (
                    <MenuCard
                      key={item.id}
                      item={item}
                      onSelect={(m) => setSelectedItem(m)}
                    />
                  ))}
                </div>
              )}

              {activePackages.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {activePackages.map((pkg) => {
                    const pkgPricing = computePackagePricing(pkg);
                    return (
                      <div
                        key={pkg.id}
                        className="liquid-glass rounded-2xl p-6 flex flex-col justify-between gap-5"
                      >
                        <div className="flex flex-col sm:flex-row gap-5">
                          {isSafeHttpUrl(pkg.imageUrl) ? (
                            <img
                              src={pkg.imageUrl}
                              alt={pkg.name}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="w-full sm:w-32 h-32 rounded-xl object-cover shrink-0 bg-[#151515]"
                            />
                          ) : (
                            <div className="w-full sm:w-32 h-32 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                              <GlassIcon name="package" size={44} />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 text-xs text-[#B8B8B8] mb-1">
                              <span>Paket Hidangan</span>
                              {pkg.isBestSeller && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-white">Best Seller</span>
                                </>
                              )}
                              {pkgPricing.hasActivePromo && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-white">
                                    Hemat {formatRupiah(pkgPricing.savingsAmount)}
                                  </span>
                                </>
                              )}
                            </div>
                            <h3 className="font-display text-2xl font-semibold text-white">
                              {pkg.name}
                            </h3>
                            {pkg.description && (
                              <p className="mt-1 text-xs text-[#B8B8B8] line-clamp-2">
                                {pkg.description}
                              </p>
                            )}
                            <ul className="mt-2.5 space-y-1 text-xs text-[#B8B8B8]">
                              {pkg.items.map((entry, idx) => (
                                <li key={`${entry.menuItemId}-${idx}`}>
                                  {entry.quantity}× {entry.name}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
                          <div>
                            {pkgPricing.hasActivePromo ? (
                              <div className="flex items-baseline gap-2.5">
                                <span className="text-xl font-mono-num font-semibold text-white">
                                  {formatRupiah(pkgPricing.finalPrice)}
                                </span>
                                <span className="text-xs font-mono-num text-[#B8B8B8] line-through">
                                  {formatRupiah(pkgPricing.normalPrice)}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xl font-mono-num font-semibold text-white">
                                {formatRupiah(pkgPricing.normalPrice)}
                              </span>
                            )}
                            {pkg.endAt && pkgPricing.hasActivePromo && (
                              <p className="text-[11px] text-[#B8B8B8] mt-0.5">
                                Berlaku s/d {formatDateID(pkg.endAt)}
                              </p>
                            )}
                          </div>

                          {waOrderReady && (
                            <button
                              type="button"
                              onClick={() => {
                                addPackageToCart(pkg, 1);
                                setIsCartOpen(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#080808] text-xs font-semibold hover:bg-white/90 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Pesan Paket
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 5. ABOUT THE RESTAURANT */}
      <section className="py-16 sm:py-24 border-t border-white/10 bg-[#0B0B0B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 rounded-3xl overflow-hidden border border-white/12 bg-[#151515] min-h-[320px]">
              <img
                src={aboutSrc}
                alt={`Tentang ${siteSettings.restaurantName}`}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-4">
                <GlassIcon name="heart" size={46} />
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-[#B8B8B8]">
                    Tentang Kami
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                    {siteSettings.restaurantName}
                  </h2>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[#B8B8B8] leading-relaxed">
                {siteSettings.description ||
                  'Profil lengkap mengenai Warung D’carik Soeper dapat dilengkapi oleh pengelola restoran melalui Dashboard Admin tanpa informasi yang dibuat-buat.'}
              </p>

              <div className="pt-2">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/20 bg-white/5 text-sm font-medium text-white hover:bg-white/10 transition-colors"
                >
                  <span>Selengkapnya</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. LOCATION & GOOGLE MAPS */}
      <section className="py-16 sm:py-24 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 liquid-glass rounded-3xl p-7 sm:p-9 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <GlassIcon name="location" size={46} />
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-[#B8B8B8]">
                      Kunjungi Kami
                    </p>
                    <h2 className="font-display text-3xl font-semibold text-white">
                      Lokasi Restoran
                    </h2>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <p className="text-base font-medium text-white">
                    {siteSettings.restaurantName}
                  </p>
                  <p className="text-sm text-[#B8B8B8] leading-relaxed">
                    {siteSettings.address || 'Sanur Kaja, Denpasar Selatan, Bali'}
                  </p>
                  {siteSettings.openingHours && (
                    <p className="text-sm text-[#B8B8B8] pt-1">
                      Jam Buka: <span className="text-white">{siteSettings.openingHours}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {siteSettings.mapsUrl && isSafeHttpUrl(siteSettings.mapsUrl) && (
                  <a
                    href={siteSettings.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#080808] text-sm font-semibold hover:bg-white/90 transition-colors"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>Directions</span>
                  </a>
                )}
                <Link
                  to="/location"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/15 bg-white/5 text-sm font-medium text-white hover:bg-white/10 transition-colors"
                >
                  <span>Detail Lokasi</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-3xl overflow-hidden border border-white/15 bg-[#151515] min-h-[340px]">
              {siteSettings.mapsEmbedUrl && isSafeHttpUrl(siteSettings.mapsEmbedUrl) ? (
                <iframe
                  title={`Peta Lokasi ${siteSettings.restaurantName}`}
                  src={siteSettings.mapsEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full h-full min-h-[340px] border-0 grayscale contrast-125 opacity-90"
                />
              ) : (
                <div className="w-full h-full min-h-[340px] flex flex-col items-center justify-center p-8 text-center">
                  <MapPin className="w-8 h-8 text-white/40 mb-3" />
                  <p className="text-sm text-[#B8B8B8]">
                    Peta Google Maps dapat dikonfigurasi melalui Dashboard Admin.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <MenuItemModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </div>
  );
};
