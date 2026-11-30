import React, { useMemo, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Edit3, Loader2, Plus, Search, Star, Trash2, X } from 'lucide-react';
import { ImageUploadField } from '../../components/admin/ImageUploadField';
import { useRestaurant } from '../../context/RestaurantContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  formatRupiah,
  generateSafeId,
  isSafeHttpUrl,
  sanitizeText,
  slugify,
} from '../../lib/pricing';
import type { MenuItem } from '../../types/restaurant';

export const AdminMenuItems: React.FC = () => {
  const {
    categories,
    menuItems,
    getCategoryName,
    getMenuPricing,
    isUsingInitialMenuBook,
    syncingMenuBook,
    syncMenuBookToFirestore,
  } = useRestaurant();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [price, setPrice] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [priceConfirmed, setPriceConfirmed] = useState(true);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (catFilter !== 'all' && item.categoryId !== catFilter) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menuItems, catFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setCategoryId(categories[0]?.id || '');
    setDescription('');
    setImageUrl('');
    setPrice('');
    setSortOrder(menuItems.length + 1);
    setIsAvailable(true);
    setIsBestSeller(false);
    setIsActive(true);
    setNeedsConfirmation(false);
    setPriceConfirmed(true);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEdit = (item: MenuItem) => {
    setEditing(item);
    setName(item.name);
    setSlug(item.slug);
    setCategoryId(item.categoryId);
    setDescription(item.description || '');
    setImageUrl(item.imageUrl || '');
    setPrice(item.priceConfirmed === false ? '' : String(item.price));
    setSortOrder(item.sortOrder ?? 0);
    setIsAvailable(item.isAvailable);
    setIsBestSeller(item.isBestSeller);
    setIsActive(item.isActive);
    setNeedsConfirmation(Boolean(item.needsConfirmation));
    setPriceConfirmed(item.priceConfirmed !== false);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = sanitizeText(name, 120);
    const cleanSlug = slugify(slug || cleanName).slice(0, 140);
    const cleanDesc = sanitizeText(description, 1000);
    const numericPrice = Number(price);

    if (!cleanName) {
      setFormError('Nama menu wajib diisi.');
      return;
    }
    if (!categoryId) {
      setFormError('Pilih kategori terlebih dahulu.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFormError('Harga harus berupa angka positif dalam Rupiah (lebih dari 0).');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await updateDoc(doc(db, 'menu_items', editing.id), {
          name: cleanName,
          slug: cleanSlug,
          description: cleanDesc,
          categoryId,
          imageUrl: imageUrl.trim(),
          price: Math.round(numericPrice),
          isAvailable,
          isBestSeller,
          isActive,
          needsConfirmation,
          priceConfirmed,
          sortOrder: Number(sortOrder) || 0,
          updatedAt: serverTimestamp(),
        });
      } else {
        const newId = generateSafeId('menu');
        await setDoc(doc(db, 'menu_items', newId), {
          id: newId,
          name: cleanName,
          slug: cleanSlug,
          description: cleanDesc,
          categoryId,
          imageUrl: imageUrl.trim(),
          price: Math.round(numericPrice),
          isAvailable,
          isBestSeller,
          isActive,
          needsConfirmation,
          priceConfirmed: true,
          sortOrder: Number(sortOrder) || 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setIsModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan menu.');
      handleFirestoreError(err, editing ? OperationType.UPDATE : OperationType.CREATE, 'menu_items');
    } finally {
      setSaving(false);
    }
  };

  const toggleFlag = async (
    item: MenuItem,
    field: 'isAvailable' | 'isBestSeller' | 'isActive'
  ) => {
    try {
      await updateDoc(doc(db, 'menu_items', item.id), {
        [field]: !item[field],
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `menu_items/${item.id}`);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'menu_items', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `menu_items/${deleteTarget.id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-white">Manajemen Menu</h1>
          <p className="text-sm text-[#B8B8B8]">
            Kelola hidangan berdasarkan buku menu asli Warung D’carik Soeper.
          </p>
        </div>
        <button
          type="button"
          disabled={categories.length === 0}
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#080808] text-xs font-semibold hover:bg-white/90 disabled:opacity-40 transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Menu</span>
        </button>
      </div>

      {isUsingInitialMenuBook && (
        <div className="p-4 rounded-2xl border border-white/20 bg-white/[0.04] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#D4D4D8]">
            Data buku menu awal siap disimpan ke Cloud Firestore agar seluruh perubahan tersimpan permanen.
          </p>
          <button
            type="button"
            disabled={syncingMenuBook}
            onClick={syncMenuBookToFirestore}
            className="px-4 py-2 rounded-xl bg-white text-[#080808] text-xs font-semibold shrink-0 cursor-pointer"
          >
            {syncingMenuBook ? 'Menyimpan...' : 'Simpan Buku Menu ke Firestore'}
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#B8B8B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama menu..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white placeholder:text-[#B8B8B8]/60 focus:outline-none focus:border-white/40"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
        >
          <option value="all">Semua Kategori</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Menu Table */}
      {filteredItems.length === 0 ? (
        <div className="liquid-glass-subtle rounded-2xl p-10 text-center text-sm text-[#B8B8B8]">
          {menuItems.length === 0
            ? 'Belum ada menu yang ditambahkan.'
            : 'Tidak ada menu yang cocok dengan filter.'}
        </div>
      ) : (
        <div className="liquid-glass-subtle rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-[#B8B8B8]">
                  <th className="py-3.5 px-4">Menu</th>
                  <th className="py-3.5 px-4">Kategori</th>
                  <th className="py-3.5 px-4 text-right">Harga</th>
                  <th className="py-3.5 px-4">Ketersediaan</th>
                  <th className="py-3.5 px-4">Best Seller</th>
                  <th className="py-3.5 px-4">Publikasi</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {filteredItems.map((item) => {
                  const pricing = getMenuPricing(item);
                  return (
                    <tr key={item.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {isSafeHttpUrl(item.imageUrl) ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-11 h-11 rounded-lg object-cover bg-[#151515] shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-lg bg-white/5 border border-white/10 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-white truncate max-w-[200px]">
                              {item.name}
                            </p>
                            {item.needsConfirmation && (
                              <p className="text-[11px] text-amber-300">Perlu konfirmasi</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#B8B8B8]">
                        {getCategoryName(item.categoryId)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num">
                        {item.priceConfirmed === false ? (
                          <span className="text-xs font-sans text-[#D4D4D8]">Perlu konfirmasi</span>
                        ) : pricing.hasActivePromo ? (
                          <div>
                            <span className="block text-white">{formatRupiah(pricing.finalPrice)}</span>
                            <span className="block text-[11px] text-[#B8B8B8] line-through">
                              {formatRupiah(pricing.normalPrice)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-white">{formatRupiah(item.price)}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => toggleFlag(item, 'isAvailable')}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                            item.isAvailable
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {item.isAvailable ? 'Tersedia' : 'Habis'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => toggleFlag(item, 'isBestSeller')}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs cursor-pointer ${
                            item.isBestSeller
                              ? 'bg-white text-[#080808] border border-white font-medium'
                              : 'bg-white/5 text-[#B8B8B8] border border-white/10'
                          }`}
                        >
                          <Star className="w-3 h-3" />
                          <span>{item.isBestSeller ? 'Ya' : 'Tidak'}</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => toggleFlag(item, 'isActive')}
                          className={`px-2.5 py-1 rounded-lg text-xs cursor-pointer ${
                            item.isActive
                              ? 'bg-white/15 text-white border border-white/25'
                              : 'bg-white/5 text-[#B8B8B8] border border-white/10'
                          }`}
                        >
                          {item.isActive ? 'Aktif' : 'Nonaktif'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            aria-label={`Edit ${item.name}`}
                            className="p-2 rounded-lg border border-white/10 hover:bg-white/10 text-[#B8B8B8] hover:text-white cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Hapus ${item.name}`}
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

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="liquid-glass max-w-2xl w-full rounded-3xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-white">
                {editing ? 'Edit Menu' : 'Tambah Menu Baru'}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">Nama Menu *</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!editing) setSlug(slugify(e.target.value));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">Kategori *</label>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">Harga Normal (Rp) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100000000}
                    step={100}
                    value={price}
                    onChange={(e) => {
                      setPrice(e.target.value);
                      if (Number(e.target.value) > 1) {
                        setPriceConfirmed(true);
                      }
                    }}
                    placeholder="25000"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-white/40"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">Slug URL</label>
                  <input
                    type="text"
                    maxLength={140}
                    value={slug}
                    onChange={(e) => setSlug(slugify(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-white/40"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">Urutan</label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-white/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#B8B8B8] mb-1">Deskripsi</label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <ImageUploadField
                label="Foto Makanan"
                value={imageUrl}
                onChange={setImageUrl}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex items-center gap-2.5 text-sm text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                  />
                  <span>Tersedia (Stok ada)</span>
                </label>
                <label className="flex items-center gap-2.5 text-sm text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isBestSeller}
                    onChange={(e) => setIsBestSeller(e.target.checked)}
                  />
                  <span>Tandai sebagai Best Seller</span>
                </label>
                <label className="flex items-center gap-2.5 text-sm text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <span>Aktif / Tampilkan ke publik</span>
                </label>
                <label className="flex items-center gap-2.5 text-sm text-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={needsConfirmation}
                    onChange={(e) => setNeedsConfirmation(e.target.checked)}
                  />
                  <span>Perlu konfirmasi ulang (teks foto buram)</span>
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
                  <span>Simpan Menu</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="liquid-glass max-w-md w-full rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-white">Hapus Menu?</h2>
            <p className="text-sm text-[#B8B8B8]">
              Anda yakin ingin menghapus <strong className="text-white">{deleteTarget.name}</strong> dari daftar menu?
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
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
