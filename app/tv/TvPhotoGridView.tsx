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
  comboNumber?: number | null;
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
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] lg:text-[11px] font-black uppercase tracking-wider shadow-md">
        <span>⭐</span>
        <span>BESTSELLER</span>
      </span>
    );
  }

  if (badge === 'NEW') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] lg:text-[11px] font-black uppercase tracking-wider shadow-md">
        <span>✨</span>
        <span>NYHED</span>
      </span>
    );
  }

  if (badge === 'VEGETARIAN') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-lime-600 text-white text-[10px] lg:text-[11px] font-black uppercase tracking-wider shadow-md">
        <span>🌱</span>
        <span>VEGETARIAN</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400 text-[#081d33] text-[10px] lg:text-[11px] font-black uppercase tracking-wider shadow-md">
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

  const featuredCards = allPhotoItems.slice(0, 8);
  const overflowItems = [...allPhotoItems.slice(8), ...noPhotoItems];

  const gridLayoutClass =
    featuredCards.length <= 2
      ? 'grid-cols-2 grid-rows-1'
      : featuredCards.length <= 4
      ? 'grid-cols-2 grid-rows-2'
      : featuredCards.length <= 6
      ? 'grid-cols-3 grid-rows-2'
      : 'grid-cols-4 grid-rows-2';

  return (
    <div className="h-full w-full flex flex-col justify-between gap-2 overflow-hidden">
      {featuredCards.length > 0 && (
        <div className={`grid ${gridLayoutClass} gap-2.5 flex-1 min-h-0`}>
          {featuredCards.map((item) => {
            const prefix =
              typeof item.comboNumber === 'number' && item.comboNumber > 0
                ? `${item.comboNumber}. `
                : '';
            return (
              <article
                key={item.id}
                className={`rounded-xl border overflow-hidden flex flex-col min-h-0 ${
                  !item.isAvailable ? 'opacity-50' : ''
                } ${
                  isNightMode
                    ? 'bg-[#0b1f3a] border-amber-300/35 shadow-[0_8px_22px_rgba(0,0,0,0.45)]'
                    : 'bg-white border-[#90caf9] shadow-[0_6px_18px_rgba(13,59,102,0.11)]'
                }`}
              >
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
                    className="w-full h-full object-cover object-center scale-[1.12]"
                  />

                  <div
                    className={`pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t ${
                      isNightMode
                        ? 'from-[#081529]/80 to-transparent'
                        : 'from-white/70 to-transparent'
                    }`}
                  />

                  {item.badge !== 'NONE' && (
                    <div className="absolute top-2 left-2 z-10">
                      {renderBadgePill(item.badge)}
                    </div>
                  )}

                  {!item.isAvailable && (
                    <div className="absolute top-2 right-2 z-10 bg-red-600 text-white text-[11px] font-black uppercase px-2 py-0.5 rounded shadow">
                      {soldOutLabel}
                    </div>
                  )}
                </div>

                <div
                  className={`px-2.5 py-1.5 border-t shrink-0 flex flex-col justify-center ${
                    showDescriptions ? 'h-[86px] xl:h-[92px]' : 'h-[48px]'
                  } ${
                    isNightMode
                      ? 'bg-[#081529] border-white/10 text-white'
                      : 'bg-white border-[#e3f2fd] text-[#0c2d48]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <h3 className="text-[0.68em] font-black uppercase tracking-tight leading-[1.12] line-clamp-2">
                      {prefix}
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-1 shrink-0">
                      {item.strikePrice !== null && (
                        <span className="text-[0.62em] font-bold line-through text-slate-400">
                          {item.strikePrice} DKK
                        </span>
                      )}
                      <span
                        className={`text-[0.76em] font-black whitespace-nowrap ${
                          isNightMode ? 'text-amber-300' : 'text-[#1565c0]'
                        }`}
                      >
                        {item.price} DKK
                      </span>
                    </div>
                  </div>

                  {showDescriptions && item.desc && (
                    <p
                      className={`text-[0.44em] font-medium leading-[1.1] mt-1 line-clamp-3 ${
                        isNightMode ? 'text-sky-100/80' : 'text-[#1e4e79]/90'
                      }`}
                    >
                      {item.desc}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {overflowItems.length > 0 && (
        <div
          className={`rounded-xl border px-4 py-1.5 shrink-0 flex flex-wrap items-center justify-around gap-x-6 gap-y-0.5 ${
            isNightMode
              ? 'bg-[#081529]/95 border-amber-300/25 text-white shadow-md'
              : 'bg-white/95 border-[#90caf9] text-[#0c2d48] shadow-xs'
          }`}
        >
          {overflowItems.map((item) => {
            const prefix =
              typeof item.comboNumber === 'number' && item.comboNumber > 0
                ? `${item.comboNumber}. `
                : '';
            return (
              <div
                key={item.id}
                className={`flex items-center gap-2 ${!item.isAvailable ? 'opacity-50' : ''}`}
              >
                <span className="text-[0.80em] font-black uppercase tracking-wide">
                  {prefix}
                  {item.title}
                </span>
                {renderBadgePill(item.badge)}
                <span
                  className={`text-[0.84em] font-black ${
                    isNightMode ? 'text-amber-300' : 'text-[#1565c0]'
                  }`}
                >
                  {item.price} DKK
                </span>
              </div>
            );
          })}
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
