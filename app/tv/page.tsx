'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase } from '../supabase';
import { translateCategory } from '../utils/orderTranslations';

const SUPABASE_IMAGE_URL =
  'https://keolpijcsvwsrzkjqtkc.supabase.co/storage/v1/object/public/menu-images/';

type TvKey = '1' | '2';

const HEADER_COPY: Record<
  'da' | 'en' | 'el',
  {
    phonePrefix: string;
    soldOut: string;
    emptyScreen: string;
    emptyHint: string;
    loading: string;
    welcomeTitle: string;
    welcomeDesc: string;
    tvTaglines: Record<TvKey, string>;
  }
> = {
  da: {
    phonePrefix: 'Tlf.',
    soldOut: 'Udsolgt',
    emptyScreen: 'Ingen varer på denne skærm.',
    emptyHint: 'Tjek TV_CONFIG eller tryk E for hurtige indstillinger.',
    loading: 'Indlæser menu...',
    welcomeTitle: 'Velkommen til',
    welcomeDesc: 'Frisklavet gyros pita, pita club, portioner og kombo tilbud.',
    tvTaglines: {
      '1': 'ÆGTE GRÆSK MAD • PITA, CLUB, PORTIONER & KOMBO TILBUD',
      '2': 'DIPS, TILBEHØR & KOMBO TILBUD',
    },
  },
  en: {
    phonePrefix: 'Tel.',
    soldOut: 'Sold out',
    emptyScreen: 'No items configured for this screen.',
    emptyHint: 'Check TV_CONFIG or press E for quick settings.',
    loading: 'Loading menu...',
    welcomeTitle: 'Welcome to',
    welcomeDesc: 'Freshly prepared gyros pita, pita club, portions & combo deals.',
    tvTaglines: {
      '1': 'AUTHENTIC GREEK FOOD • PITA, CLUB, PORTIONS & COMBO DEALS',
      '2': 'DIPS, SIDES & COMBO DEALS',
    },
  },
  el: {
    phonePrefix: 'Τηλ.',
    soldOut: 'Εξαντλήθηκε',
    emptyScreen: 'Δεν υπάρχουν διαθέσιμα είδη για αυτή την οθόνη.',
    emptyHint: 'Ελέγξτε το TV_CONFIG ή πατήστε E για γρήγορες ρυθμίσεις.',
    loading: 'Φόρτωση μενού...',
    welcomeTitle: 'Καλώς ήρθατε στο',
    welcomeDesc: 'Φρέσκος γύρος, πίτες, μερίδες και προσφορές με μεράκι.',
    tvTaglines: {
      '1': 'ΑΥΘΕΝΤΙΚΗ ΕΛΛΗΝΙΚΗ ΓΕΥΣΗ • PITA, CLUB, PORTIONER & KOMBO',
      '2': 'DIPS & TILBEHØR',
    },
  },
};

// ============================================================================
// ΓΡΗΓΟΡΗ ΔΙΑΜΟΡΦΩΣΗ 2 ΟΘΟΝΩΝ (ΑΛΛΑΖΕΙΣ ΕΔΩ ΣΕ 5 ΔΕΥΤΕΡΟΛΕΠΤΑ)
// ============================================================================
const TV_CONFIG: Record<
  TvKey,
  {
    categories: string[];
    featuredCategory?: string;
    showStoreCard?: boolean;
  }
> = {
  '1': {
    categories: [
      'GYROS PITA',
      'PITA CLUB',
      'PORTIONER',
      'DOBBELT INDBAGT PITA',
      'DOBBELT INDBAGT PITA (SKEPASTI)',
      'HALLOUMI PITA',
      'VEGETERIAN PITA',
    ],
    featuredCategory: 'KOMBO TILBUD',
    showStoreCard: false,
  },
  '2': {
    categories: ['DIPS', 'TILBEHØR'],
    showStoreCard: true,
  },
};

const STORE_CONTACT = {
  name: 'HELLAS AALBORG',
  address: 'Ved Stranden 21',
  phone: '42 17 77 54',
};

