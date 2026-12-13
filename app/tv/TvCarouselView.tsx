'use client';

import React, { useState } from 'react';

export interface TvCarouselSlide {
  id: string;
  title: string;
  price: number | null;
  imageUrl: string;
  showCaption?: boolean;
}

interface TvCarouselViewProps {
  slides: TvCarouselSlide[];
  activeIndex: number;
  editorOpen: boolean;
  onToggleEditor: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export default function TvCarouselView({
  slides,
  activeIndex,
  editorOpen,
  onToggleEditor,
  onPrev,
  onNext,
}: TvCarouselViewProps) {
  const [portraitByUrl, setPortraitByUrl] = useState<Record<string, boolean>>({});

  const activeSlide =
    slides.length > 0 ? slides[activeIndex % slides.length] : null;

  const isPortrait = activeSlide
    ? Boolean(portraitByUrl[activeSlide.imageUrl])
    : false;

  const shouldShowCaption = activeSlide
    ? activeSlide.showCaption !== false
    : false;

  const handleImageLoad = (
    imageUrl: string,
    e: React.SyntheticEvent<HTMLImageElement>
  ) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (!naturalWidth || !naturalHeight) return;
    const nextIsPortrait = naturalHeight > naturalWidth;
    setPortraitByUrl((prev) =>
      prev[imageUrl] === nextIsPortrait ? prev : { ...prev, [imageUrl]: nextIsPortrait }
    );
  };

  return (
    <div
      onClick={(e) => e.detail === 3 && onToggleEditor()}
      className="relative w-full h-full overflow-hidden bg-black"
    >
      {activeSlide ? (
        <>
          {isPortrait && (
            <img
              src={activeSlide.imageUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center blur-2xl scale-110 brightness-55 transition-all duration-500"
            />
          )}

          <img
            src={activeSlide.imageUrl}
            alt={activeSlide.title}
            onLoad={(e) => handleImageLoad(activeSlide.imageUrl, e)}
            className={`relative w-full h-full transition-all duration-500 ${
              isPortrait
                ? 'object-contain object-center p-2 sm:p-4'
                : 'object-cover object-center'
            }`}
          />

          {shouldShowCaption && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/90 via-black/45 to-transparent"
              />

              <div className="absolute inset-x-0 bottom-0 z-10 px-6 lg:px-10 py-5 flex items-end justify-between gap-6 text-white">
                <h2 className="text-3xl lg:text-5xl font-black tracking-tight leading-tight drop-shadow-md">
                  {activeSlide.title}
                </h2>
                {typeof activeSlide.price === 'number' && activeSlide.price > 0 && (
                  <span className="text-3xl lg:text-5xl font-black text-amber-300 whitespace-nowrap drop-shadow-md">
                    {activeSlide.price} DKK
                  </span>
                )}
              </div>
            </>
          )}

          {editorOpen && slides.length > 1 && (
            <div className="absolute top-3 right-3 z-20 flex items-center gap-2 bg-black/70 backdrop-blur-xs px-3 py-1.5 rounded-xl text-xs text-white">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPrev();
                }}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold"
              >
                ◀
              </button>
              <span className="font-bold">
                {(activeIndex % slides.length) + 1} / {slides.length}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onNext();
                }}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold"
              >
                ▶
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="h-full flex flex-col items-center justify-center text-white/80">
          <p className="text-lg font-bold">
            Δεν βρέθηκαν φωτογραφίες προϊόντων για το Carousel.
          </p>
          <p className="text-xs mt-1">
            Πάτησε <strong>E</strong> για να ανοίξεις το panel.
          </p>
        </div>
      )}
    </div>
  );
}
