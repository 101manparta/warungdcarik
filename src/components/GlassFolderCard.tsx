import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { formatRupiah, isSafeHttpUrl } from '../lib/pricing';
import type { Category, MenuItem } from '../types/restaurant';

interface GlassFolderCardProps {
  category: Category;
  items: MenuItem[];
  onClick: () => void;
  isSelected?: boolean;
}

/**
 * Monochrome Black & White 3D Liquid Glass Folder card:
 * - Dark obsidian folder backplate with top-left curved tab
 * - 3 angled preview sheets displaying real menu item names/prices or photos emerging from inside
 * - Frosted translucent Liquid Glass front pocket with specular reflection & crisp typography
 */
export const GlassFolderCard: React.FC<GlassFolderCardProps> = ({
  category,
  items,
  onClick,
  isSelected = false,
}) => {
  const previewImages = items
    .map((m) => m.imageUrl)
    .filter((url): url is string => isSafeHttpUrl(url))
    .slice(0, 3);

  const primaryThumb = isSafeHttpUrl(category.imageUrl) ? category.imageUrl : previewImages[0];
  const secondThumb = previewImages[1] || primaryThumb;
  const thirdThumb = previewImages[2] || primaryThumb;

  const previewItems = items.slice(0, 3);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-3xl transition-transform duration-200 ease-out hover:-translate-y-1.5 cursor-pointer ${
        isSelected ? 'ring-1 ring-white/60' : ''
      }`}
    >
      <div className="relative pt-5">
        <div className="relative mx-auto w-full">
          {/* Top-left Folder Tab */}
          <div className="h-7 w-[44%] rounded-t-2xl bg-[#181818] border-t border-l border-r border-white/15 relative z-0 flex items-center px-4">
            <span className="text-[11px] font-mono-num text-[#D4D4D8] truncate">
              {items.length} menu
            </span>
          </div>

          {/* Dark Recessed Folder Back */}
          <div className="relative h-60 sm:h-64 w-full rounded-b-3xl rounded-tr-3xl bg-[#101010] border border-white/15 shadow-[0_24px_48px_-18px_rgba(0,0,0,0.9)] overflow-visible">
            {/* Fanned Inner Menu Sheets */}
            <div className="absolute inset-x-4 -top-4 h-36 pointer-events-none">
              {/* Left Sheet */}
              <div className="absolute left-1 top-3 w-[48%] h-32 rounded-xl bg-[#202020] border border-white/20 shadow-lg overflow-hidden origin-bottom-left -rotate-6 transition-transform duration-300 group-hover:-rotate-9 group-hover:-translate-y-1">
                {primaryThumb ? (
                  <img
                    src={primaryThumb}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-80"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-white/15 via-white/5 to-[#141414] p-3 flex flex-col justify-between">
                    <span className="text-[9px] uppercase tracking-wider text-white/50">
                      {category.name}
                    </span>
                    <div className="space-y-1">
                      <p className="text-[10px] font-medium text-white/90 line-clamp-2">
                        {previewItems[0]?.name || 'Menu 1'}
                      </p>
                      <p className="text-[9px] font-mono-num text-white/60">
                        {previewItems[0]?.priceConfirmed !== false && previewItems[0]?.price
                          ? formatRupiah(previewItems[0].price)
                          : 'Konfirmasi'}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Center White Frosted Sheet */}
              <div className="absolute left-[26%] top-1 w-[48%] h-34 rounded-xl bg-[#F4F4F5] text-[#080808] border border-white/60 shadow-xl overflow-hidden origin-bottom rotate-1 transition-transform duration-300 group-hover:-translate-y-2">
                {secondThumb ? (
                  <img
                    src={secondThumb}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-white via-[#F4F4F5] to-[#D4D4D8] p-3 flex flex-col justify-between">
                    <span className="text-[9px] uppercase tracking-widest text-black/45 font-semibold">
                      Daftar Menu
                    </span>
                    <div className="space-y-1">
                      {previewItems.slice(0, 3).map((item) => (
                        <p
                          key={item.id}
                          className="text-[10px] font-semibold text-[#080808] truncate"
                        >
                          {item.name}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Sheet */}
              <div className="absolute right-1 top-3.5 w-[46%] h-32 rounded-xl bg-[#27272A] border border-white/20 shadow-lg overflow-hidden origin-bottom-right rotate-6 transition-transform duration-300 group-hover:rotate-9 group-hover:-translate-y-1">
                {thirdThumb ? (
                  <img
                    src={thirdThumb}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-75"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-bl from-white/18 via-white/5 to-[#141414] p-3 flex flex-col justify-between">
                    <span className="text-[9px] font-mono-num text-white/50 self-end">
                      {items.length} item
                    </span>
                    <div className="space-y-1">
                      <p className="text-[10px] font-medium text-white/85 line-clamp-2">
                        {previewItems[1]?.name || previewItems[0]?.name || category.name}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Frosted Liquid Glass Front Folder Pocket */}
            <div className="absolute inset-x-0 bottom-0 h-[72%] z-10">
              <div className="relative h-5 w-[48%] rounded-t-2xl glass-folder-lip border-b-0 -mb-[1px] z-20" />

              <div className="relative h-[calc(100%-1.25rem)] w-full rounded-b-3xl rounded-tr-3xl glass-folder-lip px-5 py-4 flex flex-col justify-between overflow-hidden">
                <div
                  className="pointer-events-none absolute -top-12 -left-10 w-44 h-44 rounded-full bg-white/12 blur-2xl transition-opacity duration-300 group-hover:opacity-90 opacity-60"
                  aria-hidden="true"
                />

                <div className="relative flex items-start justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-[0.14em] text-white/70 font-medium">
                    Kategori
                  </span>
                  <span className="w-8 h-8 rounded-full bg-white/10 border border-white/25 flex items-center justify-center text-white transition-transform duration-200 group-hover:bg-white group-hover:text-[#080808]">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>

                <div className="relative space-y-1.5">
                  <h3 className="font-display text-2xl font-semibold text-white leading-tight truncate">
                    {category.name}
                  </h3>
                  <p className="text-xs text-[#D4D4D8] line-clamp-1">
                    {previewItems.length > 0
                      ? previewItems.map((i) => i.name).join(' · ')
                      : category.description || `${items.length} pilihan hidangan`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </button>
  );
};
