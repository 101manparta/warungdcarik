import React, { useState } from 'react';
import { MessageCircle, Minus, Plus, Trash2, X } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { formatRupiah, normalizeWhatsappNumber } from '../lib/pricing';

export const CartDrawer: React.FC = () => {
  const {
    siteSettings,
    cart,
    cartTotal,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    clearCart,
    buildWhatsAppOrderUrl,
  } = useRestaurant();

  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');

  if (!isCartOpen) return null;

  const waDigits = normalizeWhatsappNumber(siteSettings.whatsapp);
  const waUrl = buildWhatsAppOrderUrl(customerName, notes);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang Pesanan WhatsApp"
      onClick={() => setIsCartOpen(false)}
    >
      <div
        className="w-full max-w-md h-full bg-[#0D0D0D] border-l border-white/15 flex flex-col justify-between shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-white">
              Ringkasan Pesanan
            </h2>
            <p className="text-xs text-[#B8B8B8]">
              Kirim pesanan langsung ke WhatsApp restoran
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Tutup keranjang"
            className="w-9 h-9 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {!siteSettings.whatsappOrderingEnabled ? (
            <div className="p-4 rounded-xl border border-white/10 bg-white/[0.03] text-sm text-[#B8B8B8]">
              Fitur pemesanan melalui WhatsApp sedang dinonaktifkan oleh pengelola restoran.
            </div>
          ) : !waDigits ? (
            <div className="p-4 rounded-xl border border-amber-400/30 bg-amber-400/10 text-sm text-amber-200">
              Nomor WhatsApp restoran belum dikonfigurasi oleh admin. Silakan lengkapi di Dashboard Admin → Pengaturan.
            </div>
          ) : cart.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#B8B8B8]">
              Belum ada menu yang dipilih. Pilih hidangan atau paket dari halaman Menu.
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {cart.map((entry) => (
                  <div
                    key={`${entry.type}-${entry.id}`}
                    className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {entry.name}
                      </p>
                      <p className="text-xs font-mono-num text-[#B8B8B8] mt-0.5">
                        {formatRupiah(entry.unitPrice)} × {entry.quantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(entry.type, entry.id, entry.quantity - 1)
                        }
                        aria-label="Kurangi"
                        className="w-7 h-7 rounded-lg border border-white/15 flex items-center justify-center text-white hover:bg-white/10 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-mono-num text-white">
                        {entry.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(entry.type, entry.id, entry.quantity + 1)
                        }
                        aria-label="Tambah"
                        className="w-7 h-7 rounded-lg border border-white/15 flex items-center justify-center text-white hover:bg-white/10 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-white/10 space-y-3">
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">
                    Nama Pemesan (Opsional)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Made"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/40"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">
                    Catatan Pesanan (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={250}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Contoh: Level pedas sedang, ambil pukul 13.00"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/40"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {cart.length > 0 && waDigits && siteSettings.whatsappOrderingEnabled && (
          <div className="p-6 border-t border-white/10 bg-[#111111] space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#B8B8B8]">Total Perkiraan</span>
              <span className="text-xl font-mono-num font-semibold text-white">
                {formatRupiah(cartTotal)}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={clearCart}
                aria-label="Kosongkan pesanan"
                className="p-3 rounded-xl border border-white/15 bg-white/5 text-[#B8B8B8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-[#080808] text-sm font-semibold hover:bg-white/90 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Kirim via WhatsApp
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
