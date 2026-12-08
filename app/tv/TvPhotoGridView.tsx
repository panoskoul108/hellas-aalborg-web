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
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-600 text-white text-[10px] lg:text-[11px] font-black uppercase tracking-wider shadow-xs">
        <span>⭐</span>
        <span>BESTSELLER</span>
      </span>
    );
  }

  if (badge === 'NEW') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] lg:text-[11px] font-black uppercase tracking-wider shadow-xs">
        <span>✨</span>
        <span>NYHED</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 text-[#081d33] text-[10px] lg:text-[11px] font-black uppercase tracking-wider shadow-xs">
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
  const photoItems = items.filter((it) => Boolean(it.imageUrl));
  const textItems = items.filter((it) => !it.imageUrl);

  const photoColsClass =
    photoItems.length <= 2
      ? 'grid-cols-2'
      : photoItems.length === 4
      ? 'grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-3';

  const textColsClass =
    textItems.length <= 2
      ? 'grid-cols-2'
      : textItems.length === 4
      ? 'grid-cols-2'
      : 'grid-cols-2 lg:grid-cols-3';

  return (
    <div className="h-full flex flex-col justify-between gap-2.5 py-0.5">
      {/* Πάνω ζώνη: Μεγάλες κάρτες με τις πραγματικές φωτογραφίες προϊόντων */}
      {photoItems.length > 0 && (
        <div
          className={`grid ${photoColsClass} gap-3 flex-1 min-h-0`}
        >
          {photoItems.map((item) => (
            <article
              key={item.id}
              className={`rounded-2xl border overflow-hidden flex flex-col min-h-0 transition-transform ${
                !item.isAvailable ? 'opacity-50' : ''
              } ${
                isNightMode
                  ? 'bg-[#0b1f3a]/95 border-amber-300/30 shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
                  : 'bg-white/95 border-[#90caf9] shadow-[0_8px_24px_rgba(13,59,102,0.12)]'
              }`}
            >
              {/* Περιοχή Φωτογραφίας */}
              <div
                className={`relative flex-1 min-h-0 w-full overflow-hidden flex items-center justify-center ${
                  isNightMode
                    ? 'bg-gradient-to-b from-[#132f54] to-[#08162b]'
                    : 'bg-gradient-to-b from-[#eef7ff] to-[#dceeff]'
                }`}
              >
                <img
                  src={item.imageUrl!}
                  alt={item.title}
                  className="w-full h-full object-contain p-2 drop-shadow-[0_10px_18px_rgba(0,0,0,0.28)]"
                />

                {item.badge !== 'NONE' && (
                  <div className="absolute top-2.5 left-2.5">
                    {renderBadgePill(item.badge)}
                  </div>
                )}

                {!item.isAvailable && (
                  <div className="absolute top-2.5 right-2.5 bg-red-600 text-white text-[11px] font-black uppercase px-2.5 py-0.5 rounded">
                    {soldOutLabel}
                  </div>
                )}
              </div>

              {/* Πληροφορίες & Τιμή */}
              <div
                className={`px-3.5 py-2.5 border-t shrink-0 ${
                  isNightMode
                    ? 'bg-[#081529] border-white/10 text-white'
                    : 'bg-white border-[#e3f2fd] text-[#0c2d48]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-[1.02em] font-black uppercase tracking-tight leading-tight truncate">
                    {item.title}
                  </h3>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.strikePrice !== null && (
                      <span className="text-[0.8em] font-bold line-through text-slate-400">
                        {item.strikePrice} DKK
                      </span>
                    )}
                    <span
                      className={`text-[1.08em] font-black whitespace-nowrap ${
                        isNightMode ? 'text-amber-300' : 'text-[#1565c0]'
                      }`}
                    >
                      {item.price} DKK
                    </span>
                  </div>
                </div>

                {showDescriptions && item.desc && (
                  <p
                    className={`text-[0.72em] font-semibold leading-snug mt-1 line-clamp-2 ${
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

      {/* Κάτω ζώνη: Τα υπόλοιπα προϊόντα της TV 1 σε καθαρές κάρτες */}
      {textItems.length > 0 && (
        <div className={`grid ${textColsClass} gap-2.5 shrink-0`}>
          {textItems.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border px-3.5 py-2 flex flex-col justify-between gap-1 ${
                !item.isAvailable ? 'opacity-50' : ''
              } ${
                isNightMode
                  ? 'bg-[#0b1f3a]/95 border-sky-400/25 text-white shadow-[0_6px_18px_rgba(0,0,0,0.35)]'
                  : 'bg-white/95 border-[#90caf9]/80 text-[#0c2d48] shadow-[0_4px_14px_rgba(13,59,102,0.07)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <h3 className="text-[0.95em] font-black uppercase leading-tight truncate">
                    {item.title}
                  </h3>
                  {renderBadgePill(item.badge)}
                  {!item.isAvailable && (
                    <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                      {soldOutLabel}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.strikePrice !== null && (
                    <span className="text-[0.78em] font-bold line-through text-slate-400">
                      {item.strikePrice} DKK
                    </span>
                  )}
                  <span
                    className={`text-[0.98em] font-black whitespace-nowrap ${
                      isNightMode ? 'text-amber-300' : 'text-[#1565c0]'
                    }`}
                  >
                    {item.price} DKK
                  </span>
                </div>
              </div>

              {showDescriptions && item.desc && (
                <p
                  className={`text-[0.68em] font-semibold leading-tight line-clamp-2 ${
                    isNightMode ? 'text-sky-100/80' : 'text-[#133b5c]'
                  }`}
                >
                  {item.desc}
                </p>
              )}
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
