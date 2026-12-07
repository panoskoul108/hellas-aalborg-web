'use client';

import React from 'react';
import { TvShowcasePhoto } from './tvTypes';

interface TvBottomVerticalLoopProps {
  photos: TvShowcasePhoto[];
  isNightMode: boolean;
}

export default function TvBottomVerticalLoop({
  photos,
  isNightMode,
}: TvBottomVerticalLoopProps) {
  if (!photos || photos.length === 0) return null;

  // Διπλασιάζουμε τη σειρά ώστε η λωρίδα να κυλάει συνεχόμενα χωρίς κενό στο τέλος
  const loopItems = [...photos, ...photos];

  return (
    <div
      className={`mt-2.5 w-full rounded-2xl border overflow-hidden px-2 py-2 ${
        isNightMode
          ? 'bg-[#0b1f3a]/90 border-amber-300/25'
          : 'bg-white/85 backdrop-blur-xs border-[#90caf9]/80 shadow-[0_6px_18px_rgba(13,59,102,0.08)]'
      }`}
    >
      <style jsx>{`
        @keyframes tvVerticalStripLoop {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        .tv-strip-track {
          display: flex;
          width: max-content;
          animation: tvVerticalStripLoop 28s linear infinite;
        }
        .tv-strip-track:hover {
          animation-play-state: paused;
        }
      `}</style>

      <div className="tv-strip-track gap-2.5">
        {loopItems.map((photo, idx) => (
          <div
            key={`${photo.id}_${idx}`}
            className={`w-44 sm:w-52 lg:w-60 h-44 sm:h-48 lg:h-52 shrink-0 rounded-xl overflow-hidden border relative flex flex-col justify-end ${
              isNightMode
                ? 'bg-[#081529] border-white/15'
                : 'bg-[#f4faff] border-[#bbdefb]'
            }`}
          >
            <img
              src={photo.imageUrl}
              alt={photo.label}
              draggable={false}
              className="w-full h-full object-cover object-top"
            />
            {photo.showCaption && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2.5 py-1.5 flex items-end justify-between gap-1.5 text-white">
                <span className="text-[11px] font-black leading-tight truncate">
                  {photo.label}
                </span>
                {typeof photo.price === 'number' && photo.price > 0 && (
                  <span className="text-[11px] font-black text-amber-300 whitespace-nowrap shrink-0">
                    {photo.price} kr
                  </span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
