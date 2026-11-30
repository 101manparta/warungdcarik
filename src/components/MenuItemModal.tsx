import React, { useState } from 'react';
import { MessageCircle, Minus, Plus, UtensilsCrossed, X } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import {
  formatDateID,
  formatRupiah,
  isSafeHttpUrl,
  normalizeWhatsappNumber,
} from '../lib/pricing';
import type { MenuItem } from '../types/restaurant';

interface MenuItemModalProps {
  item: MenuItem | null;
  onClose: () => void;
}

export const MenuItemModal: React.FC<MenuItemModalProps> = ({ item, onClose }) => {
  const { getCategoryName, getMenuPricing, siteSettings, addMenuToCart, setIsCartOpen } =
    useRestaurant();
  const [qty, setQty] = useState(1);
  const [imgFailed, setImgFailed] = useState(false);

  if (!item) return null;

  const pricing = getMenuPricing(item);
  const categoryName = getCategoryName(item.categoryId);
  const hasValidImage = isSafeHttpUrl(item.imageUrl) && !imgFailed;
  const priceConfirmed = item.priceConfirmed !== false;
  const waDigits = normalizeWhatsappNumber(siteSettings.whatsapp);
  const waEnabled = siteSettings.whatsappOrderingEnabled;

  const handleAddOrder = () => {
    if (!item.isAvailable || !waEnabled || !waDigits || !priceConfirmed) return;
    addMenuToCart(item, qty);
    onClose();
    setIsCartOpen(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="menu-detail-title"
      onClick={onClose}
    >
      <div
        className="liquid-glass max-w-2xl w-full rounded-3xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/10] w-full bg-[#151515] shrink-0">
          {hasValidImage ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1C1C1C] to-[#0B0B0B] flex flex-col items-center justify-center">
              <UtensilsCrossed className="w-10 h-10 text-white/30 mb-2" />
              <span className="text-xs text-white/50">Foto hidangan belum diunggah</span>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail menu"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/65 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-white hover:text-[#080808] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 overflow-y-auto space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#B8B8B8] mb-2">
              <span>{categoryName}</span>
              <span aria-hidden="true">·</span>
              <span className={item.isAvailable ? 'text-white' : 'text-neutral-400'}>
                {item.isAvailable ? 'Tersedia' : 'Stok Habis'}
              </span>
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
            </div>

            <h2
              id="menu-detail-title"
              className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight"
            >
              {item.name}
            </h2>
          </div>

          {(item.needsConfirmation || !priceConfirmed) && (
            <div className="p-3.5 rounded-xl border border-white/20 bg-white/[0.05] text-xs text-[#D4D4D8] leading-relaxed">
              Catatan: Sebagian teks atau harga menu pada foto referensi kurang jelas sehingga ditandai perlu konfirmasi admin sebelum pemesanan daring.
            </div>
          )}

          <p className="text-sm sm:text-base text-[#B8B8B8] leading-relaxed">
            {item.description || 'Deskripsi hidangan belum ditambahkan oleh admin.'}
          </p>

          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="block text-xs text-[#B8B8B8] mb-1">Harga</span>
              {!priceConfirmed ? (
                <span className="text-base font-medium text-white">
                  Perlu Konfirmasi Admin
                </span>
              ) : pricing.hasActivePromo && pricing.activePromotion ? (
                <div className="space-y-1">
                  <div className="flex items-baseline gap-3">
                    <span className="text-2xl font-mono-num font-semibold text-white">
                      {formatRupiah(pricing.finalPrice)}
                    </span>
                    <span className="text-sm font-mono-num text-[#B8B8B8] line-through">
                      {formatRupiah(pricing.normalPrice)}
                    </span>
                  </div>
                  <p className="text-xs text-[#D4D4D8]">
                    {pricing.activePromotion.name} · Berlaku {formatDateID(pricing.activePromotion.startAt)} s/d{' '}
                    {formatDateID(pricing.activePromotion.endAt)}
                  </p>
                </div>
              ) : (
                <span className="text-2xl font-mono-num font-semibold text-white">
                  {formatRupiah(pricing.normalPrice)}
                </span>
              )}
            </div>

            {waEnabled && (
              <div className="flex items-center gap-3">
                {!priceConfirmed ? (
                  <span className="text-xs text-[#B8B8B8]">
                    Menunggu konfirmasi harga
                  </span>
                ) : waDigits ? (
                  item.isAvailable ? (
                    <>
                      <div className="inline-flex items-center rounded-xl border border-white/15 bg-white/5">
                        <button
                          type="button"
                          onClick={() => setQty((q) => Math.max(1, q - 1))}
                          aria-label="Kurangi jumlah"
                          className="w-9 h-9 flex items-center justify-center text-white hover:bg-white/10 rounded-l-xl cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center text-sm font-mono-num text-white">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQty((q) => Math.min(50, q + 1))}
                          aria-label="Tambah jumlah"
                          className="w-9 h-9 flex items-center justify-center text-white hover:bg-white/10 rounded-r-xl cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddOrder}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#080808] text-sm font-semibold hover:bg-white/90 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Pesan via WhatsApp
                      </button>
                    </>
                  ) : (
                    <span className="text-xs text-[#B8B8B8]">Menu sedang habis</span>
                  )
                ) : (
                  <span className="text-xs text-[#B8B8B8]">
                    Nomor WhatsApp belum dikonfigurasi
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
