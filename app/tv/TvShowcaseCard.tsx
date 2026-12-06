'use client';

import React from 'react';
import { TvShowcasePhoto } from './tvTypes';

interface TvShowcaseCardProps {
  photo: TvShowcasePhoto;
  dragModeEnabled: boolean;
  isNightMode: boolean;
  onStartMove: (photoId: string) => void;
  onStartResize: (
    photoId: string,
    startX: number,
    startY: number,
    startWidth: number,
    startHeight: number
  ) => void;
}

function getDefaultPhotoBox(size: TvShowcasePhoto['size']) {
  if (size === 'xl') return { w: 384, h: 256 };
  if (size === 'lg') return { w: 320, h: 224 };
  if (size === 'sm') return { w: 208, h: 144 };
  return { w: 288, h: 192 };
}

export default function TvShowcaseCard({
  photo,
  dragModeEnabled,
  isNightMode,
  onStartMove,
  onStartResize,
}: TvShowcaseCardProps) {
  const fallbackBox = getDefaultPhotoBox(photo.size);
  const currentW = photo.widthPx ?? fallbackBox.w;
  const currentH = photo.heightPx ?? fallbackBox.h;

  const isTinyCard = currentH < 145 || currentW < 170;
  const showAdaptiveCaption = photo.showCaption && !isTinyCard;
  const captionFontClass =
    currentW < 230 ? 'text-[9px] leading-none' : 'text-[11px] lg:text-xs leading-tight';

  const cardSurfaceClass = isNightMode
    ? 'bg-[#0b1f3a]/90 border-amber-300/40 shadow-[0_14px_30px_rgba(0,0,0,0.45)]'
    : 'bg-white/80 border-white/90 shadow-[0_12px_28px_rgba(13,59,102,0.16)]';

  const captionSurfaceClass = isNightMode
    ? 'bg-[#071426]/95 border-amber-300/25 text-white'
    : 'bg-white/90 border-white/80 text-[#0d3b66]';

  return (
    <div
      onPointerDown={(e) => {
        if (!dragModeEnabled) return;
        e.stopPropagation();
        onStartMove(photo.id);
      }}
      style={{
        left: `${photo.xPercent}%`,
        top: `${photo.yPercent}%`,
        width: `${currentW}px`,
        height: `${currentH}px`,
      }}
      className={`fixed z-40 rounded-2xl overflow-hidden backdrop-blur-md border flex flex-col p-1 transition-shadow ${cardSurfaceClass} ${
        dragModeEnabled
          ? 'border-amber-400 cursor-grab active:cursor-grabbing ring-4 ring-amber-400/30'
          : 'pointer-events-none'
      }`}
    >
      <div
        className={`relative flex-1 min-h-0 w-full rounded-xl overflow-hidden ${
          isNightMode ? 'bg-[#08172c]' : 'bg-white/60'
        }`}
      >
        <img
          src={photo.imageUrl}
          alt={photo.label}
          draggable={false}
          className="w-full h-full object-contain"
        />
      </div>

      {showAdaptiveCaption && (
        <div
          className={`mt-1 px-2 py-1 rounded-lg border flex items-center justify-between gap-1.5 shrink-0 ${captionSurfaceClass}`}
        >
          <span className={`font-black break-words ${captionFontClass}`}>{photo.label}</span>
          {typeof photo.price === 'number' && photo.price > 0 && (
            <span
              className={`font-black whitespace-nowrap shrink-0 ${captionFontClass} ${
                isNightMode ? 'text-amber-300' : 'text-[#1565c0]'
              }`}
            >
              {photo.price} kr
            </span>
          )}
        </div>
      )}

      {dragModeEnabled && (
        <button
          type="button"
          aria-label="Resize photo"
          onPointerDown={(e) => {
            e.stopPropagation();
            onStartResize(photo.id, e.clientX, e.clientY, currentW, currentH);
          }}
          className="absolute bottom-1 right-1 w-5 h-5 rounded-md bg-amber-400 text-[#081d33] font-black text-[11px] flex items-center justify-center shadow cursor-nwse-resize hover:bg-amber-300"
        >
          ↘
        </button>
      )}
    </div>
  );
}
