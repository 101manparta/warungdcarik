import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, UtensilsCrossed, X } from 'lucide-react';
import { CategoryPricingCards } from '../components/CategoryPricingCards';
import { GlassFolderCard } from '../components/GlassFolderCard';
import { GlassIcon } from '../components/GlassIcons';
import { MenuCard } from '../components/MenuCard';
import { MenuItemModal } from '../components/MenuItemModal';
import { useRestaurant } from '../context/RestaurantContext';
import {
  computePackagePricing,
  formatDateID,
  formatRupiah,
  isSafeHttpUrl,
  normalizeWhatsappNumber,
} from '../lib/pricing';
import type { MenuItem } from '../types/restaurant';

export const MenuPage: React.FC = () => {
  const {
    categories,
    menuItems,
    packages,
    siteSettings,
    isLoading,
    getMenuPricing,
    addPackageToCart,
    setIsCartOpen,
  } = useRestaurant();

  const [searchParams, setSearchParams] = useSearchParams();
  const selectedSlug = searchParams.get('kategori') || 'all';
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyPromo, setOnlyPromo] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories]
  );

  const activeMenuItems = useMemo(
    () => menuItems.filter((m) => m.isActive),
    [menuItems]
  );

  const activePackages = useMemo(
    () => packages.filter((p) => p.isActive),
    [packages]
  );

  const selectedCategoryObj = useMemo(
    () => activeCategories.find((c) => c.slug === selectedSlug) || null,
    [activeCategories, selectedSlug]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeMenuItems.filter((item) => {
      if (selectedCategoryObj && item.categoryId !== selectedCategoryObj.id) {
        return false;
      }
      if (onlyPromo && !getMenuPricing(item).hasActivePromo) {
        return false;
      }
      if (q) {
        const matchName = item.name.toLowerCase().includes(q);
        const matchDesc = (item.description || '').toLowerCase().includes(q);
        return matchName || matchDesc;
      }
      return true;
    });
  }, [activeMenuItems, selectedCategoryObj, onlyPromo, searchQuery, getMenuPricing]);

  const handleSelectCategory = (slug: string) => {
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') {
      next.delete('kategori');
    } else {
      next.set('kategori', slug);
    }
    setSearchParams(next, { replace: false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const waOrderReady =
    siteSettings.whatsappOrderingEnabled &&
    Boolean(normalizeWhatsappNumber(siteSettings.whatsapp));

  return (
    <div className="min-h-screen bg-[#080808] text-white pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/10">
          <div className="flex items-center gap-4">
            <GlassIcon name="menu" size={50} />
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#B8B8B8]">
                {siteSettings.restaurantName}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white tracking-tight">
                Daftar Menu
              </h1>
            </div>
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#B8B8B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama menu atau deskripsi..."
              aria-label="Cari menu"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white placeholder:text-[#B8B8B8]/60 focus:outline-none focus:border-white/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#B8B8B8] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Interactive Folder Category Selector (on desktop/tablet when categories exist) */}
        {activeCategories.length > 0 && (
          <div className="py-8 border-b border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#151515] border border-white/10 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleSelectCategory('all')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    selectedSlug === 'all'
                      ? 'bg-white text-[#080808]'
                      : 'text-[#B8B8B8] hover:text-white'
                  }`}
                >
                  Semua ({activeMenuItems.length})
                </button>
                {activeCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.slug)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      selectedSlug === cat.slug
                        ? 'bg-white text-[#080808]'
                        : 'text-[#B8B8B8] hover:text-white'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {!selectedCategoryObj && (
                <button
                  type="button"
                  onClick={() => setOnlyPromo((p) => !p)}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    onlyPromo
                      ? 'bg-white text-[#080808] border-white'
                      : 'bg-white/5 text-[#B8B8B8] border-white/15 hover:text-white'
                  }`}
                >
                  Sedang Promo
                </button>
              )}
            </div>

            {selectedSlug === 'all' && !searchQuery && !onlyPromo && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
                {activeCategories.map((cat) => (
                  <GlassFolderCard
                    key={cat.id}
                    category={cat}
                    items={activeMenuItems.filter((m) => m.categoryId === cat.id)}
                    onClick={() => handleSelectCategory(cat.slug)}
                    isSelected={selectedSlug === cat.slug}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Menu View: Pricing Theme when a Category Folder is clicked, or All Menu Grid */}
        {selectedCategoryObj && !isLoading ? (
          <CategoryPricingCards
            category={selectedCategoryObj}
            items={activeMenuItems.filter((item) => {
              if (item.categoryId !== selectedCategoryObj.id) return false;
              const q = searchQuery.trim().toLowerCase();
              if (!q) return true;
              return (
                item.name.toLowerCase().includes(q) ||
                (item.description || '').toLowerCase().includes(q)
              );
            })}
            onBack={() => {
              setOnlyPromo(false);
              handleSelectCategory('all');
            }}
            onSelectItem={(m) => setSelectedItem(m)}
            onlyPromo={onlyPromo}
            onToggleOnlyPromo={setOnlyPromo}
          />
        ) : (
          <section className="py-10">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                {selectedCategoryObj ? selectedCategoryObj.name : 'Semua Sajian'}
              </h2>
              <span className="text-xs font-mono-num text-[#B8B8B8]">
                {filteredItems.length} menu
              </span>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-80 rounded-2xl bg-white/[0.04] border border-white/10 animate-pulse"
                  />
                ))}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="liquid-glass-subtle rounded-3xl p-12 text-center">
                <UtensilsCrossed className="w-9 h-9 text-white/30 mx-auto mb-3" />
                <h3 className="font-display text-2xl font-semibold text-white">
                  {activeMenuItems.length === 0
                    ? 'Menu Belum Tersedia'
                    : 'Menu Tidak Ditemukan'}
                </h3>
                <p className="mt-2 text-sm text-[#B8B8B8] max-w-md mx-auto">
                  {activeMenuItems.length === 0
                    ? 'Daftar menu berdasarkan buku menu asli Warung D’carik Soeper dapat diinput oleh pengelola di Dashboard Admin.'
                    : 'Coba ubah kata kunci pencarian atau pilih kategori menu lainnya.'}
                </p>
                {(selectedSlug !== 'all' || searchQuery || onlyPromo) && (
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectCategory('all');
                      setSearchQuery('');
                      setOnlyPromo(false);
                    }}
                    className="mt-5 px-4 py-2 rounded-xl bg-white text-[#080808] text-xs font-semibold cursor-pointer"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredItems.map((item) => (
                  <MenuCard
                    key={item.id}
                    item={item}
                    onSelect={(m) => setSelectedItem(m)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Active Food Packages Section */}
        {activePackages.length > 0 && (
          <section className="pt-10 border-t border-white/10">
            <div className="flex items-center gap-3.5 mb-6">
              <GlassIcon name="package" size={42} />
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                  Paket Makanan
                </h2>
                <p className="text-xs text-[#B8B8B8]">
                  Kombinasi menu pilihan dengan harga paket khusus
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {activePackages.map((pkg) => {
                const pkgPricing = computePackagePricing(pkg);
                return (
                  <div
                    key={pkg.id}
                    className="liquid-glass rounded-2xl p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="flex flex-col sm:flex-row gap-4">
                      {isSafeHttpUrl(pkg.imageUrl) ? (
                        <img
                          src={pkg.imageUrl}
                          alt={pkg.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full sm:w-28 h-28 rounded-xl object-cover shrink-0 bg-[#151515]"
                        />
                      ) : (
                        <div className="w-full sm:w-28 h-28 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                          <GlassIcon name="package" size={40} />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs text-[#B8B8B8]">
                          <span>Paket</span>
                          {pkgPricing.hasActivePromo && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-white font-medium">
                                Hemat {formatRupiah(pkgPricing.savingsAmount)}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="font-display text-2xl font-semibold text-white mt-0.5">
                          {pkg.name}
                        </h3>
                        {pkg.description && (
                          <p className="text-xs text-[#B8B8B8] mt-1">{pkg.description}</p>
                        )}
                        <ul className="mt-2 space-y-0.5 text-xs text-[#B8B8B8]">
                          {pkg.items.map((entry, idx) => (
                            <li key={`${entry.menuItemId}-${idx}`}>
                              {entry.quantity}× {entry.name}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                      <div>
                        {pkgPricing.hasActivePromo ? (
                          <div className="flex items-baseline gap-2.5">
                            <span className="text-lg font-mono-num font-semibold text-white">
                              {formatRupiah(pkgPricing.finalPrice)}
                            </span>
                            <span className="text-xs font-mono-num text-[#B8B8B8] line-through">
                              {formatRupiah(pkgPricing.normalPrice)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-lg font-mono-num font-semibold text-white">
                            {formatRupiah(pkgPricing.normalPrice)}
                          </span>
                        )}
                        {pkg.endAt && pkgPricing.hasActivePromo && (
                          <p className="text-[11px] text-[#B8B8B8]">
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
                          Pesan
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <MenuItemModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </div>
  );
};