function TvMenuBoardInner() {
  const searchParams = useSearchParams();

  const paramTv = searchParams.get('tv');
  const initialTv: TvKey = paramTv === '2' ? '2' : '1';

  const paramLang = searchParams.get('lang');
  const initialLang: 'da' | 'en' | 'el' =
    paramLang === 'en' || paramLang === 'el' ? paramLang : 'da';

  const [tvScreen, setTvScreen] = useState<TvKey>(initialTv);
  const [lang, setLang] = useState<'da' | 'en' | 'el'>(initialLang);
  const [density, setDensity] = useState<'compact' | 'normal' | 'large'>('normal');
  const [showQuickBar, setShowQuickBar] = useState<boolean>(
    searchParams.get('edit') === '1'
  );

  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastSync, setLastSync] = useState('');

  useEffect(() => {
    const nextTv = searchParams.get('tv');
    if (nextTv === '1' || nextTv === '2') {
      setTvScreen(nextTv);
    }
    const nextLang = searchParams.get('lang');
    if (nextLang === 'da' || nextLang === 'en' || nextLang === 'el') {
      setLang(nextLang);
    }
    if (searchParams.get('edit') === '1') {
      setShowQuickBar(true);
    }
  }, [searchParams]);

  const fetchMenu = useCallback(async () => {
    try {
      const { data } = await supabase
        .from('menu_items')
        .select('*')
        .order('sort_order', { ascending: true });

      if (data) {
        setMenuItems(data);
        setLastSync(
          new Date().toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' })
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMenu();
    const interval = setInterval(fetchMenu, 60000);
    return () => clearInterval(interval);
  }, [fetchMenu]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'e' || e.key === 'E') {
        setShowQuickBar((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const copy = HEADER_COPY[lang];
  const activeConfig = TV_CONFIG[tvScreen];

  const getItemsForCategory = (catName: string) => {
    const normalized = catName.toUpperCase().trim();
    return menuItems.filter(
      (item) => (item.category || '').toUpperCase().trim() === normalized
    );
  };

  const standardCategories = activeConfig.categories
    .map((cat) => ({
      key: cat,
      title: translateCategory(cat, lang),
      items: getItemsForCategory(cat),
    }))
    .filter((g) => g.items.length > 0);

  const featuredGroup = activeConfig.featuredCategory
    ? {
        key: activeConfig.featuredCategory,
        title: translateCategory(activeConfig.featuredCategory, lang),
        items: getItemsForCategory(activeConfig.featuredCategory),
      }
    : null;

  const hasAnyContent =
    standardCategories.length > 0 ||
    (featuredGroup && featuredGroup.items.length > 0) ||
    Boolean(activeConfig.showStoreCard);

  const getItemTitle = (item: any) =>
    item[`title_${lang}`] || item.title_da || item.title_en || item.title_el || item.name || '';

  const getItemDesc = (item: any) =>
    item[`desc_${lang}`] || item.desc_da || item.desc_en || item.desc_el || '';

  const getItemPrice = (item: any) => {
    const val = item.price_takeaway ?? item.price ?? item.final_price ?? item.price_dkk ?? 0;
    return Number(val) || 0;
  };

  const itemTitleClass =
    density === 'large'
      ? 'text-lg xl:text-xl'
      : density === 'compact'
      ? 'text-sm xl:text-base'
      : 'text-base xl:text-lg';

  const itemPriceClass =
    density === 'large'
      ? 'text-lg xl:text-xl'
      : density === 'compact'
      ? 'text-sm xl:text-base'
      : 'text-base xl:text-lg';

  const itemDescClass =
    density === 'large'
      ? 'text-xs xl:text-sm'
      : density === 'compact'
      ? 'text-[10px] xl:text-xs'
      : 'text-[11px] xl:text-xs';

  const imageSizeClass =
    density === 'large'
      ? 'w-24 h-24 xl:w-28 xl:h-28'
      : density === 'compact'
      ? 'w-16 h-16 xl:w-20 xl:h-20'
      : 'w-20 h-20 xl:w-24 xl:h-24';

  const rowPadClass =
    density === 'large'
      ? 'py-2.5 px-3.5'
      : density === 'compact'
      ? 'py-1.5 px-3'
      : 'py-2 px-3.5';

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#eaf5fc] via-[#f6fbff] to-[#e1f1fb] text-[#0c2d48] flex flex-col select-none overflow-x-hidden">
      {/* ΚΡΥΦΗ ΜΠΑΡΑ ΓΡΗΓΟΡΗΣ ΡΥΘΜΙΣΗΣ (Πλήκτρο "E" ή διπλό κλικ στα στοιχεία καταστήματος) */}
      {showQuickBar && (
        <div className="bg-[#0a2540] text-white px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs z-50 border-b border-sky-300/20">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-sky-300 uppercase tracking-wider">TV:</span>
            {(['1', '2'] as TvKey[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setTvScreen(k)}
                className={`px-2.5 py-0.5 rounded font-bold transition-colors ${
                  tvScreen === k
                    ? 'bg-sky-400 text-[#07192c]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {k}
              </button>
            ))}

            <span className="font-bold text-sky-300 uppercase tracking-wider ml-2">
              Size:
            </span>
            {(
              [
                { id: 'compact', label: 'S' },
                { id: 'normal', label: 'M' },
                { id: 'large', label: 'L' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDensity(opt.id)}
                className={`px-2.5 py-0.5 rounded font-bold transition-colors ${
                  density === opt.id
                    ? 'bg-white text-[#0c2d48]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {opt.label}
              </button>
            ))}

            <span className="font-bold text-sky-300 uppercase tracking-wider ml-2">
              Lang:
            </span>
            {(['da', 'en', 'el'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={`px-2.5 py-0.5 rounded font-bold uppercase transition-colors ${
                  lang === l
                    ? 'bg-sky-400 text-[#07192c]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchMenu}
              className="px-2.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-sky-200 font-semibold"
            >
              ↻ {lastSync || '--:--'}
            </button>
            <button
              type="button"
              onClick={() => setShowQuickBar(false)}
              className="px-2.5 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white font-bold"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* ΛΕΥΚΟΣ & ΓΑΛΑΖΙΟΣ HEADER */}
      <header className="relative bg-white/95 border-b border-[#1d6fa5]/20 px-4 xl:px-7 py-2.5 shadow-xs">
        <div className="h-1 w-full bg-gradient-to-r from-[#1565c0] via-[#42a5f5] to-[#1565c0] absolute top-0 left-0" />

        <div className="max-w-[1880px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pt-0.5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-block w-2 h-2 rounded-full bg-[#1976d2]" />
              <h1 className="text-xl xl:text-3xl font-black tracking-wide uppercase text-[#0d3b66] leading-none">
                {STORE_CONTACT.name}
              </h1>
            </div>
            <p className="text-[11px] xl:text-xs font-bold tracking-wider uppercase text-[#1e6091] mt-1 pl-4">
              {copy.tvTaglines[tvScreen]}
            </p>
          </div>

          <div
            onDoubleClick={() => setShowQuickBar((prev) => !prev)}
            className="sm:text-right cursor-pointer pl-4 sm:pl-0"
          >
            <p className="text-xs xl:text-sm font-extrabold text-[#0d3b66] leading-tight">
              {STORE_CONTACT.address}
            </p>
            <p className="text-[11px] xl:text-xs font-bold text-[#1976d2] leading-tight mt-0.5">
              {copy.phonePrefix} {STORE_CONTACT.phone}
            </p>
          </div>
        </div>
      </header>

      {/* ΚΥΡΙΩΣ ΠΙΝΑΚΑΣ ΜΕΝΟΥ */}
      <main className="flex-1 max-w-[1880px] w-full mx-auto px-3 xl:px-5 py-2.5 xl:py-3 flex flex-col gap-3">
        {isLoading ? (
          <div className="h-[65vh] flex items-center justify-center text-[#1565c0] font-bold text-base">
            {copy.loading}
          </div>
        ) : !hasAnyContent ? (
          <div className="h-[65vh] flex flex-col items-center justify-center text-[#355c7d] gap-1">
            <p className="text-base font-bold">{copy.emptyScreen}</p>
            <p className="text-xs text-[#5c7d99]">{copy.emptyHint}</p>
          </div>
        ) : (
          <>
            {/* ΚΑΝΟΝΙΚΕΣ ΚΑΤΗΓΟΡΙΕΣ */}
            {standardCategories.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 xl:gap-3.5 items-start">
                {standardCategories.map((group) => (
                  <section
                    key={group.key}
                    className="bg-white rounded-xl border border-[#90caf9]/65 shadow-[0_4px_14px_rgba(13,59,102,0.06)] overflow-hidden"
                  >
                    <div className="bg-[#f2f9ff] border-b-2 border-[#1e88e5] px-3.5 py-1.5 flex items-center">
                      <h2 className="text-xs xl:text-sm font-black uppercase tracking-wider text-[#0f4c81]">
                        {group.title}
                      </h2>
                    </div>

                    <div className="divide-y divide-[#eaf4fc]">
                      {group.items.map((item) => {
                        const available = item.is_available !== false;
                        const price = getItemPrice(item);
                        const desc = getItemDesc(item);

                        return (
                          <div
                            key={item.id}
                            className={`${rowPadClass} flex items-center justify-between gap-3 transition-colors ${
                              !available ? 'opacity-45 bg-slate-50' : 'hover:bg-[#f4faff]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              {item.image_path && (
                                <img
                                  src={`${SUPABASE_IMAGE_URL}${item.image_path}`}
                                  alt={getItemTitle(item)}
                                  className={`${imageSizeClass} rounded-xl object-cover shrink-0 border border-[#bbdefb] bg-[#e3f2fd]`}
                                />
                              )}

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <h3
                                    className={`${itemTitleClass} font-extrabold text-[#0c2d48] leading-snug`}
                                  >
                                    {getItemTitle(item)}
                                  </h3>
                                  {!available && (
                                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                                      {copy.soldOut}
                                    </span>
                                  )}
                                </div>

                                {desc && (
                                  <p
                                    className={`${itemDescClass} text-[#4a6b88] leading-snug mt-0.5 line-clamp-2`}
                                  >
                                    {desc}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="shrink-0 text-right">
                              <span
                                className={`${itemPriceClass} font-black text-[#1565c0] whitespace-nowrap`}
                              >
                                {price} DKK
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {/* FEATURED ΕΝΟΤΗΤΑ (π.χ. KOMBO TILBUD) + ΚΑΡΤΑ ΚΑΤΑΣΤΗΜΑΤΟΣ */}
            {( (featuredGroup && featuredGroup.items.length > 0) || activeConfig.showStoreCard ) && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-2.5 xl:gap-3.5 items-stretch">
                {featuredGroup && featuredGroup.items.length > 0 && (
                  <section
                    className={`${
                      activeConfig.showStoreCard ? 'xl:col-span-9' : 'xl:col-span-12'
                    } bg-white rounded-xl border border-[#64b5f6]/80 shadow-[0_4px_16px_rgba(13,59,102,0.07)] overflow-hidden`}
                  >
                    <div className="bg-[#e8f4fd] border-b-2 border-[#1565c0] px-3.5 py-1.5 flex items-center justify-between">
                      <h2 className="text-xs xl:text-sm font-black uppercase tracking-wider text-[#0d3b66]">
                        {featuredGroup.title}
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#eaf4fc]">
                      {featuredGroup.items.map((item) => {
                        const available = item.is_available !== false;
                        const price = getItemPrice(item);
                        const desc = getItemDesc(item);

                        return (
                          <div
                            key={item.id}
                            className={`${rowPadClass} border-b border-[#eaf4fc] flex items-center justify-between gap-3 transition-colors ${
                              !available ? 'opacity-45 bg-slate-50' : 'hover:bg-[#f4faff]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              {item.image_path && (
                                <img
                                  src={`${SUPABASE_IMAGE_URL}${item.image_path}`}
                                  alt={getItemTitle(item)}
                                  className={`${imageSizeClass} rounded-xl object-cover shrink-0 border border-[#bbdefb] bg-[#e3f2fd]`}
                                />
                              )}

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <h3
                                    className={`${itemTitleClass} font-extrabold text-[#0c2d48] leading-snug`}
                                  >
                                    {getItemTitle(item)}
                                  </h3>
                                  {!available && (
                                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                                      {copy.soldOut}
                                    </span>
                                  )}
                                </div>

                                {desc && (
                                  <p
                                    className={`${itemDescClass} text-[#4a6b88] leading-snug mt-0.5 line-clamp-2`}
                                  >
                                    {desc}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="shrink-0 text-right">
                              <span
                                className={`${itemPriceClass} font-black text-[#1565c0] whitespace-nowrap`}
                              >
                                {price} DKK
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {activeConfig.showStoreCard && (
                  <section
                    className={`${
                      featuredGroup && featuredGroup.items.length > 0
                        ? 'xl:col-span-3'
                        : 'xl:col-span-12'
                    } bg-gradient-to-br from-[#0f4c81] via-[#1565c0] to-[#1e88e5] text-white rounded-xl p-4 shadow-[0_6px_18px_rgba(21,101,192,0.18)] border border-white/40 flex flex-col justify-between gap-2`}
                  >
                    <div className="border-b border-white/20 pb-2">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-sky-100">
                        {copy.welcomeTitle}
                      </p>
                      <h2 className="text-lg xl:text-xl font-black uppercase tracking-wide mt-0.5">
                        {STORE_CONTACT.name}
                      </h2>
                    </div>

                    <div className="space-y-0.5">
                      <p className="text-sm xl:text-base font-extrabold text-white">
                        {STORE_CONTACT.address}
                      </p>
                      <p className="text-xs xl:text-sm font-semibold text-sky-100">
                        {copy.phonePrefix} {STORE_CONTACT.phone}
                      </p>
                    </div>

                    <p className="text-xs text-sky-50/95 leading-snug">
                      {copy.welcomeDesc}
                    </p>
                  </section>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default function TvPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#eaf5fc] flex items-center justify-center text-[#1565c0] font-bold text-base">
          Indlæser menu...
        </div>
      }
    >
      <TvMenuBoardInner />
    </Suspense>
  );
}
