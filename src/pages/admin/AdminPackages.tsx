import React, { useState } from 'react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { Edit3, Loader2, Minus, Plus, Trash2, X } from 'lucide-react';
import { ImageUploadField } from '../../components/admin/ImageUploadField';
import { useRestaurant } from '../../context/RestaurantContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  computePackagePricing,
  formatRupiah,
  generateSafeId,
  sanitizeText,
} from '../../lib/pricing';
import type { FoodPackage, PackageItemEntry } from '../../types/restaurant';

function toLocalDateTimeInput(ts?: Timestamp | null): string {
  if (!ts) return '';
  const date = ts.toDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export const AdminPackages: React.FC = () => {
  const { packages, menuItems } = useRestaurant();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<FoodPackage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FoodPackage | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [items, setItems] = useState<PackageItemEntry[]>([]);
  const [normalPrice, setNormalPrice] = useState('');
  const [promotionalPrice, setPromotionalPrice] = useState('');
  const [startAtStr, setStartAtStr] = useState('');
  const [endAtStr, setEndAtStr] = useState('');
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setImageUrl('');
    setItems([]);
    setNormalPrice('');
    setPromotionalPrice('');
    setStartAtStr('');
    setEndAtStr('');
    setIsBestSeller(false);
    setIsActive(true);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEdit = (pkg: FoodPackage) => {
    setEditing(pkg);
    setName(pkg.name);
    setDescription(pkg.description || '');
    setImageUrl(pkg.imageUrl || '');
    setItems(pkg.items || []);
    setNormalPrice(String(pkg.normalPrice));
    setPromotionalPrice(
      typeof pkg.promotionalPrice === 'number' ? String(pkg.promotionalPrice) : ''
    );
    setStartAtStr(toLocalDateTimeInput(pkg.startAt));
    setEndAtStr(toLocalDateTimeInput(pkg.endAt));
    setIsBestSeller(pkg.isBestSeller);
    setIsActive(pkg.isActive);
    setFormError(null);
    setIsModalOpen(true);
  };

  const addItemToPkg = (menuItemId: string) => {
    const found = menuItems.find((m) => m.id === menuItemId);
    if (!found) return;
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.menuItemId === menuItemId);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...prev, { menuItemId: found.id, name: found.name, quantity: 1 }];
    });
  };

  const updateItemQty = (menuItemId: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.menuItemId !== menuItemId));
    } else {
      setItems((prev) =>
        prev.map((i) => (i.menuItemId === menuItemId ? { ...i, quantity: qty } : i))
      );
    }
  };

  const suggestedTotal = items.reduce((sum, entry) => {
    const m = menuItems.find((x) => x.id === entry.menuItemId);
    return sum + (m ? m.price * entry.quantity : 0);
  }, 0);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = sanitizeText(name, 120);
    const cleanDesc = sanitizeText(description, 1000);
    const norm = Number(normalPrice);
    const promo = promotionalPrice.trim() ? Number(promotionalPrice) : null;

    if (!cleanName) {
      setFormError('Nama paket wajib diisi.');
      return;
    }
    if (items.length === 0) {
      setFormError('Tambahkan minimal 1 menu ke dalam isi paket.');
      return;
    }
    if (!Number.isFinite(norm) || norm <= 0) {
      setFormError('Harga normal paket harus lebih besar dari 0.');
      return;
    }
    if (promo !== null && (!Number.isFinite(promo) || promo < 0 || promo > norm)) {
      setFormError('Harga promo harus >= 0 dan tidak melebihi harga normal paket.');
      return;
    }

    const startTs = startAtStr ? Timestamp.fromDate(new Date(startAtStr)) : null;
    const endTs = endAtStr ? Timestamp.fromDate(new Date(endAtStr)) : null;
    if (startTs && endTs && endTs.toMillis() < startTs.toMillis()) {
      setFormError('Tanggal berakhir promo paket tidak boleh sebelum tanggal mulai.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: cleanName,
        description: cleanDesc,
        imageUrl: imageUrl.trim(),
        items,
        normalPrice: Math.round(norm),
        promotionalPrice: promo !== null ? Math.round(promo) : null,
        startAt: startTs,
        endAt: endTs,
        isBestSeller,
        isActive,
        updatedAt: serverTimestamp(),
      };

      if (editing) {
        await updateDoc(doc(db, 'packages', editing.id), payload);
      } else {
        const newId = generateSafeId('pkg');
        await setDoc(doc(db, 'packages', newId), {
          id: newId,
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setIsModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan paket.');
      handleFirestoreError(err, editing ? OperationType.UPDATE : OperationType.CREATE, 'packages');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'packages', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `packages/${deleteTarget.id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-white">Manajemen Paket Makanan</h1>
          <p className="text-sm text-[#B8B8B8]">
            Buat paket kombinasi makanan & minuman lengkap dengan harga promo dan perhitungan hemat.
          </p>
        </div>
        <button
          type="button"
          disabled={menuItems.length === 0}
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#080808] text-xs font-semibold hover:bg-white/90 disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Paket</span>
        </button>
      </div>

      {packages.length === 0 ? (
        <div className="liquid-glass-subtle rounded-2xl p-10 text-center text-sm text-[#B8B8B8]">
          Belum ada paket makanan yang dibuat oleh admin.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {packages.map((pkg) => {
            const pricing = computePackagePricing(pkg);
            return (
              <div key={pkg.id} className="liquid-glass-subtle rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#B8B8B8]">
                      <span>{pkg.isActive ? 'Aktif' : 'Nonaktif'}</span>
                      {pkg.isBestSeller && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-white">Best Seller</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-white mt-0.5">
                      {pkg.name}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(pkg)}
                      className="p-2 rounded-lg border border-white/10 hover:bg-white/10 text-[#B8B8B8] hover:text-white cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(pkg)}
                      className="p-2 rounded-lg border border-white/10 hover:bg-rose-500/15 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <ul className="space-y-1 text-xs text-[#B8B8B8]">
                  {pkg.items.map((item, idx) => (
                    <li key={`${item.menuItemId}-${idx}`}>
                      {item.quantity}× {item.name}
                    </li>
                  ))}
                </ul>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                  <div>
                    <span className="text-lg font-mono-num font-semibold text-white">
                      {formatRupiah(pricing.finalPrice)}
                    </span>
                    {pricing.hasActivePromo && (
                      <span className="ml-2 text-xs font-mono-num text-[#B8B8B8] line-through">
                        {formatRupiah(pricing.normalPrice)}
                      </span>
                    )}
                  </div>
                  {pricing.hasActivePromo && (
                    <span className="text-xs font-mono-num text-white">
                      Hemat {formatRupiah(pricing.savingsAmount)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="liquid-glass max-w-2xl w-full rounded-3xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-white">
                {editing ? 'Edit Paket Makanan' : 'Buat Paket Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-lg border border-white/15 flex items-center justify-center text-[#B8B8B8] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs text-[#B8B8B8] mb-1">Nama Paket *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <div>
                <label className="block text-xs text-[#B8B8B8] mb-1">Deskripsi Paket</label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                />
              </div>

              {/* Menu Item Builder */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs text-[#B8B8B8]">Isi Paket *</label>
                  <span className="text-xs font-mono-num text-[#B8B8B8]">
                    Total satuan: {formatRupiah(suggestedTotal)}
                  </span>
                </div>

                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) addItemToPkg(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                >
                  <option value="">+ Tambahkan menu ke paket...</option>
                  {menuItems.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({formatRupiah(m.price)})
                    </option>
                  ))}
                </select>

                {items.length > 0 && (
                  <div className="rounded-xl border border-white/15 bg-[#111111] divide-y divide-white/10">
                    {items.map((entry) => (
                      <div
                        key={entry.menuItemId}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="text-white truncate">{entry.name}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateItemQty(entry.menuItemId, entry.quantity - 1)}
                            className="w-7 h-7 rounded-lg border border-white/15 flex items-center justify-center text-white cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center font-mono-num text-xs">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateItemQty(entry.menuItemId, entry.quantity + 1)}
                            className="w-7 h-7 rounded-lg border border-white/15 flex items-center justify-center text-white cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">Harga Normal Paket (Rp) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100000000}
                    value={normalPrice}
                    onChange={(e) => setNormalPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-white/40"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">Harga Promo Paket (Opsional)</label>
                  <input
                    type="number"
                    min={0}
                    max={100000000}
                    value={promotionalPrice}
                    onChange={(e) => setPromotionalPrice(e.target.value)}
                    placeholder="Kosongkan jika tidak promo"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-white/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">Mulai Promo (Opsional)</label>
                  <input
                    type="datetime-local"
                    value={startAtStr}
                    onChange={(e) => setStartAtStr(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-white/40"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">Akhir Promo (Opsional)</label>
                  <input
                    type="datetime-local"
                    value={endAtStr}
                    onChange={(e) => setEndAtStr(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-white/40"
                  />
                </div>
              </div>

              <ImageUploadField label="Gambar Paket" value={imageUrl} onChange={setImageUrl} />

              <div className="flex flex-wrap gap-5 pt-1">
                <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isBestSeller}
                    onChange={(e) => setIsBestSeller(e.target.checked)}
                  />
                  <span>Best Seller</span>
                </label>
                <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <span>Aktif / Tampilkan</span>
                </label>
              </div>

              {formError && <p className="text-xs text-rose-400">{formError}</p>}

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-white/15 text-xs text-[#B8B8B8] hover:text-white cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#080808] text-xs font-semibold hover:bg-white/90 disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Simpan Paket</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="liquid-glass max-w-md w-full rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-white">Hapus Paket?</h2>
            <p className="text-sm text-[#B8B8B8]">
              Anda yakin ingin menghapus paket <strong className="text-white">{deleteTarget.name}</strong>?
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-white/15 text-xs text-white cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={confirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-semibold hover:bg-rose-600 cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
