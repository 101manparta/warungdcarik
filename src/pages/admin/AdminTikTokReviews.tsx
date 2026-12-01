import React, { useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  Edit3,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { ImageUploadField } from '../../components/admin/ImageUploadField';
import { useRestaurant } from '../../context/RestaurantContext';
import { auth, db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  extractTikTokVideoId,
  generateSafeId,
  isSafeHttpUrl,
  isValidTikTokUrl,
  sanitizeText,
} from '../../lib/pricing';
import type { TikTokReview } from '../../types/restaurant';

export const AdminTikTokReviews: React.FC = () => {
  const { tiktokReviews } = useRestaurant();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<TikTokReview | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TikTokReview | null>(null);

  const [tiktokUrl, setTiktokUrl] = useState('');
  const [videoId, setVideoId] = useState('');
  const [title, setTitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);

  const [fetchingOembed, setFetchingOembed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [oembedNotice, setOembedNotice] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setTiktokUrl('');
    setVideoId('');
    setTitle('');
    setAuthorName('');
    setThumbnailUrl('');
    setCaption('');
    setSortOrder(tiktokReviews.length + 1);
    setIsActive(true);
    setFormError(null);
    setOembedNotice(null);
    setIsModalOpen(true);
  };

  const openEdit = (item: TikTokReview) => {
    setEditing(item);
    setTiktokUrl(item.tiktokUrl);
    setVideoId(item.videoId || '');
    setTitle(item.title);
    setAuthorName(item.authorName || '');
    setThumbnailUrl(item.thumbnailUrl || '');
    setCaption(item.caption || '');
    setSortOrder(item.sortOrder ?? 0);
    setIsActive(item.isActive);
    setFormError(null);
    setOembedNotice(null);
    setIsModalOpen(true);
  };

  const handleFetchTikTokInfo = async () => {
    setFormError(null);
    setOembedNotice(null);
    const trimmed = tiktokUrl.trim();
    if (!isValidTikTokUrl(trimmed)) {
      setFormError(
        'Masukkan link TikTok yang valid diawali https://www.tiktok.com/... atau https://vt.tiktok.com/...'
      );
      return;
    }

    setFetchingOembed(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Sesi admin tidak ditemukan. Silakan login kembali.');
      }
      const idToken = await currentUser.getIdToken();
      const resp = await fetch('/api/tiktok-oembed', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ url: trimmed }),
      });

      const data = (await resp.json()) as {
        canonicalUrl?: string;
        videoId?: string;
        title?: string;
        authorName?: string;
        thumbnailUrl?: string;
        partial?: boolean;
        error?: string;
      };

      if (!resp.ok) {
        throw new Error(data.error || 'Gagal mengambil info video TikTok.');
      }

      if (data.canonicalUrl && isValidTikTokUrl(data.canonicalUrl)) {
        setTiktokUrl(data.canonicalUrl);
      }
      if (data.videoId) {
        setVideoId(data.videoId);
      }
      if (data.title && !title.trim()) {
        setTitle(data.title);
      }
      if (data.authorName && !authorName.trim()) {
        setAuthorName(data.authorName);
      }
      if (data.thumbnailUrl && !thumbnailUrl.trim()) {
        setThumbnailUrl(data.thumbnailUrl);
      }

      if (data.partial) {
        setOembedNotice(
          'Metadata otomatis TikTok sedang dibatasi; silakan isi Judul Review secara manual.'
        );
      } else {
        setOembedNotice('Info video TikTok berhasil diambil.');
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal mengambil metadata TikTok.'
      );
    } finally {
      setFetchingOembed(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanUrl = tiktokUrl.trim();
    const cleanTitle = sanitizeText(title, 160);
    const cleanAuthor = sanitizeText(authorName, 100);
    const cleanCaption = sanitizeText(caption, 500);
    const cleanThumb = thumbnailUrl.trim().slice(0, 800);
    const resolvedVideoId = (
      videoId.trim() || extractTikTokVideoId(cleanUrl)
    ).slice(0, 64);

    if (!isValidTikTokUrl(cleanUrl)) {
      setFormError(
        'Link TikTok wajib diawali https://www.tiktok.com/... atau https://vt.tiktok.com/...'
      );
      return;
    }
    if (!cleanTitle) {
      setFormError('Judul review wajib diisi.');
      return;
    }
    if (cleanThumb && !isSafeHttpUrl(cleanThumb)) {
      setFormError('URL thumbnail tidak valid.');
      return;
    }
    if (sortOrder < 0 || !Number.isInteger(Number(sortOrder))) {
      setFormError('Urutan tampil harus berupa bilangan bulat 0 atau lebih.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        tiktokUrl: cleanUrl,
        videoId: resolvedVideoId,
        title: cleanTitle,
        authorName: cleanAuthor,
        thumbnailUrl: cleanThumb,
        caption: cleanCaption,
        sortOrder: Number(sortOrder),
        isActive,
        updatedAt: serverTimestamp(),
      };

      if (editing) {
        await updateDoc(doc(db, 'tiktok_reviews', editing.id), payload);
      } else {
        const newId = generateSafeId('rev');
        await setDoc(doc(db, 'tiktok_reviews', newId), {
          id: newId,
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setIsModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal menyimpan review TikTok.'
      );
      handleFirestoreError(
        err,
        editing ? OperationType.UPDATE : OperationType.CREATE,
        'tiktok_reviews'
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item: TikTokReview) => {
    try {
      await updateDoc(doc(db, 'tiktok_reviews', item.id), {
        isActive: !item.isActive,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `tiktok_reviews/${item.id}`);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'tiktok_reviews', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `tiktok_reviews/${deleteTarget.id}`
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-white">
            Gallery Review TikTok
          </h1>
          <p className="text-sm text-[#B8B8B8]">
            Tempelkan link video TikTok ulasan pelanggan untuk ditampilkan di halaman Menu.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#080808] text-xs font-semibold hover:bg-white/90 transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Video Review</span>
        </button>
      </div>

      {tiktokReviews.length === 0 ? (
        <div className="liquid-glass-subtle rounded-2xl p-10 text-center space-y-3">
          <Video className="w-8 h-8 text-white/35 mx-auto" />
          <p className="text-sm text-[#B8B8B8]">
            Belum ada link review TikTok di database. Tambahkan video pertama untuk mengisi Gallery Review.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-xl bg-white text-[#080808] text-xs font-semibold cursor-pointer"
          >
            Tambah Video TikTok
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tiktokReviews.map((review) => (
            <div
              key={review.id}
              className="liquid-glass-subtle rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[16/10] bg-[#151515] overflow-hidden">
                {isSafeHttpUrl(review.thumbnailUrl) ? (
                  <img
                    src={review.thumbnailUrl}
                    alt={review.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-white/35">
                    <Video className="w-7 h-7 mb-1.5" />
                    <span className="text-[11px]">Cover opsional</span>
                  </div>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#B8B8B8]">
                    <span className="truncate">{review.authorName || 'TikTok Creator'}</span>
                    <span className="font-mono-num shrink-0">#{review.sortOrder}</span>
                  </div>
                  <h2 className="text-base font-semibold text-white line-clamp-2">
                    {review.title}
                  </h2>
                  {review.caption && (
                    <p className="text-xs text-[#B8B8B8] line-clamp-2">{review.caption}</p>
                  )}
                  <a
                    href={review.tiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-white/75 hover:text-white pt-1"
                  >
                    <span>Lihat link TikTok</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleActive(review)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      review.isActive
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-white/5 text-[#B8B8B8] border-white/15'
                    }`}
                  >
                    {review.isActive ? 'Tampil' : 'Disembunyikan'}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(review)}
                      aria-label={`Edit ${review.title}`}
                      className="p-2 rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(review)}
                      aria-label={`Hapus ${review.title}`}
                      className="p-2 rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="liquid-glass max-w-xl w-full rounded-3xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl font-semibold text-white">
                {editing ? 'Edit Review TikTok' : 'Tambah Review TikTok'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {formError && (
                <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-200">
                  {formError}
                </div>
              )}
              {oembedNotice && (
                <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-200">
                  {oembedNotice}
                </div>
              )}

              <div>
                <label className="block text-xs text-[#B8B8B8] mb-1.5">
                  Link Video TikTok *
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    required
                    value={tiktokUrl}
                    onChange={(e) => setTiktokUrl(e.target.value)}
                    placeholder="https://www.tiktok.com/@username/video/..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                  />
                  <button
                    type="button"
                    onClick={handleFetchTikTokInfo}
                    disabled={fetchingOembed}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/20 bg-white/10 text-xs font-medium text-white hover:bg-white/15 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    {fetchingOembed ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>Ambil Info TikTok</span>
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-[#B8B8B8]">
                  Mendukung link penuh tiktok.com maupun link pendek vt.tiktok.com / vm.tiktok.com.
                </p>
              </div>

              <div>
                <label className="block text-xs text-[#B8B8B8] mb-1.5">
                  Judul / Sorotan Review *
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Review Jujur Soup Ikan & Nyatnyat di Sanur Kaja"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1.5">
                    Akun Kreator / Pengulas
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="@namaakun"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B8B8B8] mb-1.5">
                    Urutan Tampil
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white font-mono-num focus:outline-none focus:border-white/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#B8B8B8] mb-1.5">
                  Kutipan Singkat (Opsional)
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Ringkasan komentar atau menu yang direview..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <ImageUploadField
                label="Thumbnail / Cover Video (Otomatis dari TikTok atau Unggah Manual)"
                value={thumbnailUrl}
                onChange={setThumbnailUrl}
              />

              <label className="flex items-center gap-2.5 text-sm text-white cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-white"
                />
                <span>Tampilkan di Gallery Review TikTok</span>
              </label>

              <div className="pt-4 flex items-center justify-end gap-3">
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
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#080808] text-xs font-semibold hover:bg-white/90 disabled:opacity-50 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editing ? 'Simpan Perubahan' : 'Simpan Video'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="liquid-glass max-w-md w-full rounded-3xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-xl font-semibold text-white">
              Hapus Video Review?
            </h3>
            <p className="text-sm text-[#B8B8B8]">
              Review <strong className="text-white">{deleteTarget.title}</strong> akan dihapus permanen dari Gallery Review TikTok.
            </p>
            <div className="flex justify-end gap-3 pt-2">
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
                {saving ? 'Menghapus...' : 'Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
