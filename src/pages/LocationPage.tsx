import React from 'react';
import { Clock, Instagram, Mail, MapPin, MessageCircle, Navigation } from 'lucide-react';
import { GlassIcon } from '../components/GlassIcons';
import { DEFAULT_LOCATION_ASSET, useRestaurant } from '../context/RestaurantContext';
import { isSafeHttpUrl, normalizeWhatsappNumber } from '../lib/pricing';

export const LocationPage: React.FC = () => {
  const { siteSettings } = useRestaurant();

  const locationSrc = isSafeHttpUrl(siteSettings.locationImageUrl)
    ? siteSettings.locationImageUrl!
    : DEFAULT_LOCATION_ASSET;

  const waDigits = normalizeWhatsappNumber(siteSettings.whatsapp);
  const instagramHandle = siteSettings.instagram?.trim().replace(/^@/, '');
  const instagramUrl = instagramHandle
    ? instagramHandle.startsWith('http')
      ? instagramHandle
      : `https://instagram.com/${instagramHandle}`
    : null;

  return (
    <div className="min-h-screen bg-[#080808] text-white pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="flex items-center gap-4 pb-8 border-b border-white/10">
          <GlassIcon name="location" size={50} />
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#B8B8B8]">
              Sanur Kaja · Denpasar Selatan · Bali
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white tracking-tight">
              Lokasi & Rute
            </h1>
          </div>
        </div>

        {/* Location Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 space-y-6">
            <div className="liquid-glass rounded-3xl p-7 space-y-5">
              <div className="rounded-2xl overflow-hidden aspect-[16/9] bg-[#151515] border border-white/10">
                <img
                  src={locationSrc}
                  alt={siteSettings.restaurantName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-3">
                <h2 className="font-display text-2xl font-semibold text-white">
                  {siteSettings.restaurantName}
                </h2>
                <div className="flex items-start gap-2.5 text-sm text-[#B8B8B8]">
                  <MapPin className="w-4 h-4 text-white shrink-0 mt-0.5" />
                  <span>{siteSettings.address || 'Sanur Kaja, Denpasar Selatan, Bali'}</span>
                </div>
                <div className="flex items-start gap-2.5 text-sm text-[#B8B8B8]">
                  <Clock className="w-4 h-4 text-white shrink-0 mt-0.5" />
                  <span>
                    {siteSettings.openingHours || 'Jam operasional belum diatur admin'}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                {siteSettings.mapsUrl && isSafeHttpUrl(siteSettings.mapsUrl) && (
                  <a
                    href={siteSettings.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#080808] text-sm font-semibold hover:bg-white/90 transition-colors"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>Directions</span>
                  </a>
                )}

                {waDigits && (
                  <a
                    href={`https://wa.me/${waDigits}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-white/15 bg-white/5 text-sm font-medium text-white hover:bg-white/10 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                )}

                {instagramUrl && isSafeHttpUrl(instagramUrl) && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-white/15 bg-white/5 text-sm font-medium text-white hover:bg-white/10 transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                    <span>Instagram</span>
                  </a>
                )}

                {siteSettings.contactEmail && (
                  <a
                    href={`mailto:${siteSettings.contactEmail}`}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-white/15 bg-white/5 text-sm font-medium text-white hover:bg-white/10 transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Email</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-3xl overflow-hidden border border-white/15 bg-[#151515] min-h-[420px]">
            {siteSettings.mapsEmbedUrl && isSafeHttpUrl(siteSettings.mapsEmbedUrl) ? (
              <iframe
                title={`Google Maps ${siteSettings.restaurantName}`}
                src={siteSettings.mapsEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full min-h-[420px] border-0 grayscale contrast-125 opacity-90"
              />
            ) : (
              <div className="w-full h-full min-h-[420px] flex flex-col items-center justify-center p-8 text-center">
                <MapPin className="w-8 h-8 text-white/40 mb-3" />
                <p className="text-sm text-[#B8B8B8]">
                  URL embed Google Maps belum diatur oleh admin.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
