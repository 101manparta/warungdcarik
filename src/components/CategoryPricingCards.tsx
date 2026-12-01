import React, { useState } from 'react';
import { ArrowLeft, Check, Eye, Plus, UtensilsCrossed, X } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import {
  formatDateID,
  formatRupiah,
  isSafeHttpUrl,
  normalizeWhatsappNumber,
} from '../lib/pricing';
import type { Category, MenuItem } from '../types/restaurant';

interface CategoryPricingCardsProps {
  category: Category;
  items: MenuItem[];
  onBack: () => void;
  onSelectItem: (item: MenuItem) => void;
  onlyPromo: boolean;
  onToggleOnlyPromo: (next: boolean) => void;
}

interface PricingChecklistRow {
  label: string;
  included: boolean;
}

export const CategoryPricingCards: React.FC<CategoryPricingCardsProps> = ({
  category,
  items,
  onBack,
  onSelectItem,
  onlyPromo,
  onToggleOnlyPromo,
}) => {
  const { getMenuPricing, siteSettings, addMenuToCart, setIsCartOpen } = useRestaurant();
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const waDigits = normalizeWhatsappNumber(siteSettings.whatsapp);
  const waEnabled = siteSettings.whatsappOrderingEnabled && Boolean(waDigits);

  const visibleItems = onlyPromo
    ? items.filter((item) => item.isBestSeller || getMenuPricing(item).hasActivePromo)
    : items;

  const promoOrFeaturedCount = items.filter(
    (item) => item.isBestSeller || getMenuPricing(item).hasActivePromo
  ).length;

  return (
    <section className="py-6 sm:py-10">
      {/* Top Category Pricing Header (Back + Title + Segmented Toggle) */}
      <div className="liquid-glass rounded-3xl p-5 sm:p-7 mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <button
              type="button"
              onClick={onBack}
              aria-label="Kembali ke semua kategori"
              className="w-11 h-11 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white hover:text-[#080808] transition-colors shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#B8B8B8] mb-1">
                <span>Kategori Menu</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-white">{items.length} pilihan</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight text-balance">
                {category.name}
              </h2>
              {category.description && (
                <p className="mt-1 text-xs sm:text-sm text-[#B8B8B8] max-w-2xl">
                  {category.description}
                </p>
              )}
            </div>
          </div>

          {/* Right Segmented Mode Control (mirrors reference Annual/Monthly toggle) */}
          <div className="flex items-center gap-1 p-1 rounded-full bg-[#0D0D0F] border border-white/15 self-start md:self-center shrink-0">
            <button
              type="button"
              onClick={() => onToggleOnlyPromo(false)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                !onlyPromo
                  ? 'bg-white text-[#080808] shadow-sm'
                  : 'text-[#B8B8B8] hover:text-white'
              }`}
            >
              Semua ({items.length})
            </button>
            <button
              type="button"
              onClick={() => onToggleOnlyPromo(true)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                onlyPromo
                  ? 'bg-white text-[#080808] shadow-sm'
                  : 'text-[#B8B8B8] hover:text-white'
              }`}
            >
              Favorit & Promo ({promoOrFeaturedCount})
            </button>
          </div>
        </div>
      </div>

      {visibleItems.length === 0 ? (
        <div className="liquid-glass-subtle rounded-3xl p-12 text-center">
          <UtensilsCrossed className="w-8 h-8 text-white/35 mx-auto mb-3" />
          <h3 className="font-display text-2xl font-semibold text-white">
            Belum Ada Sajian Sesuai Filter
          </h3>
          <p className="mt-2 text-sm text-[#B8B8B8] max-w-md mx-auto">
            Coba tampilkan seluruh hidangan dalam kategori {category.name}.
          </p>
          <button
            type="button"
            onClick={() => onToggleOnlyPromo(false)}
            className="mt-5 px-5 py-2.5 rounded-full bg-white text-[#080808] text-xs font-semibold hover:bg-white/90 transition-colors cursor-pointer"
          >
            Tampilkan Semua Menu
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 items-stretch">
          {visibleItems.map((item) => {
            const pricing = getMenuPricing(item);
            const priceConfirmed = item.priceConfirmed !== false;
            const isFeaturedDark = item.isBestSeller || (priceConfirmed && pricing.hasActivePromo);
            const hasImage = isSafeHttpUrl(item.imageUrl) && !failedImages[item.id];
            const canOrderWa = waEnabled && item.isAvailable && priceConfirmed;

            const topStatusLabel = !item.isAvailable
              ? 'Stok Habis'
              : priceConfirmed && pricing.hasActivePromo && pricing.discountLabel
                ? pricing.discountLabel
                : item.isBestSeller
                  ? 'Best Seller'
                  : priceConfirmed
                    ? 'Tersedia'
                    : 'Konfirmasi';

            const checklist: PricingChecklistRow[] = [
              {
                label: item.isAvailable
                  ? 'Tersedia untuk dipesan'
                  : 'Stok sementara habis',
                included: item.isAvailable,
              },
              {
                label: priceConfirmed
                  ? 'Harga resmi terkonfirmasi'
                  : 'Harga perlu konfirmasi admin',
                included: priceConfirmed,
              },
              {
                label: item.isBestSeller
                  ? 'Rekomendasi Best Seller'
                  : 'Sajian reguler warung',
                included: item.isBestSeller,
              },
              {
                label:
                  priceConfirmed && pricing.hasActivePromo
                    ? `Promo aktif (${pricing.discountLabel || 'Harga Spesial'})`
                    : 'Harga normal berlaku',
                included: priceConfirmed && pricing.hasActivePromo,
              },
              {
                label: canOrderWa
                  ? 'Bisa dipesan langsung via WhatsApp'
                  : 'Tersedia untuk dilihat detailnya',
                included: canOrderWa,
              },
            ];

            return (
              <article
                key={item.id}
                className={`group relative rounded-[30px] p-2 flex flex-col transition-transform duration-200 ease-out hover:-translate-y-1 ${
                  isFeaturedDark
                    ? 'bg-gradient-to-b from-[#2A2923] via-[#1C1C1E] to-[#111113] border border-[#E7D8A8]/45 shadow-[0_24px_56px_-18px_rgba(231,216,168,0.22)]'
                    : 'bg-gradient-to-b from-[#F8F7F2] via-[#F2F0E6] to-[#E9E2C8] border border-white/50 shadow-[0_24px_52px_-22px_rgba(0,0,0,0.85)]'
                }`}
              >
                {/* Top Stepped Tab Bar (Category on left, Status Tab on top-right) */}
                <div className="flex items-center justify-between gap-3 px-4 pt-2 pb-2.5">
                  <span
                    className={`text-[11px] font-medium tracking-wide truncate ${
                      isFeaturedDark ? 'text-white/60' : 'text-[#151515]/55'
                    }`}
                  >
                    {category.name}
                  </span>
                  <span
                    className={`text-[11px] font-semibold tracking-wide whitespace-nowrap shrink-0 ${
                      isFeaturedDark ? 'text-[#F3E2A9]' : 'text-[#151515]'
                    }`}
                  >
                    {topStatusLabel}
                  </span>
                </div>

                {/* Inner Stepped Pricing Card Body */}
                <div
                  className={`flex-1 rounded-[22px] p-6 sm:p-7 flex flex-col justify-between gap-6 ${
                    isFeaturedDark
                      ? 'bg-gradient-to-b from-[#171719] via-[#121214] to-[#0B0B0D] text-white border border-white/10'
                      : 'bg-gradient-to-b from-white via-[#FAF9F4] to-[#F3EEDB] text-[#111111] border border-black/8'
                  }`}
                >
                  <div>
                    {/* Optional Dish Photo (only shown if admin uploaded/set a valid image) */}
                    {hasImage && (
                      <button
                        type="button"
                        onClick={() => onSelectItem(item)}
                        className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden mb-5 block focus:outline-none cursor-pointer"
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                            !item.isAvailable ? 'grayscale opacity-50' : ''
                          }`}
                        />
                      </button>
                    )}

                    {/* Item Title */}
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className="text-left w-full focus:outline-none cursor-pointer"
                    >
                      <h3
                        className={`font-display text-2xl sm:text-[26px] font-semibold leading-tight tracking-tight ${
                          isFeaturedDark
                            ? 'text-white group-hover:text-white/90'
                            : 'text-[#111111] group-hover:text-black/80'
                        }`}
                      >
                        {item.name}
                      </h3>
                    </button>

                    {/* Dominant Pricing Hero (mirrors "$26 $19 /porsi" lockup) */}
                    <div className="mt-4">
                      {!priceConfirmed ? (
                        <div className="space-y-1">
                          <span
                            className={`block font-display text-2xl font-semibold ${
                              isFeaturedDark ? 'text-[#F3E2A9]' : 'text-[#151515]'
                            }`}
                          >
                            Harga Konfirmasi
                          </span>
                          <span
                            className={`block text-xs ${
                              isFeaturedDark ? 'text-white/60' : 'text-[#151515]/60'
                            }`}
                          >
                            Menunggu konfirmasi harga dari admin warung
                          </span>
                        </div>
                      ) : pricing.hasActivePromo ? (
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                            <span
                              className={`text-xl sm:text-2xl font-mono-num line-through ${
                                isFeaturedDark ? 'text-white/40' : 'text-[#151515]/40'
                              }`}
                            >
                              {formatRupiah(pricing.normalPrice)}
                            </span>
                            <span
                              className={`text-3xl sm:text-[34px] font-mono-num font-bold tracking-tight ${
                                isFeaturedDark ? 'text-[#F3E2A9]' : 'text-[#111111]'
                              }`}
                            >
                              {formatRupiah(pricing.finalPrice)}
                            </span>
                            <span
                              className={`text-xs font-medium ${
                                isFeaturedDark ? 'text-white/60' : 'text-[#151515]/60'
                              }`}
                            >
                              / porsi
                            </span>
                          </div>
                          {pricing.activePromotion?.endAt && (
                            <p
                              className={`text-[11px] ${
                                isFeaturedDark ? 'text-white/60' : 'text-[#151515]/65'
                              }`}
                            >
                              {pricing.activePromotion.name} · s/d{' '}
                              {formatDateID(pricing.activePromotion.endAt)}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span
                            className={`text-3xl sm:text-[34px] font-mono-num font-bold tracking-tight ${
                              isFeaturedDark ? 'text-[#F3E2A9]' : 'text-[#111111]'
                            }`}
                          >
                            {formatRupiah(pricing.normalPrice)}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              isFeaturedDark ? 'text-white/60' : 'text-[#151515]/60'
                            }`}
                          >
                            / porsi
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Concise Dish Description */}
                    <p
                      className={`mt-3 text-xs sm:text-sm leading-relaxed line-clamp-3 ${
                        isFeaturedDark ? 'text-white/75' : 'text-[#151515]/75'
                      }`}
                    >
                      {item.description ||
                        `Hidangan kategori ${category.name} dari Warung D’carik Soeper.`}
                    </p>

                    {/* Dashed Separator */}
                    <div
                      className={`my-5 border-t border-dashed ${
                        isFeaturedDark ? 'border-white/15' : 'border-black/15'
                      }`}
                    />

                    {/* Checklist Feature Rows (mirrors check & cross rows in reference) */}
                    <ul className="space-y-2.5">
                      {checklist.map((row, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs">
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                              row.included
                                ? isFeaturedDark
                                  ? 'bg-[#E7D8A8] text-[#111111]'
                                  : 'bg-[#151515] text-white'
                                : isFeaturedDark
                                  ? 'bg-white/10 text-white/40'
                                  : 'bg-black/8 text-black/35'
                            }`}
                            aria-hidden="true"
                          >
                            {row.included ? (
                              <Check className="w-2.5 h-2.5 stroke-[2.75]" />
                            ) : (
                              <X className="w-2.5 h-2.5 stroke-[2.25]" />
                            )}
                          </span>
                          <span
                            className={
                              row.included
                                ? isFeaturedDark
                                  ? 'text-white/90'
                                  : 'text-[#151515]'
                                : isFeaturedDark
                                  ? 'text-white/45'
                                  : 'text-[#151515]/45'
                            }
                          >
                            {row.label}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Bottom Rounded Action Controls */}
                  <div className="pt-2 space-y-2">
                    {canOrderWa ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            addMenuToCart(item, 1);
                            setIsCartOpen(true);
                          }}
                          className={`w-full py-3 px-5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                            isFeaturedDark
                              ? 'bg-white text-[#080808] hover:bg-white/90'
                              : 'bg-[#111111] text-white hover:bg-black/85'
                          }`}
                        >
                          <Plus className="w-4 h-4" />
                          <span>Pesan Sekarang</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectItem(item)}
                          className={`w-full py-2 px-4 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            isFeaturedDark
                              ? 'text-white/75 hover:text-white hover:bg-white/5'
                              : 'text-[#151515]/70 hover:text-[#111111] hover:bg-black/5'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat Detail Menu</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectItem(item)}
                        className={`w-full py-3 px-5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          isFeaturedDark
                            ? 'bg-white text-[#080808] hover:bg-white/90'
                            : 'bg-white text-[#111111] border border-black/10 shadow-sm hover:bg-[#111111] hover:text-white'
                        }`}
                      >
                        <Eye className="w-4 h-4" />
                        <span>Lihat Detail Menu</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
