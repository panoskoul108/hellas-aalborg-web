'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase } from '../supabase';
import { translateCategory } from '../utils/orderTranslations';

const SUPABASE_IMAGE_URL =
  'https://keolpijcsvwsrzkjqtkc.supabase.co/storage/v1/object/public/menu-images/';

type TvKey = '1' | '2' | '3';

// ============================================================================
// ΓΡΗΓΟΡΗ ΔΙΑΜΟΡΦΩΣΗ ΟΘΟΝΩΝ (ΑΛΛΑΖΕΙΣ ΕΔΩ ΣΕ 5 ΔΕΥΤΕΡΟΛΕΠΤΑ)
// ============================================================================
const TV_CONFIG: Record<
  TvKey,
  {
    tagline: string;
    categories: string[];
    showStoreCard?: boolean;
  }
> = {
  '1': {
    tagline: 'ΑΥΘΕΝΤΙΚΗ ΕΛΛΗΝΙΚΗ ΓΕΥΣΗ • PITA, CLUB & PORTIONER',
    categories: [
      'GYROS PITA',
      'PITA CLUB',
      'PORTIONER',
      'DOBBELT INDBAGT PITA',
      'DOBBELT INDBAGT PITA (SKEPASTI)',
      'HALLOUMI PITA',
      'VEGETERIAN PITA',
    ],
    showStoreCard: false,
  },
  '2': {
    tagline: 'TILBEHØR, DRIKKEVARER & KOMBO TILBUD',
    categories: ['TILBEHØR', 'DRIKKEVARER', 'KOMBO TILBUD'],
    showStoreCard: true,
  },
  '3': {
    tagline: 'KOMBO TILBUD & DIPS',
    categories: ['KOMBO TILBUD', 'DIPS', 'TILBEHØR'],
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
  const initialTv: TvKey = paramTv === '2' ? '2' : paramTv === '3' ? '3' : '1';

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
    if (nextTv === '1' || nextTv === '2' || nextTv === '3') {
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

  const activeConfig = TV_CONFIG[tvScreen];

  const categoriesWithItems = activeConfig.categories
    .map((cat) => {
      const normalized = cat.toUpperCase().trim();
      const items = menuItems.filter(
        (item) => (item.category || '').toUpperCase().trim() === normalized
      );
      return {
        key: cat,
        title: translateCategory(cat, lang),
        items,
      };
    })
    .filter((g) => g.items.length > 0);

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
      ? 'text-lg xl:text-2xl'
      : density === 'compact'
      ? 'text-sm xl:text-base'
      : 'text-base xl:text-lg';

  const itemPriceClass =
    density === 'large'
      ? 'text-lg xl:text-2xl'
      : density === 'compact'
      ? 'text-sm xl:text-base'
      : 'text-base xl:text-xl';

  const itemDescClass =
    density === 'large'
      ? 'text-xs xl:text-sm'
      : density === 'compact'
      ? 'text-[10px] xl:text-xs'
      : 'text-xs';

  const rowPadClass =
    density === 'large'
      ? 'py-3.5 px-4'
      : density === 'compact'
      ? 'py-2 px-3.5'
      : 'py-2.5 px-4';

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#e8f4fc] via-[#f4f9fd] to-[#dceef9] text-[#0c2d48] flex flex-col select-none overflow-x-hidden">
      {/* ΚΡΥΦΗ ΜΠΑΡΑ ΓΡΗΓΟΡΗΣ ΡΥΘΜΙΣΗΣ (Πλήκτρο "E" ή διπλό κλικ στα στοιχεία καταστήματος) */}
      {showQuickBar && (
        <div className="bg-[#0a2540] text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs z-50 border-b border-sky-300/20">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-sky-300 uppercase tracking-wider">Οθόνη:</span>
            {(['1', '2', '3'] as TvKey[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setTvScreen(k)}
                className={`px-3 py-1 rounded-md font-bold transition-colors ${
                  tvScreen === k
                    ? 'bg-sky-400 text-[#07192c]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                TV {k}
              </button>
            ))}

            <span className="font-bold text-sky-300 uppercase tracking-wider ml-2">
              Μέγεθος:
            </span>
            {(
              [
                { id: 'compact', label: 'Μικρό' },
                { id: 'normal', label: 'Κανονικό' },
                { id: 'large', label: 'Μεγάλο' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDensity(opt.id)}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  density === opt.id
                    ? 'bg-white text-[#0c2d48]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {opt.label}
              </button>
            ))}

            <span className="font-bold text-sky-300 uppercase tracking-wider ml-2">
              Γλώσσα:
            </span>
            {(['da', 'en', 'el'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={`px-2.5 py-1 rounded-md font-bold uppercase transition-colors ${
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
              className="px-3 py-1 rounded-md bg-white/10 hover:bg-white/20 text-sky-200 font-semibold"
            >
              Ανανέωση ({lastSync || '--:--'})
            </button>
            <button
              type="button"
              onClick={() => setShowQuickBar(false)}
              className="px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white font-bold"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* ΕΛΛΗΝΙΚΟΣ ΛΕΥΚΟΣ & ΓΑΛΑΖΙΟΣ HEADER */}
      <header className="relative bg-white/95 border-b-2 border-[#1d6fa5]/25 px-6 xl:px-10 py-4 shadow-sm">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#1565c0] via-[#42a5f5] to-[#1565c0] absolute top-0 left-0" />

        <div className="max-w-[1820px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
          <div>
            <div className="flex items-center gap-3">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#1976d2]" />
              <h1 className="text-2xl xl:text-4xl font-black tracking-wide uppercase text-[#0d3b66] leading-none">
                {STORE_CONTACT.name}
              </h1>
            </div>
            <p className="text-xs xl:text-sm font-semibold tracking-wider uppercase text-[#1e6091] mt-1 pl-5">
              {activeConfig.tagline}
            </p>
          </div>

          <div
            onDoubleClick={() => setShowQuickBar((prev) => !prev)}
            className="sm:text-right cursor-pointer pl-5 sm:pl-0"
          >
            <p className="text-sm xl:text-base font-extrabold text-[#0d3b66]">
              {STORE_CONTACT.address}
            </p>
            <p className="text-xs xl:text-sm font-bold text-[#1976d2]">
              Τηλ. {STORE_CONTACT.phone}
            </p>
          </div>
        </div>
      </header>

      {/* ΚΥΡΙΩΣ ΠΙΝΑΚΑΣ ΜΕΝΟΥ */}
      <main className="flex-1 max-w-[1820px] w-full mx-auto px-5 xl:px-9 py-5 xl:py-6">
        {isLoading ? (
          <div className="h-[65vh] flex items-center justify-center text-[#1565c0] font-bold text-lg tracking-wide">
            Φόρτωση μενού...
          </div>
        ) : categoriesWithItems.length === 0 ? (
          <div className="h-[65vh] flex flex-col items-center justify-center text-[#355c7d] gap-1.5">
            <p className="text-lg font-bold">Δεν υπάρχουν διαθέσιμα είδη για αυτή την οθόνη.</p>
            <p className="text-sm text-[#5c7d99]">
              Ελέγξτε τις κατηγορίες στο TV_CONFIG ή πατήστε E για γρήγορες ρυθμίσεις.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 xl:gap-6 items-start">
            {categoriesWithItems.map((group) => (
              <section
                key={group.key}
                className="bg-white rounded-2xl border border-[#90caf9]/60 shadow-[0_8px_24px_rgba(13,59,102,0.07)] overflow-hidden"
              >
                {/* ΓΑΛΑΖΙΑ ΚΕΦΑΛΙΔΑ ΚΑΤΗΓΟΡΙΑΣ */}
                <div className="bg-gradient-to-r from-[#1565c0] to-[#1e88e5] px-4 py-2.5 border-b border-[#0d47a1]/20">
                  <h2 className="text-sm xl:text-base font-extrabold uppercase tracking-wider text-white">
                    {group.title}
                  </h2>
                </div>

                {/* ΛΙΣΤΑ ΕΙΔΩΝ */}
                <div className="divide-y divide-[#e3f2fd]">
                  {group.items.map((item) => {
                    const available = item.is_available !== false;
                    const price = getItemPrice(item);
                    const desc = getItemDesc(item);

                    return (
                      <div
                        key={item.id}
                        className={`${rowPadClass} flex items-center justify-between gap-4 transition-colors ${
                          !available ? 'opacity-45 bg-slate-50' : 'hover:bg-[#f0f8ff]'
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          {item.image_path && (
                            <img
                              src={`${SUPABASE_IMAGE_URL}${item.image_path}`}
                              alt={getItemTitle(item)}
                              className="w-14 h-14 xl:w-16 xl:h-16 rounded-xl object-cover shrink-0 border border-[#bbdefb] bg-[#e3f2fd]"
                            />
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3
                                className={`${itemTitleClass} font-extrabold text-[#0c2d48] leading-snug`}
                              >
                                {getItemTitle(item)}
                              </h3>
                              {!available && (
                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-200 text-slate-600">
                                  Εξαντλήθηκε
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

            {/* ΚΑΡΤΑ ΚΑΤΑΣΤΗΜΑΤΟΣ ΣΤΗ ΔΕΥΤΕΡΗ / ΤΡΙΤΗ ΟΘΟΝΗ */}
            {activeConfig.showStoreCard && (
              <section className="bg-gradient-to-br from-[#0f4c81] via-[#1565c0] to-[#1e88e5] text-white rounded-2xl p-5 xl:p-6 shadow-[0_10px_28px_rgba(21,101,192,0.22)] border border-white/40 flex flex-col justify-between gap-3">
                <div className="border-b border-white/20 pb-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-sky-100">
                    Καλώς ήρθατε
                  </p>
                  <h2 className="text-xl xl:text-2xl font-black uppercase tracking-wide mt-0.5">
                    {STORE_CONTACT.name}
                  </h2>
                </div>

                <div className="space-y-1">
                  <p className="text-base xl:text-lg font-extrabold text-white">
                    {STORE_CONTACT.address}
                  </p>
                  <p className="text-sm xl:text-base font-semibold text-sky-100">
                    Τηλέφωνο: {STORE_CONTACT.phone}
                  </p>
                </div>

                <p className="text-xs xl:text-sm text-sky-50/95 leading-relaxed">
                  Φρέσκος γύρος, πίτες, μερίδες και προσφορές με μεράκι κάθε μέρα.
                </p>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default function TvPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#e8f4fc] flex items-center justify-center text-[#1565c0] font-bold text-lg">
          Φόρτωση μενού...
        </div>
      }
    >
      <TvMenuBoardInner />
    </Suspense>
  );
}
