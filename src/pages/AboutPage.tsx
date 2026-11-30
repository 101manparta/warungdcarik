import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin } from 'lucide-react';
import { GlassIcon } from '../components/GlassIcons';
import {
  DEFAULT_ABOUT_ASSET,
  DEFAULT_LOGO_ASSET,
  useRestaurant,
} from '../context/RestaurantContext';
import { isSafeHttpUrl } from '../lib/pricing';

export const AboutPage: React.FC = () => {
  const { siteSettings } = useRestaurant();

  const aboutSrc = isSafeHttpUrl(siteSettings.aboutImageUrl)
    ? siteSettings.aboutImageUrl!
    : DEFAULT_ABOUT_ASSET;

  const logoSrc = isSafeHttpUrl(siteSettings.logoUrl)
    ? siteSettings.logoUrl!
    : DEFAULT_LOGO_ASSET;

  return (
    <div className="min-h-screen bg-[#080808] text-white pt-28 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-white/10">
          <div className="flex items-center gap-4">
            <GlassIcon name="heart" size={50} />
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#B8B8B8]">
                Tentang Restoran
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white tracking-tight">
                {siteSettings.restaurantName}
              </h1>
            </div>
          </div>

          <div className="w-16 h-16 rounded-full bg-white p-1 border border-white/25 overflow-hidden shrink-0">
            <img
              src={logoSrc}
              alt={siteSettings.restaurantName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover rounded-full"
            />
          </div>
        </div>

        {/* Main Editorial Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 rounded-3xl overflow-hidden border border-white/15 bg-[#151515] min-h-[360px]">
            <img
              src={aboutSrc}
              alt={siteSettings.restaurantName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between gap-8">
            <div className="liquid-glass rounded-3xl p-7 sm:p-9 space-y-5">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                Profil Restoran
              </h2>
              <p className="text-sm sm:text-base text-[#B8B8B8] leading-relaxed whitespace-pre-line">
                {siteSettings.description ||
                  'Deskripsi dan cerita mengenai Warung D’carik Soeper belum ditambahkan oleh pemilik. Silakan perbarui informasi ini melalui Dashboard Admin → Pengaturan Website.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="liquid-glass-subtle rounded-2xl p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#B8B8B8]">
                  <MapPin className="w-3.5 h-3.5 text-white" />
                  <span>Lokasi</span>
                </div>
                <p className="text-sm text-white leading-relaxed">
                  {siteSettings.address || 'Sanur Kaja, Denpasar Selatan, Bali'}
                </p>
              </div>

              <div className="liquid-glass-subtle rounded-2xl p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#B8B8B8]">
                  <Clock className="w-3.5 h-3.5 text-white" />
                  <span>Jam Operasional</span>
                </div>
                <p className="text-sm text-white leading-relaxed">
                  {siteSettings.openingHours || 'Belum diatur oleh admin'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#080808] text-sm font-semibold hover:bg-white/90 transition-colors"
              >
                <span>Lihat Daftar Menu</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/location"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/15 bg-white/5 text-sm font-medium text-white hover:bg-white/10 transition-colors"
              >
                <span>Petunjuk Arah</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
