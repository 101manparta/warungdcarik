import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Check, Loader2 } from 'lucide-react';
import { ImageUploadField } from '../../components/admin/ImageUploadField';
import { useRestaurant } from '../../context/RestaurantContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { sanitizeText } from '../../lib/pricing';

export const AdminSettings: React.FC = () => {
  const { siteSettings } = useRestaurant();

  const [restaurantName, setRestaurantName] = useState(siteSettings.restaurantName);
  const [tagline, setTagline] = useState(siteSettings.tagline || '');
  const [logoUrl, setLogoUrl] = useState(siteSettings.logoUrl || '');
  const [heroImageUrl, setHeroImageUrl] = useState(siteSettings.heroImageUrl || '');
  const [aboutImageUrl, setAboutImageUrl] = useState(siteSettings.aboutImageUrl || '');
  const [locationImageUrl, setLocationImageUrl] = useState(siteSettings.locationImageUrl || '');
  const [description, setDescription] = useState(siteSettings.description || '');
  const [address, setAddress] = useState(siteSettings.address || '');
  const [mapsUrl, setMapsUrl] = useState(siteSettings.mapsUrl || '');
  const [mapsEmbedUrl, setMapsEmbedUrl] = useState(siteSettings.mapsEmbedUrl || '');
  const [whatsapp, setWhatsapp] = useState(siteSettings.whatsapp || '');
  const [whatsappOrderingEnabled, setWhatsappOrderingEnabled] = useState(
    siteSettings.whatsappOrderingEnabled
  );
  const [instagram, setInstagram] = useState(siteSettings.instagram || '');
  const [openingHours, setOpeningHours] = useState(siteSettings.openingHours || '');
  const [footerNote, setFooterNote] = useState(siteSettings.footerNote || '');
  const [contactEmail, setContactEmail] = useState(siteSettings.contactEmail || '');

  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setRestaurantName(siteSettings.restaurantName);
    setTagline(siteSettings.tagline || '');
    setLogoUrl(siteSettings.logoUrl || '');
    setHeroImageUrl(siteSettings.heroImageUrl || '');
    setAboutImageUrl(siteSettings.aboutImageUrl || '');
    setLocationImageUrl(siteSettings.locationImageUrl || '');
    setDescription(siteSettings.description || '');
    setAddress(siteSettings.address || '');
    setMapsUrl(siteSettings.mapsUrl || '');
    setMapsEmbedUrl(siteSettings.mapsEmbedUrl || '');
    setWhatsapp(siteSettings.whatsapp || '');
    setWhatsappOrderingEnabled(siteSettings.whatsappOrderingEnabled);
    setInstagram(siteSettings.instagram || '');
    setOpeningHours(siteSettings.openingHours || '');
    setFooterNote(siteSettings.footerNote || '');
    setContactEmail(siteSettings.contactEmail || '');
  }, [siteSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedToast(false);

    const cleanName = sanitizeText(restaurantName, 120);
    if (!cleanName) {
      setError('Nama restoran wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      await setDoc(doc(db, 'site_settings', 'main'), {
        restaurantName: cleanName,
        tagline: sanitizeText(tagline, 200),
        logoUrl: logoUrl.trim(),
        heroImageUrl: heroImageUrl.trim(),
        aboutImageUrl: aboutImageUrl.trim(),
        locationImageUrl: locationImageUrl.trim(),
        description: sanitizeText(description, 2000),
        address: sanitizeText(address, 400),
        mapsUrl: mapsUrl.trim(),
        mapsEmbedUrl: mapsEmbedUrl.trim(),
        whatsapp: sanitizeText(whatsapp, 30),
        whatsappOrderingEnabled: Boolean(whatsappOrderingEnabled),
        instagram: sanitizeText(instagram, 120),
        openingHours: sanitizeText(openingHours, 200),
        footerNote: sanitizeText(footerNote, 300),
        contactEmail: sanitizeText(contactEmail, 254),
        updatedAt: serverTimestamp(),
      });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
      handleFirestoreError(err, OperationType.WRITE, 'site_settings/main');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-3xl font-semibold text-white">Pengaturan Website</h1>
        <p className="text-sm text-[#B8B8B8]">
          Kelola identitas restoran, foto visual utama, lokasi Google Maps, dan fitur pemesanan WhatsApp.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Identitas */}
        <div className="liquid-glass-subtle rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Identitas & Halaman Tentang</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#B8B8B8] mb-1">Nama Restoran *</label>
              <input
                type="text"
                required
                maxLength={120}
                value={restaurantName}
                onChange={(e) => setRestaurantName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
              />
            </div>
            <div>
              <label className="block text-xs text-[#B8B8B8] mb-1">Tagline Hero</label>
              <input
                type="text"
                maxLength={200}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#B8B8B8] mb-1">
              Deskripsi Restoran (Ditampilkan di Halaman About & Footer)
            </label>
            <textarea
              rows={4}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tuliskan deskripsi resmi restoran sesuai informasi pemilik..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
            />
          </div>

          <div>
            <label className="block text-xs text-[#B8B8B8] mb-1">Catatan Footer</label>
            <input
              type="text"
              maxLength={300}
              value={footerNote}
              onChange={(e) => setFooterNote(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
            />
          </div>
        </div>

        {/* Media Visual */}
        <div className="liquid-glass-subtle rounded-2xl p-6 space-y-6">
          <h2 className="text-base font-semibold text-white">Logo & Foto Visual Halaman</h2>
          <ImageUploadField label="Logo Restoran" value={logoUrl} onChange={setLogoUrl} />
          <ImageUploadField label="Hero Banner Utama" value={heroImageUrl} onChange={setHeroImageUrl} />
          <ImageUploadField label="Foto Halaman About" value={aboutImageUrl} onChange={setAboutImageUrl} />
          <ImageUploadField label="Foto Halaman Location" value={locationImageUrl} onChange={setLocationImageUrl} />
        </div>

        {/* Lokasi & Kontak */}
        <div className="liquid-glass-subtle rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Lokasi, Jam Operasional & Kontak</h2>

          <div>
            <label className="block text-xs text-[#B8B8B8] mb-1">Alamat Lengkap</label>
            <input
              type="text"
              maxLength={400}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#B8B8B8] mb-1">URL Google Maps (Tombol Directions)</label>
              <input
                type="url"
                maxLength={500}
                value={mapsUrl}
                onChange={(e) => setMapsUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
              />
            </div>
            <div>
              <label className="block text-xs text-[#B8B8B8] mb-1">Jam Operasional</label>
              <input
                type="text"
                maxLength={200}
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                placeholder="Contoh: Setiap hari, 10.00 – 22.00 WITA"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#B8B8B8] mb-1">URL Embed Google Maps (iframe src)</label>
            <input
              type="url"
              maxLength={800}
              value={mapsEmbedUrl}
              onChange={(e) => setMapsEmbedUrl(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#B8B8B8] mb-1">Instagram (Username atau URL)</label>
              <input
                type="text"
                maxLength={120}
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="@warungdcariksoeper"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
              />
            </div>
            <div>
              <label className="block text-xs text-[#B8B8B8] mb-1">Email Kontak Restoran</label>
              <input
                type="email"
                maxLength={254}
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
              />
            </div>
          </div>
        </div>

        {/* WhatsApp Ordering */}
        <div className="liquid-glass-subtle rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Pemesanan via WhatsApp</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs text-[#B8B8B8] mb-1">Nomor WhatsApp Restoran</label>
              <input
                type="text"
                maxLength={30}
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="Contoh: 6281234567890"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-white/40"
              />
            </div>
            <label className="flex items-center gap-3 pt-4 text-sm text-white cursor-pointer">
              <input
                type="checkbox"
                checked={whatsappOrderingEnabled}
                onChange={(e) => setWhatsappOrderingEnabled(e.target.checked)}
              />
              <span>Aktifkan pemesanan WhatsApp di website publik</span>
            </label>
          </div>
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-[#080808] text-sm font-semibold hover:bg-white/90 disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Simpan Semua Pengaturan</span>
          </button>

          {savedToast && (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
              <Check className="w-4 h-4" />
              Pengaturan tersimpan ke Firestore.
            </span>
          )}
        </div>
      </form>
    </div>
  );
};
