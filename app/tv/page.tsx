'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase } from '../supabase';
import { translateCategory } from '../utils/orderTranslations';

const SUPABASE_IMAGE_URL =
  'https://keolpijcsvwsrzkjqtkc.supabase.co/storage/v1/object/public/menu-images/';

// ============================================================================
// ΓΡΗΓΟΡΗ ΔΙΑΜΟΡΦΩΣΗ ΟΘΟΝΩΝ (ΑΛΛΑΖΕΙΣ ΕΔΩ ΣΕ 5 ΔΕΥΤΕΡΟΛΕΠΤΑ)
// ============================================================================
type TvKey = '1' | '2' | '3';

const TV_SCREEN_CONFIG: Record<
  TvKey,
  {
    title: string;
    subtitle: string;
    categories: string[];
    showBrandCard?: boolean;
  }
> = {
  '1': {
    title: 'HELLAS AALBORG',
    subtitle: 'PITA • CLUB • PORTIONER',
    categories: [
      'GYROS PITA',
      'PITA CLUB',
      'PORTIONER',
      'DOBBELT INDBAGT PITA',
      'DOBBELT INDBAGT PITA (SKEPASTI)',
      'HALLOUMI PITA',
      'VEGETERIAN PITA',
    ],
    showBrandCard: false,
  },
  '2': {
    title: 'HELLAS AALBORG',
    subtitle: 'TILBEHØR • DRIKKEVARER • KOMBO',
    categories: ['TILBEHØR', 'DRIKKEVARER', 'KOMBO TILBUD'],
    showBrandCard: true,
  },
  '3': {
    title: 'HELLAS AALBORG',
    subtitle: 'KOMBO TILBUD & DIPS',
    categories: ['KOMBO TILBUD', 'DIPS', 'TILBEHØR'],
    showBrandCard: true,
  },
};

const STORE_INFO = {
  address: 'Ved Stranden 21',
  phone: '42 17 77 54',
  badge: '2025 • AALBORG',
};

