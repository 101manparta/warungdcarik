import React, { useState } from 'react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { Edit3, Loader2, Plus, Trash2, X } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  formatDateTimeID,
  formatRupiah,
  generateSafeId,
  isPromotionCurrentlyActive,
  sanitizeText,
} from '../../lib/pricing';
import type { DiscountType, Promotion } from '../../types/restaurant';

function toLocalDateTimeInput(ts?: Timestamp | null): string {
  const date = ts ? ts.toDate() : new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export const AdminPromotions: React.FC = () => {
  const { promotions, menuItems } = useRestaurant();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Promotion | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Promotion | null>(null);

  const [name, setName] = useState('');
  const [discountType, setDiscountType] = useState<DiscountType>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [selectedMenuIds, setSelectedMenuIds] = useState<string[]>([]);
  const [startAtStr, setStartAtStr] = useState('');
  const [endAtStr, setEndAtStr] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const openCreate = () => {
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 3600 * 1000);
    setEditing(null);
    setName('');
    setDiscountType('percentage');
    setDiscountValue('10');
    setSelectedMenuIds([]);
    setStartAtStr(toLocalDateTimeInput(Timestamp.fromDate(now)));
    setEndAtStr(toLocalDateTimeInput(Timestamp.fromDate(nextWeek)));
    setIsActive(true);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEdit = (promo: Promotion) => {
    setEditing(promo);
    setName(promo.name);
    setDiscountType(promo.discountType);
    setDiscountValue(String(promo.discountValue));
    setSelectedMenuIds(promo.menuItemIds || []);
    setStartAtStr(toLocalDateTimeInput(promo.startAt));
    setEndAtStr(toLocalDateTimeInput(promo.endAt));
    setIsActive(promo.isActive);
    setFormError(null);
    setIsModalOpen(true);
  };

  const toggleMenuSelection = (id: string) => {
    setSelectedMenuIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = sanitizeText(name, 120);
    const numVal = Number(discountValue);

    if (!cleanName) {
      setFormError('Nama promo wajib diisi.');
      return;
    }
    if (selectedMenuIds.length === 0) {
      setFormError('Pilih minimal 1 menu yang mengikuti promo.');
      return;
    }
    if (selectedMenuIds.length > 50) {
      setFormError('Maksimal 50 menu dalam satu promo.');
      return;
    }
    if (!Number.isFinite(numVal) || numVal < 0) {
      setFormError('Nilai diskon tidak boleh negatif.');
      return;
    }
    if (discountType === 'percentage' && (numVal < 1 || numVal > 100)) {
      setFormError('Diskon persentase harus di antara 1% hingga 100%.');
      return;
    }

    const startDate = new Date(startAtStr);
    const endDate = new Date(endAtStr);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      setFormError('Tanggal mulai dan berakhir wajib valid.');
      return;
    }
    if (endDate.getTime() < startDate.getTime()) {
      setFormError('Tanggal berakhir harus setelah atau sama dengan tanggal mulai.');
      return;
    }

    // Validate against selected items' normal prices
    for (const id of selectedMenuIds) {
      const item = menuItems.find((m) => m.id === id);
      if (!item) continue;
      if (discountType === 'manual' && numVal > item.price) {
        setFormError(
          `Harga promo manual (${formatRupiah(numVal)}) tidak boleh lebih besar dari harga normal ${item.name} (${formatRupiah(item.price)}).`
        );
        return;
      }
      if (discountType === 'nominal' && numVal > item.price) {
        setFormError(
          `Potongan nominal (${formatRupiah(numVal)}) melebihi harga normal ${item.name} (${formatRupiah(item.price)}).`
        );
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        name: cleanName,
        menuItemIds: selectedMenuIds,
        discountType,
        discountValue: Math.round(numVal),
        startAt: Timestamp.fromDate(startDate),
        endAt: Timestamp.fromDate(endDate),
        isActive,
        updatedAt: serverTimestamp(),
      };

      if (editing) {
        await updateDoc(doc(db, 'promotions', editing.id), payload);
      } else {
        const newId = generateSafeId('promo');
        await setDoc(doc(db, 'promotions', newId), {
          id: newId,
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setIsModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan promo.');
      handleFirestoreError(err, editing ? OperationType.UPDATE : OperationType.CREATE, 'promotions');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'promotions', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `promotions/${deleteTarget.id}`);
    } finally {
      setSaving(false);
    }
  };

  const getPromoStatus = (promo: Promotion) => {
    if (!promo.isActive) return { label: 'Nonaktif', cls: 'text-[#B8B8B8] border-white/15 bg-white/5' };
    const now = Date.now();
    if (now < promo.startAt.toMillis()) {
      return { label: 'Terjadwal', cls: 'text-amber-300 border-amber-400/30 bg-amber-400/10' };
    }
    if (now > promo.endAt.toMillis()) {
      return { label: 'Kedaluwarsa', cls: 'text-rose-300 border-rose-400/30 bg-rose-400/10' };
    }
    return { label: 'Berlangsung', cls: 'text-emerald-300 border-emerald-400/30 bg-emerald-400/10' };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-white">Manajemen Diskon & Promo</h1>
          <p className="text-sm text-[#B8B8B8]">
            Atur promo persentase, potongan nominal, atau harga promo manual dengan validasi periode otomatis.
          </p>
        </div>
        <button
          type="button"
          disabled={menuItems.length === 0}
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#080808] text-xs font-semibold hover:bg-white/90 disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Promo</span>
        </button>
      </div>

      {promotions.length === 0 ? (
        <div className="liquid-glass-subtle rounded-2xl p-10 text-center text-sm text-[#B8B8B8]">
          Belum ada promo yang dibuat.
        </div>
      ) : (
        <div className="liquid-glass-subtle rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-[#B8B8B8]">
                  <th className="py-3.5 px-4">Nama Promo</th>
                  <th className="py-3.5 px-4">Tipe & Nilai</th>
                  <th className="py-3.5 px-4">Jumlah Menu</th>
                  <th className="py-3.5 px-4">Periode</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {promotions.map((promo) => {
                  const status = getPromoStatus(promo);
                  const activeNow = isPromotionCurrentlyActive(promo);
                  return (
                    <tr key={promo.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4 font-medium text-white">
                        {promo.name}
                        {activeNow && (
                          <span className="block text-[11px] text-white">Ditampilkan di publik</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-white">
                        {promo.discountType === 'percentage'
                          ? `${promo.discountValue}%`
                          : promo.discountType === 'nominal'
                          ? `-${formatRupiah(promo.discountValue)}`
                          : `Harga ${formatRupiah(promo.discountValue)}`}
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-[#B8B8B8]">
                        {promo.menuItemIds.length} menu
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono-num text-[#B8B8B8]">
                        <div>{formatDateTimeID(promo.startAt)}</div>
                        <div>s/d {formatDateTimeID(promo.endAt)}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-1 rounded-lg border text-xs ${status.cls}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(promo)}
                            className="p-2 rounded-lg border border-white/10 hover:bg-white/10 text-[#B8B8B8] hover:text-white cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(promo)}
                            className="p-2 rounded-lg border border-white/10 hover:bg-rose-500/15 text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="liquid-glass max-w-2xl w-full rounded-3xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-white">
                {editing ? 'Edit Promo' : 'Buat Promo Baru'}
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
                <label className="block text-xs text-[#B8B8B8] mb-1">Nama Promo *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Promo Makan Siang"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">Jenis Diskon</label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as DiscountType)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                  >
                    <option value="percentage">Persentase (1–100%)</option>
                    <option value="nominal">Potongan Nominal (Rp)</option>
                    <option value="manual">Harga Promo Manual (Rp)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">
                    {discountType === 'percentage'
                      ? 'Persentase Diskon (%)'
                      : discountType === 'nominal'
                      ? 'Potongan Harga (Rp)'
                      : 'Harga Promo Akhir (Rp)'}
                  </label>
                  <input
                    type="number"
                    required
                    min={discountType === 'percentage' ? 1 : 0}
                    max={discountType === 'percentage' ? 100 : 100000000}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-white/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">Tanggal & Jam Mulai</label>
                  <input
                    type="datetime-local"
                    required
                    value={startAtStr}
                    onChange={(e) => setStartAtStr(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-white/40"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">Tanggal & Jam Berakhir</label>
                  <input
                    type="datetime-local"
                    required
                    value={endAtStr}
                    onChange={(e) => setEndAtStr(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-white/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#B8B8B8] mb-2">
                  Pilih Menu yang Mengikuti Promo ({selectedMenuIds.length} dipilih)
                </label>
                <div className="max-h-48 overflow-y-auto rounded-xl border border-white/15 bg-[#111111] divide-y divide-white/10">
                  {menuItems.map((item) => {
                    const checked = selectedMenuIds.includes(item.id);
                    return (
                      <label
                        key={item.id}
                        className="flex items-center justify-between px-3.5 py-2.5 text-sm hover:bg-white/[0.03] cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleMenuSelection(item.id)}
                          />
                          <span className="text-white">{item.name}</span>
                        </div>
                        <span className="text-xs font-mono-num text-[#B8B8B8]">
                          {formatRupiah(item.price)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Aktifkan promo ini</span>
              </label>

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
                  <span>Simpan Promo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="liquid-glass max-w-md w-full rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-white">Hapus Promo?</h2>
            <p className="text-sm text-[#B8B8B8]">
              Anda yakin ingin menghapus promo <strong className="text-white">{deleteTarget.name}</strong>?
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
