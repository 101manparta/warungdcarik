import React, { useState } from 'react';
import { ExternalLink, Play, Video, X } from 'lucide-react';
import { GlassIcon } from './GlassIcons';
import { extractTikTokVideoId, isSafeHttpUrl, isValidTikTokUrl } from '../lib/pricing';
import type { TikTokReview } from '../types/restaurant';

interface TikTokReviewGalleryProps {
  reviews: TikTokReview[];
  isLoading: boolean;
}

export const TikTokReviewGallery: React.FC<TikTokReviewGalleryProps> = ({
  reviews,
  isLoading,
}) => {
  const [activeReview, setActiveReview] = useState<TikTokReview | null>(null);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  const getSafeVideoId = (review: TikTokReview): string => {
    const rawId = review.videoId?.trim() || extractTikTokVideoId(review.tiktokUrl);
    return /^\d{5,30}$/.test(rawId) ? rawId : '';
  };

  return (
    <section className="py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <GlassIcon name="play" size={46} />
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#B8B8B8]">
              Ulasan Pengunjung
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Gallery Review TikTok
            </h2>
          </div>
        </div>
        <span className="text-xs font-mono-num text-[#B8B8B8]">
          {reviews.length} video review
        </span>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="aspect-[9/14] rounded-3xl bg-white/[0.04] border border-white/10 animate-pulse"
            />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="liquid-glass-subtle rounded-3xl p-12 text-center">
          <Video className="w-9 h-9 text-white/30 mx-auto mb-3" />
          <h3 className="font-display text-2xl font-semibold text-white">
            Gallery Review Belum Tersedia
          </h3>
          <p className="mt-2 text-sm text-[#B8B8B8] max-w-md mx-auto">
            Video review pelanggan dari tautan TikTok akan tampil di sini setelah ditambahkan oleh pengelola restoran melalui Dashboard Admin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {reviews.map((review) => {
            const hasThumb =
              isSafeHttpUrl(review.thumbnailUrl) && !failedThumbs[review.id];
            const safeVideoId = getSafeVideoId(review);

            return (
              <article
                key={review.id}
                className="group liquid-glass-subtle rounded-3xl overflow-hidden flex flex-col transition-transform duration-200 ease-out hover:-translate-y-1 hover:border-white/25"
              >
                <button
                  type="button"
                  onClick={() => setActiveReview(review)}
                  aria-label={`Putar review TikTok: ${review.title}`}
                  className="relative aspect-[9/14] w-full overflow-hidden bg-[#121212] text-left focus:outline-none cursor-pointer"
                >
                  {hasThumb ? (
                    <img
                      src={review.thumbnailUrl}
                      alt={review.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedThumbs((prev) => ({ ...prev, [review.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-b from-[#1D1D20] via-[#121214] to-[#080808] flex flex-col items-center justify-center p-6 text-center">
                      <Video className="w-9 h-9 text-white/25 mb-3" />
                      <span className="text-xs text-white/55 line-clamp-2 max-w-[180px]">
                        {review.authorName || 'Review TikTok'}
                      </span>
                    </div>
                  )}

                  {/* Contrast Scrim */}
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/25 to-black/35"
                    aria-hidden="true"
                  />

                  {/* Top Metadata Bar (No Pills) */}
                  <div className="absolute top-4 inset-x-4 flex items-center justify-between gap-2 text-[11px] text-white/85">
                    <span className="font-medium truncate">
                      {review.authorName || 'TikTok Creator'}
                    </span>
                    <span className="text-white/60 whitespace-nowrap shrink-0">
                      {safeVideoId ? 'TikTok Video' : 'Link TikTok'}
                    </span>
                  </div>

                  {/* Center Frosted Liquid Glass Play Trigger */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="w-14 h-14 rounded-full bg-white/15 backdrop-blur-md border border-white/35 flex items-center justify-center text-white shadow-xl transition-transform duration-200 group-hover:scale-110 group-hover:bg-white group-hover:text-[#080808]">
                      <Play className="w-6 h-6 fill-current ml-0.5" />
                    </span>
                  </div>

                  {/* Bottom Title & Caption */}
                  <div className="absolute bottom-4 inset-x-4 space-y-1">
                    <h3 className="text-sm sm:text-base font-semibold text-white line-clamp-2 leading-snug">
                      {review.title}
                    </h3>
                    {review.caption && (
                      <p className="text-xs text-[#D4D4D8] line-clamp-2">
                        {review.caption}
                      </p>
                    )}
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* TikTok Video Player Modal */}
      {activeReview && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tiktok-modal-title"
          onClick={() => setActiveReview(null)}
        >
          <div
            className="liquid-glass max-w-lg w-full rounded-3xl overflow-hidden max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#B8B8B8] truncate">
                  {activeReview.authorName || 'Review TikTok'}
                </p>
                <h3
                  id="tiktok-modal-title"
                  className="text-sm sm:text-base font-semibold text-white truncate"
                >
                  {activeReview.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveReview(null)}
                aria-label="Tutup video review"
                className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white hover:text-[#080808] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
              {getSafeVideoId(activeReview) ? (
                <div className="relative mx-auto w-full max-w-[340px] aspect-[9/16] rounded-2xl overflow-hidden bg-black border border-white/15">
                  <iframe
                    title={`TikTok video: ${activeReview.title}`}
                    src={`https://www.tiktok.com/embed/v2/${getSafeVideoId(activeReview)}`}
                    allow="encrypted-media; fullscreen"
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="w-full h-full border-0"
                  />
                </div>
              ) : (
                <div className="relative mx-auto w-full max-w-[340px] aspect-[9/14] rounded-2xl overflow-hidden bg-[#121212] border border-white/15 flex flex-col items-center justify-center text-center p-6">
                  {isSafeHttpUrl(activeReview.thumbnailUrl) && !failedThumbs[activeReview.id] ? (
                    <img
                      src={activeReview.thumbnailUrl}
                      alt={activeReview.title}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover opacity-45"
                    />
                  ) : null}
                  <div className="relative z-10 space-y-3">
                    <Video className="w-10 h-10 text-white/75 mx-auto" />
                    <p className="text-xs text-[#D4D4D8]">
                      Video ini ditautkan dari link pendek TikTok. Klik tombol di bawah untuk memutar langsung di TikTok.
                    </p>
                  </div>
                </div>
              )}

              {activeReview.caption && (
                <p className="text-xs sm:text-sm text-[#B8B8B8] leading-relaxed text-center">
                  {activeReview.caption}
                </p>
              )}

              {isValidTikTokUrl(activeReview.tiktokUrl) && (
                <a
                  href={activeReview.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-5 rounded-xl bg-white text-[#080808] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-white/90 transition-colors"
                >
                  <span>Buka Video di TikTok</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