function TvMenuBoardContent() {
  const searchParams = useSearchParams();

  const initialTvParam = searchParams.get('tv');
  const initialTv: TvKey =
    initialTvParam === '2' ? '2' : initialTvParam === '3' ? '3' : '1';

  const initialLangParam = searchParams.get('lang');
  const initialLang: 'da' | 'en' | 'el' =
    initialLangParam === 'en' || initialLangParam === 'el' ? initialLangParam : 'da';

  const [tvScreen, setTvScreen] = useState<TvKey>(initialTv);
  const [lang, setLang] = useState<'da' | 'en' | 'el'>(initialLang);
  const [density, setDensity] = useState<'compact' | 'normal' | 'large'>('normal');
  const [showQuickBar, setShowQuickBar] = useState<boolean>(
    searchParams.get('edit') === '1'
  );

  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  useEffect(() => {
    const paramTv = searchParams.get('tv');
    if (paramTv === '1' || paramTv === '2' || paramTv === '3') {
      setTvScreen(paramTv);
    }
    const paramLang = searchParams.get('lang');
    if (paramLang === 'da' || paramLang === 'en' || paramLang === 'el') {
      setLang(paramLang);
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
        setLastUpdated(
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

  // Πλήκτρο "E" για άνοιγμα/κλείσιμο γρήγορης μπάρας ρυθμίσεων στην οθόνη
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'e' || e.key === 'E') {
        setShowQuickBar((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentConfig = TV_SCREEN_CONFIG[tvScreen];

  const groupedCategories = currentConfig.categories
    .map((targetCat) => {
      const normalizedTarget = targetCat.toUpperCase().trim();
      const items = menuItems.filter(
        (item) => (item.category || '').toUpperCase().trim() === normalizedTarget
      );
      return {
        key: targetCat,
        label: translateCategory(targetCat, lang),
        items,
      };
    })
    .filter((group) => group.items.length > 0);

  const getTitle = (item: any) =>
    item[`title_${lang}`] || item.title_da || item.title_en || item.title_el || item.name || '';

  const getDesc = (item: any) =>
    item[`desc_${lang}`] || item.desc_da || item.desc_en || item.desc_el || '';

  const getPrice = (item: any) => {
    const rawPrice =
      item.price_takeaway ?? item.price ?? item.final_price ?? item.price_dkk ?? 0;
    return Number(rawPrice) || 0;
  };

  const titleSizeClass =
    density === 'large'
      ? 'text-xl xl:text-2xl'
      : density === 'compact'
      ? 'text-sm xl:text-base'
      : 'text-base xl:text-lg';

  const priceSizeClass =
    density === 'large'
      ? 'text-xl xl:text-2xl'
      : density === 'compact'
      ? 'text-sm xl:text-base'
      : 'text-base xl:text-xl';

  const descSizeClass =
    density === 'large'
      ? 'text-xs xl:text-sm'
      : density === 'compact'
      ? 'text-[10px] xl:text-[11px]'
      : 'text-[11px] xl:text-xs';

  const cardPaddingClass =
    density === 'large'
      ? 'p-3.5 xl:p-4'
      : density === 'compact'
      ? 'p-2 xl:p-2.5'
      : 'p-2.5 xl:p-3';

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#070d1a] via-[#0d1b33] to-[#081224] text-white select-none overflow-x-hidden flex flex-col">
      {/* ΔΙΑΚΡΙΤΙΚΗ ΜΠΑΡΑ ΓΡΗΓΟΡΗΣ ΑΛΛΑΓΗΣ (Ανοίγει με πάτημα "E" ή διπλό κλικ πάνω δεξιά) */}
      {showQuickBar && (
        <div className="bg-slate-950/95 border-b border-sky-500/30 px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs z-50">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-black uppercase tracking-wider text-sky-400">
              TV SCREEN:
            </span>
            {(['1', '2', '3'] as TvKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTvScreen(key)}
                className={`px-3 py-1 rounded-lg font-black uppercase border transition-colors ${
                  tvScreen === key
                    ? 'bg-sky-400 text-slate-950 border-sky-300'
                    : 'bg-slate-800 text-gray-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                TV {key}
              </button>
            ))}

            <span className="font-black uppercase tracking-wider text-amber-300 ml-2">
              SIZE:
            </span>
            {(
              [
                { id: 'compact', label: 'Compact' },
                { id: 'normal', label: 'Normal' },
                { id: 'large', label: 'Large' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDensity(d.id)}
                className={`px-2.5 py-1 rounded-lg font-bold border transition-colors ${
                  density === d.id
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-800 text-gray-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                {d.label}
              </button>
            ))}

            <span className="font-black uppercase tracking-wider text-emerald-300 ml-2">
              LANG:
            </span>
            {(['da', 'en', 'el'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={`px-2.5 py-1 rounded-lg font-black uppercase border transition-colors ${
                  lang === l
                    ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                    : 'bg-slate-800 text-gray-300 border-slate-700 hover:bg-slate-700'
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
              className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold border border-slate-700"
            >
              ↻ Sync ({lastUpdated || '--:--'})
            </button>
            <button
              type="button"
              onClick={() => setShowQuickBar(false)}
              className="px-2.5 py-1 rounded-lg bg-red-500/20 text-red-300 font-black border border-red-500/40"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* HEADER ΟΘΟΝΗΣ */}
      <header className="px-5 xl:px-8 pt-3 pb-2 flex items-center justify-between border-b border-sky-400/15 bg-slate-950/35">
        <div className="flex items-center gap-4">
          <div className="bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 font-black text-xs xl:text-sm px-3 py-1 rounded-md tracking-widest uppercase">
            TV #{tvScreen}
          </div>
          <div>
            <h1 className="text-xl xl:text-3xl font-black tracking-tight uppercase text-white leading-none">
              {currentConfig.title}
            </h1>
            <p className="text-[11px] xl:text-xs font-bold tracking-widest uppercase text-sky-300/80 mt-0.5">
              {currentConfig.subtitle}
            </p>
          </div>
        </div>

        <div
          onDoubleClick={() => setShowQuickBar((prev) => !prev)}
          className="text-right cursor-pointer"
          title="Διπλό κλικ ή πάτημα 'E' για γρήγορες ρυθμίσεις οθόνης"
        >
          <p className="text-xs xl:text-sm font-black text-white tracking-wide">
            {STORE_INFO.address} • {STORE_INFO.phone}
          </p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            {STORE_INFO.badge}
          </p>
        </div>
      </header>

      {/* ΚΥΡΙΩΣ ΠΕΡΙΕΧΟΜΕΝΟ ΟΘΟΝΗΣ */}
      <main className="flex-1 px-4 xl:px-7 py-3 xl:py-4 flex flex-col justify-between gap-4">
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center text-sky-400 font-black text-xl tracking-widest uppercase animate-pulse">
            Indlæser Menu...
          </div>
        ) : groupedCategories.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 gap-2">
            <p className="text-lg font-black uppercase">Ingen varer på TV #{tvScreen}</p>
            <p className="text-xs">
              Έλεγξε τις κατηγορίες στο <code className="text-sky-400">TV_SCREEN_CONFIG</code> ή πάτησε{' '}
              <strong className="text-white">E</strong>.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 xl:gap-5 items-start">
            {groupedCategories.map((group) => (
              <section
                key={group.key}
                className="bg-slate-900/75 border border-sky-400/20 rounded-2xl overflow-hidden shadow-xl flex flex-col"
              >
                {/* ΤΙΤΛΟΣ ΚΑΤΗΓΟΡΙΑΣ */}
                <div className="bg-gradient-to-r from-sky-500/20 via-blue-500/15 to-transparent px-4 py-2 border-b border-sky-400/20 flex items-center justify-between">
                  <h2 className="text-sm xl:text-lg font-black uppercase tracking-wider text-sky-300">
                    {group.label}
                  </h2>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {group.items.length}
                  </span>
                </div>

                {/* ΠΡΟΪΟΝΤΑ ΚΑΤΗΓΟΡΙΑΣ */}
                <div className="divide-y divide-white/5">
                  {group.items.map((item) => {
                    const isAvailable = item.is_available !== false;
                    const price = getPrice(item);
                    const desc = getDesc(item);

                    return (
                      <div
                        key={item.id}
                        className={`${cardPaddingClass} flex items-center justify-between gap-3 transition-colors ${
                          !isAvailable ? 'opacity-45 bg-red-950/15' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {item.image_path && (
                            <img
                              src={`${SUPABASE_IMAGE_URL}${item.image_path}`}
                              alt={getTitle(item)}
                              className="w-12 h-12 xl:w-14 xl:h-14 rounded-xl object-cover shrink-0 border border-white/10 bg-slate-800"
                            />
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <h3
                                className={`${titleSizeClass} font-black uppercase tracking-tight text-white leading-tight truncate`}
                              >
                                {getTitle(item)}
                              </h3>
                              {!isAvailable && (
                                <span className="bg-red-600 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded shrink-0">
                                  SOLD OUT
                                </span>
                              )}
                            </div>

                            {desc && (
                              <p
                                className={`${descSizeClass} text-slate-300/85 line-clamp-2 leading-snug mt-0.5`}
                              >
                                {desc}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 text-right pl-2">
                          <span
                            className={`${priceSizeClass} font-black text-sky-300 whitespace-nowrap`}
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

            {/* ΚΑΡΤΑ ΣΤΟΙΧΕΙΩΝ ΚΑΤΑΣΤΗΜΑΤΟΣ (Όπως στη δεξιά οθόνη) */}
            {currentConfig.showBrandCard && (
              <section className="bg-gradient-to-br from-sky-500/15 via-slate-900/85 to-blue-950/80 border border-sky-400/30 rounded-2xl p-4 xl:p-5 flex flex-col justify-between gap-3 shadow-xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="text-xs font-black uppercase tracking-widest text-sky-300">
                    HELLAS AALBORG
                  </span>
                  <span className="text-[11px] font-bold text-slate-300">
                    {STORE_INFO.badge}
                  </span>
                </div>

                <div>
                  <p className="text-lg xl:text-2xl font-black text-white uppercase tracking-tight">
                    {STORE_INFO.address}
                  </p>
                  <p className="text-base xl:text-xl font-black text-sky-300 mt-0.5">
                    📞 {STORE_INFO.phone}
                  </p>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  Frisklavet gyros pita, pita club, portioner & kombo tilbud — direkte fra
                  køkkenet.
                </p>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default function TvMenuPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#070d1a] flex items-center justify-center text-sky-400 font-black uppercase tracking-widest">
          Loading TV Board...
        </div>
      }
    >
      <TvMenuBoardContent />
    </Suspense>
  );
}
