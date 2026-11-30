import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Instagram, Mail, MapPin, MessageCircle } from 'lucide-react';
import { DEFAULT_LOGO_ASSET, useRestaurant } from '../context/RestaurantContext';
import { isSafeHttpUrl, normalizeWhatsappNumber } from '../lib/pricing';

export const Footer: React.FC = () => {
  const { siteSettings } = useRestaurant();

  const logoSrc = isSafeHttpUrl(siteSettings.logoUrl)
    ? siteSettings.logoUrl!
    : DEFAULT_LOGO_ASSET;

  const waDigits = normalizeWhatsappNumber(siteSettings.whatsapp);
  const instagramHandle = siteSettings.instagram?.trim().replace(/^@/, '');
  const instagramUrl = instagramHandle
    ? instagramHandle.startsWith('http')
      ? instagramHandle
      : `https://instagram.com/${instagramHandle}`
    : null;

  return (
    <footer className="border-t border-white/10 bg-[#080808] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-full bg-white p-0.5 overflow-hidden border border-white/20 shrink-0">
                <img
                  src={logoSrc}
                  alt={siteSettings.restaurantName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover rounded-full"
                />
              </span>
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
                  {siteSettings.restaurantName}
                </h2>
                <p className="text-xs text-[#B8B8B8]">
                  Sanur Kaja, Denpasar Selatan, Bali
                </p>
              </div>
            </div>
            <p className="text-sm text-[#B8B8B8] leading-relaxed max-w-md">
              {siteSettings.description ||
                'Informasi lengkap mengenai profil restoran dan daftar sajian dapat diperbarui melalui dashboard pengelola.'}
            </p>
          </div>

          {/* Navigation Column */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/60">
              Navigasi
            </h3>
            <ul className="space-y-2.5 text-sm text-[#B8B8B8]">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Beranda
                </Link>
              </li>
              <li>
                <Link to="/menu" className="hover:text-white transition-colors">
                  Daftar Menu
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  Tentang Restoran
                </Link>
              </li>
              <li>
                <Link to="/location" className="hover:text-white transition-colors">
                  Lokasi & Rute
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-white transition-colors">
                  Dashboard Admin
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Location Column */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/60">
              Lokasi & Kontak
            </h3>
            <div className="space-y-2.5 text-sm text-[#B8B8B8]">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-white/60 shrink-0 mt-0.5" />
                <span>{siteSettings.address || 'Sanur Kaja, Denpasar Selatan, Bali'}</span>
              </div>

              {siteSettings.openingHours ? (
                <p className="text-sm text-[#B8B8B8]">
                  Jam Buka: <span className="text-white">{siteSettings.openingHours}</span>
                </p>
              ) : (
                <p className="text-xs text-[#B8B8B8]/70">
                  Jam operasional belum diatur admin.
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {waDigits && (
                  <a
                    href={`https://wa.me/${waDigits}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 text-xs text-white hover:bg-white/10 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                )}
                {instagramUrl && isSafeHttpUrl(instagramUrl) && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 text-xs text-white hover:bg-white/10 transition-colors"
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    Instagram
                  </a>
                )}
                {siteSettings.contactEmail && (
                  <a
                    href={`mailto:${siteSettings.contactEmail}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 text-xs text-white hover:bg-white/10 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Email
                  </a>
                )}
                {siteSettings.mapsUrl && isSafeHttpUrl(siteSettings.mapsUrl) && (
                  <a
                    href={siteSettings.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 text-xs text-white hover:bg-white/10 transition-colors"
                  >
                    Google Maps
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#B8B8B8]">
          <p>
            © {new Date().getFullYear()} {siteSettings.restaurantName}.{' '}
            {siteSettings.footerNote || 'Sanur Kaja, Denpasar Selatan, Bali.'}
          </p>
          <p className="text-[#B8B8B8]/70">
            Seluruh menu dan harga dikelola langsung oleh restoran.
          </p>
        </div>
      </div>
    </footer>
  );
};
