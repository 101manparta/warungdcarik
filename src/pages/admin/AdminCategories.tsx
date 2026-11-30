import React, { useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Edit3, Loader2, Plus, Trash2, X } from 'lucide-react';
import { ImageUploadField } from '../../components/admin/ImageUploadField';
import { useRestaurant } from '../../context/RestaurantContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { generateSafeId, isSafeHttpUrl, sanitizeText, slugify } from '../../lib/pricing';
import type { Category } from '../../types/restaurant';

export const AdminCategories: React.FC = () => {
  const { categories, menuItems } = useRestaurant();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setDescription('');
    setImageUrl('');
    setSortOrder(categories.length + 1);
    setIsActive(true);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || '');
    setImageUrl(cat.imageUrl || '');
    setSortOrder(cat.sortOrder ?? 0);
    setIsActive(cat.isActive);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanName = sanitizeText(name, 80);
    const cleanSlug = slugify(slug || cleanName).slice(0, 100);
    const cleanDesc = sanitizeText(description, 300);

    if (!cleanName) {
      setFormError('Nama kategori wajib diisi.');
      return;
    }
    if (sortOrder < 0 || !Number.isInteger(Number(sortOrder))) {
      setFormError('Urutan harus berupa bilangan bulat 0 atau lebih.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        const ref = doc(db, 'categories', editing.id);
        await updateDoc(ref, {
          name: cleanName,
          slug: cleanSlug,
          description: cleanDesc,
          imageUrl: imageUrl.trim(),
          sortOrder: Number(sortOrder),
          isActive,
          updatedAt: serverTimestamp(),
        });
      } else {
        const newId = generateSafeId('cat');
        const ref = doc(db, 'categories', newId);
        await setDoc(ref, {
          id: newId,
          name: cleanName,
          slug: cleanSlug,
          description: cleanDesc,
          imageUrl: imageUrl.trim(),
          sortOrder: Number(sortOrder),
          isActive,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setIsModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan kategori.');
      handleFirestoreError(err, editing ? OperationType.UPDATE : OperationType.CREATE, 'categories');
    } finally {
      setSaving(false);
    }
  };

  const linkedMenuCount = (categoryId: string) =>
    menuItems.filter((m) => m.categoryId === categoryId).length;

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    if (linkedMenuCount(deleteTarget.id) > 0) {
      return;
    }
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'categories', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `categories/${deleteTarget.id}`);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (cat: Category) => {
    try {
      await updateDoc(doc(db, 'categories', cat.id), {
        isActive: !cat.isActive,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `categories/${cat.id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-white">Manajemen Kategori</h1>
          <p className="text-sm text-[#B8B8B8]">
            Atur kategori folder menu, gambar sampul, urutan, dan visibilitasnya.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#080808] text-xs font-semibold hover:bg-white/90 transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Kategori</span>
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="liquid-glass-subtle rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm text-[#B8B8B8]">
            Belum ada kategori menu di database. Buat kategori pertama sesuai buku menu restoran.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-xl bg-white text-[#080808] text-xs font-semibold cursor-pointer"
          >
            Buat Kategori Pertama
          </button>
        </div>
      ) : (
        <div className="liquid-glass-subtle rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-[#B8B8B8]">
                  <th className="py-3.5 px-4">Urutan</th>
                  <th className="py-3.5 px-4">Kategori</th>
                  <th className="py-3.5 px-4">Jumlah Menu</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {categories.map((cat) => {
                  const count = linkedMenuCount(cat.id);
                  return (
                    <tr key={cat.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4 font-mono-num text-[#B8B8B8]">
                        {cat.sortOrder}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {isSafeHttpUrl(cat.imageUrl) ? (
                            <img
                              src={cat.imageUrl}
                              alt={cat.name}
                              className="w-10 h-10 rounded-lg object-cover bg-[#151515] shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 shrink-0" />
                          )}
                          <div>
                            <p className="font-medium text-white">{cat.name}</p>
                            <p className="text-xs text-[#B8B8B8]">{cat.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-[#B8B8B8]">
                        {count}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => toggleActive(cat)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                            cat.isActive
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-white/5 text-[#B8B8B8] border border-white/15'
                          }`}
                        >
                          {cat.isActive ? 'Aktif' : 'Nonaktif'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(cat)}
                            aria-label={`Edit ${cat.name}`}
                            className="p-2 rounded-lg border border-white/10 hover:bg-white/10 text-[#B8B8B8] hover:text-white cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(cat)}
                            aria-label={`Hapus ${cat.name}`}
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
          <div className="liquid-glass max-w-lg w-full rounded-3xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-white">
                {editing ? 'Edit Kategori' : 'Tambah Kategori'}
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
                <label className="block text-xs text-[#B8B8B8] mb-1">Nama Kategori *</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editing) setSlug(slugify(e.target.value));
                  }}
                  placeholder="Contoh: Aneka Ikan Bakar"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">Slug URL</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={slug}
                    onChange={(e) => setSlug(slugify(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-white/40"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1">Urutan Tampil</label>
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
                <label className="block text-xs text-[#B8B8B8] mb-1">Deskripsi Singkat</label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <ImageUploadField
                label="Gambar Sampul Kategori (Opsional)"
                value={imageUrl}
                onChange={setImageUrl}
              />

              <label className="flex items-center gap-2.5 text-sm text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-white/30 bg-[#151515]"
                />
                <span>Tampilkan kategori di website publik</span>
              </label>

              {formError && <p className="text-xs text-rose-400">{formError}</p>}

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-white/15 text-xs font-medium text-[#B8B8B8] hover:text-white cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#080808] text-xs font-semibold hover:bg-white/90 disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Simpan Kategori</span>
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
            <h2 className="font-display text-2xl font-semibold text-white">Hapus Kategori?</h2>
            {linkedMenuCount(deleteTarget.id) > 0 ? (
              <p className="text-sm text-amber-200 leading-relaxed">
                Kategori <strong className="text-white">{deleteTarget.name}</strong> masih digunakan oleh{' '}
                <strong className="font-mono-num">{linkedMenuCount(deleteTarget.id)}</strong> menu. Pindahkan atau hapus menu tersebut terlebih dahulu, atau nonaktifkan kategori ini agar tidak tampil di publik.
              </p>
            ) : (
              <p className="text-sm text-[#B8B8B8] leading-relaxed">
                Anda yakin ingin menghapus kategori <strong className="text-white">{deleteTarget.name}</strong> secara permanen?
              </p>
            )}
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-white/15 text-xs text-white cursor-pointer"
              >
                Tutup
              </button>
              {linkedMenuCount(deleteTarget.id) === 0 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={confirmDelete}
                  className="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-semibold hover:bg-rose-600 cursor-pointer"
                >
                  Hapus Permanen
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
