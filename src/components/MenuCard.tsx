import React, { useState } from 'react';
import { Plus, UtensilsCrossed } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { formatRupiah, isSafeHttpUrl, normalizeWhatsappNumber } from '../lib/pricing';
import type { MenuItem } from '../types/restaurant';

interface MenuCardProps {
  item: MenuItem;
  onSelect: (item: MenuItem) => void;
}

export const MenuCard: React.FC<MenuCardProps> = ({ item, onSelect }) => {
  const { getCategoryName, getMenuPricing, siteSettings, addMenuToCart, setIsCartOpen } =
    useRestaurant();
  const [imgFailed, setImgFailed] = useState(false);

  const pricing = getMenuPricing(item);
  const categoryName = getCategoryName(item.categoryId);
  const hasValidImage = isSafeHttpUrl(item.imageUrl) && !imgFailed;
  const priceConfirmed = item.priceConfirmed !== false;
  const waOrderReady =
    siteSettings.whatsappOrderingEnabled &&
    Boolean(normalizeWhatsappNumber(siteSettings.whatsapp)) &&
    priceConfirmed;

  return (
    <article
      className="group liquid-glass-subtle rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:border-white/25"
    >
      <button
        type="button"
        onClick={() => onSelect(item)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#151515] text-left focus:outline-none cursor-pointer"
      >
        {hasValidImage ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
              !item.isAvailable ? 'grayscale opacity-50' : ''
            }`}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#1A1A1A] via-[#111111] to-[#080808] flex flex-col items-center justify-center p-6 text-center">
            <UtensilsCrossed className="w-8 h-8 text-white/25 mb-2" />
            <span className="text-xs text-white/45 line-clamp-1">{item.name}</span>
          </div>
        )}

        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#080808]/85 via-[#080808]/30 to-transparent"
          aria-hidden="true"
        />

        {!item.isAvailable && (
          <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
            <span className="px-3.5 py-1.5 rounded-lg bg-[#080808]/90 border border-white/20 text-xs font-medium text-white">
              Stok Habis
            </span>
          </div>
        )}
      </button>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#B8B8B8] mb-1.5">
            <span>{categoryName}</span>
            {item.isBestSeller && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-white font-semibold">Best Seller</span>
              </>
            )}
            {priceConfirmed && pricing.hasActivePromo && pricing.discountLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-white font-medium">{pricing.discountLabel}</span>
              </>
            )}
            {item.needsConfirmation && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#D4D4D8]">Perlu konfirmasi admin</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelect(item)}
            className="text-left w-full focus:outline-none cursor-pointer"
          >
            <h3 className="text-base sm:text-lg font-semibold text-white group-hover:text-white/90 transition-colors line-clamp-1">
              {item.name}
            </h3>
          </button>

          {item.description && (
            <p className="mt-1.5 text-xs sm:text-sm text-[#B8B8B8] line-clamp-2 leading-relaxed">
              {item.description}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-white/10 flex items-end justify-between gap-3">
          <div>
            {!priceConfirmed ? (
              <span className="text-xs font-medium text-[#D4D4D8]">
                Harga perlu konfirmasi admin
              </span>
            ) : pricing.hasActivePromo ? (
              <div className="flex flex-col">
                <span className="text-xs font-mono-num text-[#B8B8B8] line-through">
                  {formatRupiah(pricing.normalPrice)}
                </span>
                <span className="text-base font-mono-num font-semibold text-white">
                  {formatRupiah(pricing.finalPrice)}
                </span>
              </div>
            ) : (
              <span className="text-base font-mono-num font-semibold text-white">
                {formatRupiah(pricing.normalPrice)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSelect(item)}
              className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 text-xs font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
            >
              Detail
            </button>
            {waOrderReady && item.isAvailable && (
              <button
                type="button"
                onClick={() => {
                  addMenuToCart(item, 1);
                  setIsCartOpen(true);
                }}
                aria-label={`Tambah ${item.name} ke pesanan`}
                className="w-8 h-8 rounded-lg bg-white text-[#080808] flex items-center justify-center hover:bg-white/90 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
