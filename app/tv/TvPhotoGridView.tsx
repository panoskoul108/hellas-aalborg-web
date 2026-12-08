'use client';

import React from 'react';
import { SUPABASE_IMAGE_URL, TvBadgeType } from './tvTypes';

export interface TvPhotoGridItem {
  id: string;
  title: string;
  desc: string;
  price: number;
  strikePrice: number | null;
  badge: TvBadgeType;
  isAvailable: boolean;
  imageUrl: string | null;
}

interface TvPhotoGridViewProps {
  items: TvPhotoGridItem[];
  isNightMode: boolean;
  showDescriptions: boolean;
  soldOutLabel: string;
}

function renderBadgePill(badge: TvBadgeType) {
  if (badge === 'NONE') return null;

  if (badge === 'BESTSELLER') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-red-600 text-white text-[11px] lg:text-xs font-black uppercase tracking-wider shadow-md">
        <span>⭐</span>
        <span>BESTSELLER</span>
      </span>
    );
  }

  if (badge === 'NEW') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-600 text-white text-[11px] lg:text-xs font-black uppercase tracking-wider shadow-md">
        <span>✨</span>
        <span>NYHED</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-400 text-[#081d33] text-[11px] lg:text-xs font-black uppercase tracking-wider shadow-md">
      <span>🔥</span>
      <span>POPULÆR</span>
    </span>
  );
}

export default function TvPhotoGridView({
  items,
  isNightMode,
  showDescriptions,
  soldOutLabel,
}: TvPhotoGridViewProps) {
  const allPhotoItems = items.filter((it) => Boolean(it.imageUrl));
  const noPhotoItems = items.filter((it) => !it.imageUrl);

  // Κρατάμε αυστηρά έως 6 μεγάλες κάρτες (πλέγμα 3x2) ώστε να έχουν μεγάλο ύψος και καθαρή εικόνα
  const featuredCards = allPhotoItems.slice(0, 6);
  const overflowItems = [...allPhotoItems.slice(6), ...noPhotoItems];

  const gridLayoutClass =
    featuredCards.length <= 2
      ? 'grid-cols-2 grid-rows-1'
      : featuredCards.length <= 4
      ? 'grid-cols-2 grid-rows-2'
      : 'grid-cols-3 grid-rows-2';

  return (
    <div className="h-full flex flex-col justify-between gap-2.5 py-0.5">
      {/* Κύριο πλέγμα μεγάλων καρτών (3x2) */}
      {featuredCards.length > 0 && (
        <div className={`grid ${gridLayoutClass} gap-3 flex-1 min-h-0`}>
          {featuredCards.map((item) => (
            <article
              key={item.id}
              className={`rounded-2xl border overflow-hidden flex flex-col min-h-0 ${
                !item.isAvailable ? 'opacity-50' : ''
              } ${
                isNightMode
                  ? 'bg-[#0b1f3a] border-amber-300/35 shadow-[0_12px_30px_rgba(0,0,0,0.5)]'
                  : 'bg-white border-[#90caf9] shadow-[0_10px_26px_rgba(13,59,102,0.14)]'
              }`}
            >
              {/* Φωτογραφία που γεμίζει πλήρως όλο το επάνω πεδίο της κάρτας */}
              <div
                className={`relative flex-1 min-h-0 w-full overflow-hidden ${
                  isNightMode
                    ? 'bg-gradient-to-br from-[#132f54] via-[#0d2240] to-[#08162b]'
                    : 'bg-gradient-to-br from-[#f8fcff] via-[#eef7ff] to-[#dceeff]'
                }`}
              >
                <img
                  src={item.imageUrl!}
                  alt={item.title}
                  className="w-full h-full object-cover object-center scale-[1.12] transition-transform duration-500"
                />

                {/* Διακριτικό gradient στο κάτω μέρος της φωτο για ομαλή μετάβαση */}
                <div
                  className={`pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t ${
                    isNightMode ? 'from-[#081529]/85 to-transparent' : 'from-white/75 to-transparent'
                  }`}
                />

                {item.badge !== 'NONE' && (
                  <div className="absolute top-2.5 left-2.5 z-10">
                    {renderBadgePill(item.badge)}
                  </div>
                )}

                {!item.isAvailable && (
                  <div className="absolute top-2.5 right-2.5 z-10 bg-red-600 text-white text-xs font-black uppercase px-2.5 py-0.5 rounded shadow">
                    {soldOutLabel}
                  </div>
                )}
              </div>

              {/* Κάτω ζώνη κειμένου κάρτας */}
              <div
                className={`px-3.5 py-2.5 border-t shrink-0 ${
                  isNightMode
                    ? 'bg-[#081529] border-white/10 text-white'
                    : 'bg-white border-[#e3f2fd] text-[#0c2d48]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[0.98em] font-black uppercase tracking-tight leading-[1.15] line-clamp-2">
                    {item.title}
                  </h3>
                  <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                    {item.strikePrice !== null && (
                      <span className="text-[0.78em] font-bold line-through text-slate-400">
                        {item.strikePrice} DKK
                      </span>
                    )}
                    <span
                      className={`text-[1.06em] font-black whitespace-nowrap ${
                        isNightMode ? 'text-amber-300' : 'text-[#1565c0]'
                      }`}
                    >
                      {item.price} DKK
                    </span>
                  </div>
                </div>

                {showDescriptions && item.desc && (
                  <p
                    className={`text-[0.7em] font-semibold leading-[1.2] mt-1 line-clamp-2 ${
                      isNightMode ? 'text-sky-100/85' : 'text-[#1e4e79]'
                    }`}
                  >
                    {item.desc}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Κάτω μπάρα για τα υπόλοιπα πιάτα (7ο, 8ο κ.λπ.) όπως στη μακέτα */}
      {overflowItems.length > 0 && (
        <div
          className={`rounded-xl border px-4 py-2 shrink-0 flex flex-wrap items-center justify-around gap-x-6 gap-y-1 ${
            isNightMode
              ? 'bg-[#081529]/95 border-amber-300/25 text-white shadow-md'
              : 'bg-white/95 border-[#90caf9] text-[#0c2d48] shadow-xs'
          }`}
        >
          {overflowItems.map((item) => (
            <div
              key={item.id}
              className={`flex items-center gap-2 ${!item.isAvailable ? 'opacity-50' : ''}`}
            >
              <span className="text-[0.92em] font-black uppercase tracking-wide">
                {item.title}
              </span>
              {renderBadgePill(item.badge)}
              <span
                className={`text-[0.95em] font-black ${
                  isNightMode ? 'text-amber-300' : 'text-[#1565c0]'
                }`}
              >
                {item.price} DKK
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function resolveItemImageUrl(item: any): string | null {
  if (!item?.image_path || String(item.image_path).trim() === '') return null;
  const raw = String(item.image_path).trim();
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/')) {
    return raw;
  }
  return `${SUPABASE_IMAGE_URL}${raw}`;
}
