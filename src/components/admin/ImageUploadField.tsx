import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Link2, Loader2, Trash2, Upload } from 'lucide-react';
import { auth } from '../../lib/firebase';
import { isSafeHttpUrl, optimizeImageForUpload } from '../../lib/pricing';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  helperText?: string;
}

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  label,
  value,
  onChange,
  helperText,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [manualUrl, setManualUrl] = useState(value);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setIsUploading(true);

    try {
      const optimizedBlob = await optimizeImageForUpload(file);
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Sesi admin tidak ditemukan. Silakan login kembali.');
      }
      const idToken = await currentUser.getIdToken();

      const resp = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'image/webp',
          Authorization: `Bearer ${idToken}`,
        },
        body: optimizedBlob,
      });

      const data = (await resp.json()) as { url?: string; error?: string };
      if (!resp.ok || !data.url) {
        throw new Error(data.error || 'Gagal mengunggah gambar ke server.');
      }

      onChange(data.url);
      setManualUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    } finally {
      setIsUploading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleApplyManualUrl = () => {
    setError(null);
    const trimmed = manualUrl.trim();
    if (!trimmed) {
      onChange('');
      setShowUrlInput(false);
      return;
    }
    if (!isSafeHttpUrl(trimmed)) {
      setError('URL gambar harus diawali https://, http://, atau path lokal yang valid.');
      return;
    }
    onChange(trimmed);
    setShowUrlInput(false);
  };

  const handleClear = () => {
    setError(null);
    onChange('');
    setManualUrl('');
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-medium text-[#B8B8B8]">{label}</label>
        <button
          type="button"
          onClick={() => {
            setManualUrl(value);
            setShowUrlInput((prev) => !prev);
          }}
          className="inline-flex items-center gap-1 text-[11px] text-[#B8B8B8] hover:text-white transition-colors cursor-pointer"
        >
          <Link2 className="w-3 h-3" />
          <span>{showUrlInput ? 'Tutup Input URL' : 'Gunakan URL Eksternal'}</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-start">
        {/* Preview Box */}
        <div className="w-28 h-24 rounded-xl bg-[#151515] border border-white/15 overflow-hidden flex items-center justify-center shrink-0 relative">
          {isSafeHttpUrl(value) ? (
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="w-6 h-6 text-white/25" />
          )}
          {isUploading && (
            <div className="absolute inset-0 bg-black/75 flex items-center justify-center">
              <Loader2 className="w-5 h-5 text-white animate-spin" />
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex-1 space-y-2 w-full">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileSelected}
              className="hidden"
            />
            <button
              type="button"
              disabled={isUploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs font-medium text-white hover:bg-white/15 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isUploading ? 'Mengoptimalkan & Mengunggah...' : 'Unggah Gambar'}</span>
            </button>

            {value && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/10 text-xs text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            )}
          </div>

          <p className="text-[11px] text-[#B8B8B8]/80 leading-relaxed">
            {helperText ||
              'Format JPG, JPEG, PNG, atau WebP. Gambar dikompresi otomatis ke WebP sebelum disimpan.'}
          </p>

          {showUrlInput && (
            <div className="flex items-center gap-2 pt-1">
              <input
                type="url"
                value={manualUrl}
                onChange={(e) => setManualUrl(e.target.value)}
                placeholder="https://contoh.com/foto-menu.webp"
                className="flex-1 px-3 py-1.5 rounded-lg bg-[#151515] border border-white/15 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-white/40"
              />
              <button
                type="button"
                onClick={handleApplyManualUrl}
                className="px-3 py-1.5 rounded-lg bg-white text-[#080808] text-xs font-semibold cursor-pointer"
              >
                Terapkan
              </button>
            </div>
          )}

          {error && <p className="text-xs text-rose-400">{error}</p>}
        </div>
      </div>
    </div>
  );
};
