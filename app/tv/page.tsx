'use client';

import React, { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase } from '../supabase';
import {
  translateCategory,
  translateDay,
  CategoryTranslationRow,
} from '../utils/orderTranslations';

const SUPABASE_IMAGE_URL =
  'https://keolpijcsvwsrzkjqtkc.supabase.co/storage/v1/object/public/menu-images/';

const TAKEAWAY_ORDER_URL = 'https://hellasaalborg.dk/order';
const LOGO_SRC = '/logo.png';

type TvKey = '1' | '2';
type LangKey = 'da' | 'en' | 'el';
type SizeKey = 'compact' | 'normal' | 'large';

interface TvSavedLayout {
  categories: string[];
  hiddenItemIds: Array<string | number>;
  lang: LangKey;
  size: SizeKey;
  showStoreCard: boolean;
  showBottomBar?: boolean;
  showDescriptions?: boolean;
}

const DEFAULT_TV_LAYOUTS: Record<TvKey, TvSavedLayout> = {
  '1': {
    categories: [
      'GYROS PITA',
      'SPECIAL PITA',
      'PITA CLUB',
      'PORTIONER',
      'DOBBELT INDBAGT PITA',
      'VEGETERIAN PITA',
      'KOMBO TILBUD',
    ],
    hiddenItemIds: [],
    lang: 'da',
    size: 'compact',
    showStoreCard: false,
    showBottomBar: true,
    showDescriptions: true,
  },
  '2': {
    categories: ['DIPS', 'TILBEHØR', 'SODAVAND', 'ØL'],
    hiddenItemIds: [],
    lang: 'da',
    size: 'compact',
    showStoreCard: true,
    showBottomBar: true,
    showDescriptions: true,
  },
};

const STORE_CONTACT = {
  name: 'HELLAS AALBORG',
  address: 'Ved Stranden 21',
  phone: '42 17 77 54',
  orderUrl: 'hellasaalborg.dk/order',
};

const FALLBACK_DAYS = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

const COPY: Record<
  LangKey,
  {
    phonePrefix: string;
    tagline1: string;
    tagline2: string;
    soldOut: string;
    hoursCardTitle: string;
    closedLabel: string;
    qrTitle: string;
    qrSubtitle: string;
    loading: string;
    empty: string;
    hoursLabel: string;
    closedToday: string;
    tickerMessages: string[];
  }
> = {
  da: {
    phonePrefix: 'Tlf.',
    tagline1: 'ÆGTE GRÆSK MAD • PITA, CLUB, PORTIONER & KOMBO',
    tagline2: 'DIPS, TILBEHØR & DRIKKEVARER',
    soldOut: 'Udsolgt',
    hoursCardTitle: 'Åbningstider',
    closedLabel: 'LUKKET',
    qrTitle: 'Bestil Takeaway',
    qrSubtitle: 'Scan QR-koden for nem bestilling',
    loading: 'Indlæser menu...',
    empty: 'Ingen aktive kategorier på denne skærm.',
    hoursLabel: 'I dag',
    closedToday: 'Lukket i dag',
    tickerMessages: [
      'Velkommen til Hellas Aalborg • Ægte græsk gyros i hjertet af Aalborg',
      `Bestil Takeaway nemt på ${STORE_CONTACT.orderUrl} • Ved Stranden 21 • Tlf. ${STORE_CONTACT.phone}`,
      'Friskskåret kød, hjemmelavet tzatziki & sprøde pommes frites hver dag',
    ],
  },
  en: {
    phonePrefix: 'Tel.',
    tagline1: 'AUTHENTIC GREEK FOOD • PITA, CLUB, PORTIONS & COMBO',
    tagline2: 'DIPS, SIDES & DRINKS',
    soldOut: 'Sold out',
    hoursCardTitle: 'Opening Hours',
    closedLabel: 'CLOSED',
    qrTitle: 'Order Takeaway',
    qrSubtitle: 'Point your camera at the QR code to order',
    loading: 'Loading menu...',
    empty: 'No active categories on this screen.',
    hoursLabel: 'Today',
    closedToday: 'Closed today',
    tickerMessages: [
      'Welcome to Hellas Aalborg • Authentic Greek gyros in the heart of Aalborg',
      `Order Takeaway at ${STORE_CONTACT.orderUrl} • Ved Stranden 21 • Tel. ${STORE_CONTACT.phone}`,
      'Freshly carved meat, homemade tzatziki & crispy fries every day',
    ],
  },
  el: {
    phonePrefix: 'Τηλ.',
    tagline1: 'ΑΥΘΕΝΤΙΚΗ ΕΛΛΗΝΙΚΗ ΓΕΥΣΗ • PITA, CLUB, PORTIONER & KOMBO',
    tagline2: 'ΣΑΛΤΣΕΣ, ΣΥΝΟΔΕΥΤΙΚΑ & ΑΝΑΨΥΚΤΙΚΑ',
    soldOut: 'Εξαντλήθηκε',
    hoursCardTitle: 'Ωράριο Λειτουργίας',
    closedLabel: 'ΚΛΕΙΣΤΑ',
    qrTitle: 'Παραγγελία Takeaway',
    qrSubtitle: 'Στρέψε την κάμερα στο QR για παραγγελία',
    loading: 'Φόρτωση μενού...',
    empty: 'Δεν υπάρχουν ενεργές κατηγορίες σε αυτή την οθόνη.',
    hoursLabel: 'Σήμερα',
    closedToday: 'Κλειστά σήμερα',
    tickerMessages: [
      'Καλώς ήρθατε στο Hellas Aalborg • Αυθεντικός ελληνικός γύρος στο Aalborg',
      `Παραγγελίες Takeaway: ${STORE_CONTACT.orderUrl} • Ved Stranden 21 • Τηλ. ${STORE_CONTACT.phone}`,
      'Φρέσκος γύρος, χειροποίητο τζατζίκι & τραγανές πατάτες κάθε μέρα',
    ],
  },
};

function getStorageKey(tv: TvKey) {
  return `hellas_tv_live_layout_v4_${tv}`;
}

function TvMenuBoardInner() {
  const searchParams = useSearchParams();

  const paramTv = searchParams.get('tv');
  const initialTv: TvKey = paramTv === '2' ? '2' : '1';

  const paramLang = searchParams.get('lang');
  const initialLang: LangKey =
    paramLang === 'en' || paramLang === 'el' ? paramLang : DEFAULT_TV_LAYOUTS[initialTv].lang;

  const [tvScreen, setTvScreen] = useState<TvKey>(initialTv);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, CategoryTranslationRow>>({});
  const [storeHours, setStoreHours] = useState<any[]>([]);
  const [todayHoursText, setTodayHoursText] = useState<string>('');
  const [tickerIndex, setTickerIndex] = useState<number>(0);
  const [logoError, setLogoError] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSync, setLastSync] = useState('');

  const [editorOpen, setEditorOpen] = useState<boolean>(searchParams.get('edit') === '1');
  const [editorTab, setEditorTab] = useState<'categories' | 'items' | 'display'>('categories');
  const [selectedCategoryForItems, setSelectedCategoryForItems] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');

  const [activeCategories, setActiveCategories] = useState<string[]>(
    DEFAULT_TV_LAYOUTS[initialTv].categories
  );
  const [hiddenItemIds, setHiddenItemIds] = useState<Array<string | number>>(
    DEFAULT_TV_LAYOUTS[initialTv].hiddenItemIds
  );
  const [lang, setLang] = useState<LangKey>(initialLang);
  const [size, setSize] = useState<SizeKey>(DEFAULT_TV_LAYOUTS[initialTv].size);
  const [showStoreCard, setShowStoreCard] = useState<boolean>(
    DEFAULT_TV_LAYOUTS[initialTv].showStoreCard
  );
  const [showBottomBar, setShowBottomBar] = useState<boolean>(
    DEFAULT_TV_LAYOUTS[initialTv].showBottomBar !== false
  );
  const [showDescriptions, setShowDescriptions] = useState<boolean>(
    DEFAULT_TV_LAYOUTS[initialTv].showDescriptions !== false
  );

  const applyLayoutObject = useCallback(
    (tv: TvKey, parsed?: Partial<TvSavedLayout> | null, overrideLang?: LangKey) => {
      const fallback = DEFAULT_TV_LAYOUTS[tv];
      setActiveCategories(
        Array.isArray(parsed?.categories) && parsed!.categories!.length > 0
          ? parsed!.categories!
          : fallback.categories
      );
      setHiddenItemIds(
        Array.isArray(parsed?.hiddenItemIds) ? parsed!.hiddenItemIds! : fallback.hiddenItemIds
      );
      setLang(overrideLang || parsed?.lang || fallback.lang);
      setSize(parsed?.size || fallback.size);
      setShowStoreCard(
        typeof parsed?.showStoreCard === 'boolean'
          ? parsed!.showStoreCard!
          : fallback.showStoreCard
      );
      setShowBottomBar(
        typeof parsed?.showBottomBar === 'boolean'
          ? parsed!.showBottomBar!
          : fallback.showBottomBar !== false
      );
      setShowDescriptions(
        typeof parsed?.showDescriptions === 'boolean'
          ? parsed!.showDescriptions!
          : fallback.showDescriptions !== false
      );
    },
    []
  );

  const loadLayoutForTv = useCallback(
    async (tv: TvKey, overrideLang?: LangKey) => {
      try {
        const { data, error } = await supabase
          .from('store_settings')
          .select('tv_layouts')
          .eq('id', 1)
          .single();

        if (!error && data?.tv_layouts && data.tv_layouts[tv]) {
          const cloudLayout = data.tv_layouts[tv] as Partial<TvSavedLayout>;
          applyLayoutObject(tv, cloudLayout, overrideLang);
          localStorage.setItem(getStorageKey(tv), JSON.stringify(cloudLayout));
          setHasUnsavedChanges(false);
          return;
        }
      } catch {
        // Fallback
      }

      try {
        const raw = localStorage.getItem(getStorageKey(tv));
        if (raw) {
          applyLayoutObject(tv, JSON.parse(raw), overrideLang);
          setHasUnsavedChanges(false);
          return;
        }
      } catch {
        // αγνόηση
      }

      applyLayoutObject(tv, null, overrideLang);
      setHasUnsavedChanges(false);
    },
    [applyLayoutObject]
  );

  const saveLayoutToSupabase = async () => {
    setIsSavingCloud(true);
    try {
      const currentPayload: TvSavedLayout = {
        categories: activeCategories,
        hiddenItemIds,
        lang,
        size,
        showStoreCard,
        showBottomBar,
        showDescriptions,
      };

      const { data: existingRow } = await supabase
        .from('store_settings')
        .select('tv_layouts')
        .eq('id', 1)
        .single();

      const mergedLayouts = {
        ...(existingRow?.tv_layouts || {}),
        [tvScreen]: currentPayload,
      };

      const { error } = await supabase
        .from('store_settings')
        .update({ tv_layouts: mergedLayouts })
        .eq('id', 1);

      if (error) throw error;

      localStorage.setItem(getStorageKey(tvScreen), JSON.stringify(currentPayload));
      setHasUnsavedChanges(false);
      notify(`Αποθηκεύτηκε μόνιμα για TV ${tvScreen}!`);
    } catch (err: any) {
      alert('⚠️ Δεν αποθηκεύτηκε στη Supabase: ' + (err?.message || ''));
    } finally {
      setIsSavingCloud(false);
    }
  };

  useEffect(() => {
    const nextTv: TvKey = searchParams.get('tv') === '2' ? '2' : '1';
    const nextLangParam = searchParams.get('lang');
    const nextLang: LangKey | undefined =
      nextLangParam === 'da' || nextLangParam === 'en' || nextLangParam === 'el'
        ? nextLangParam
        : undefined;

    setTvScreen(nextTv);
    loadLayoutForTv(nextTv, nextLang);

    if (searchParams.get('edit') === '1') {
      setEditorOpen(true);
    }
  }, [searchParams, loadLayoutForTv]);

  const fetchMenu = useCallback(async () => {
    try {
      const [{ data }, { data: catTransData }, { data: hoursData }] = await Promise.all([
        supabase.from('menu_items').select('*').order('sort_order', { ascending: true }),
        supabase.from('category_translations').select('*').order('sort_order', { ascending: true }),
        supabase.from('store_hours').select('*').order('day_of_week', { ascending: true }),
      ]);

      if (catTransData) {
        const map: Record<string, CategoryTranslationRow> = {};
        catTransData.forEach((row: CategoryTranslationRow) => {
          map[(row.category_key || '').toUpperCase().trim()] = row;
        });
        setCategoryMap(map);
      }

      if (hoursData && hoursData.length > 0) {
        setStoreHours(hoursData);
        const jsDay = new Date().getDay();
        const dbDay = jsDay === 0 ? 7 : jsDay;
        const todayRow = hoursData.find((h: any) => h.day_of_week === dbDay);
        if (todayRow) {
          if (todayRow.is_closed) {
            setTodayHoursText('CLOSED');
          } else if (todayRow.open_time && todayRow.close_time) {
            setTodayHoursText(
              `${todayRow.open_time.slice(0, 5)} - ${todayRow.close_time.slice(0, 5)}`
            );
          }
        }
      }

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
    const interval = setInterval(() => {
      fetchMenu();
      if (!editorOpen && !hasUnsavedChanges) {
        loadLayoutForTv(tvScreen);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchMenu, editorOpen, hasUnsavedChanges, loadLayoutForTv, tvScreen]);

  useEffect(() => {
    const tickerInterval = setInterval(() => {
      setTickerIndex((prev) => prev + 1);
    }, 8000);
    return () => clearInterval(tickerInterval);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.key === 'e' || e.key === 'E') {
        setEditorOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const allDbCategories = useMemo(() => {
    const set = new Set<string>();
    Object.keys(categoryMap).forEach((k) => set.add(k));
    menuItems.forEach((item) => {
      const cat = (item.category || '').trim();
      if (cat) set.add(cat.toUpperCase());
    });
    return Array.from(set);
  }, [menuItems, categoryMap]);

  useEffect(() => {
    if (!selectedCategoryForItems && activeCategories.length > 0) {
      setSelectedCategoryForItems(activeCategories[0]);
    }
  }, [activeCategories, selectedCategoryForItems]);

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? '' : curr));
    }, 3000);
  };

  const moveCategory = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= activeCategories.length) return;
    setActiveCategories((prev) => {
      const copyArr = [...prev];
      const [moved] = copyArr.splice(index, 1);
      copyArr.splice(targetIndex, 0, moved);
      return copyArr;
    });
    setHasUnsavedChanges(true);
  };

  const addCategoryToScreen = (catUpper: string) => {
    if (!catUpper) return;
    const normalized = catUpper.toUpperCase().trim();
    if (activeCategories.some((c) => c.toUpperCase().trim() === normalized)) {
      notify('Η κατηγορία υπάρχει ήδη σε αυτή την οθόνη');
      return;
    }
    setActiveCategories((prev) => [...prev, normalized]);
    setSelectedCategoryForItems(normalized);
    setHasUnsavedChanges(true);
  };

  const removeCategoryFromScreen = (catUpper: string) => {
    const normalized = catUpper.toUpperCase().trim();
    setActiveCategories((prev) =>
      prev.filter((c) => c.toUpperCase().trim() !== normalized)
    );
    setHasUnsavedChanges(true);
  };

  const toggleHideItem = (itemId: string | number) => {
    setHiddenItemIds((prev) => {
      const exists = prev.includes(itemId);
      return exists ? prev.filter((id) => id !== itemId) : [...prev, itemId];
    });
    setHasUnsavedChanges(true);
  };

  const resetCurrentScreen = () => {
    const fallback = DEFAULT_TV_LAYOUTS[tvScreen];
    localStorage.removeItem(getStorageKey(tvScreen));
    setActiveCategories(fallback.categories);
    setHiddenItemIds(fallback.hiddenItemIds);
    setLang(fallback.lang);
    setSize(fallback.size);
    setShowStoreCard(fallback.showStoreCard);
    setShowBottomBar(fallback.showBottomBar !== false);
    setShowDescriptions(fallback.showDescriptions !== false);
    setHasUnsavedChanges(true);
    notify(`Επαναφορά προεπιλογών (πάτα Αποθήκευση για μόνιμα)`);
  };

  const copy = COPY[lang];
  const currentTickerMessage =
    copy.tickerMessages[tickerIndex % copy.tickerMessages.length] || copy.tickerMessages[0];

  const displayTodayHours =
    todayHoursText === 'CLOSED'
      ? copy.closedToday
      : todayHoursText || '16:00 - 22:00';

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=14&ecc=M&data=${encodeURIComponent(
    TAKEAWAY_ORDER_URL
  )}`;

  const visibleSections = useMemo(() => {
    return activeCategories
      .map((cat) => {
        const normalized = cat.toUpperCase().trim();
        const items = menuItems.filter(
          (item) =>
            (item.category || '').toUpperCase().trim() === normalized &&
            !hiddenItemIds.includes(item.id)
        );
        return {
          key: normalized,
          title: translateCategory(normalized, lang, categoryMap),
          items,
        };
      })
      .filter((sec) => sec.items.length > 0);
  }, [activeCategories, menuItems, hiddenItemIds, lang, categoryMap]);

  const formattedHoursRows = useMemo(() => {
    if (storeHours && storeHours.length > 0) {
      return storeHours.map((row: any, idx: number) => {
        const dayKey = FALLBACK_DAYS[(row.day_of_week - 1 + 7) % 7] || FALLBACK_DAYS[idx % 7];
        const dayLabel = translateDay(dayKey, lang);
        const timeLabel = row.is_closed
          ? copy.closedLabel
          : `${(row.open_time || '').slice(0, 5)} - ${(row.close_time || '').slice(0, 5)}`;
        return {
          id: row.id || row.day_of_week || idx,
          dayLabel,
          timeLabel,
          isClosed: Boolean(row.is_closed),
        };
      });
    }

    return FALLBACK_DAYS.map((dayKey, idx) => ({
      id: idx,
      dayLabel: translateDay(dayKey, lang),
      timeLabel:
        idx === 4 || idx === 5 ? '17:00 - 05:00' : idx === 6 ? '17:00 - 22:00' : '16:00 - 22:00',
      isClosed: false,
    }));
  }, [storeHours, lang, copy.closedLabel]);

  const itemsInSelectedCategory = useMemo(() => {
    if (!selectedCategoryForItems) return [];
    const normalized = selectedCategoryForItems.toUpperCase().trim();
    return menuItems.filter(
      (item) => (item.category || '').toUpperCase().trim() === normalized
    );
  }, [menuItems, selectedCategoryForItems]);

  const getTitle = (item: any) =>
    item[`title_${lang}`] || item.title_da || item.title_en || item.title_el || item.name || '';

  const getDesc = (item: any) =>
    item[`desc_${lang}`] || item.desc_da || item.desc_en || item.desc_el || '';

  const getPrice = (item: any) => {
    const p = item.price_takeaway ?? item.price ?? item.final_price ?? item.price_dkk ?? 0;
    return Number(p) || 0;
  };

  // Ισορροπημένα μεγέθη ώστε να χωράνε όλα τα προϊόντα σε TV 1 & TV 2 χωρίς να κόβονται
  const titleClass =
    size === 'large'
      ? 'text-lg lg:text-xl'
      : size === 'compact'
      ? 'text-sm lg:text-[15px]'
      : 'text-[15px] lg:text-base';

  const priceClass =
    size === 'large'
      ? 'text-lg lg:text-xl'
      : size === 'compact'
      ? 'text-sm lg:text-[15px]'
      : 'text-[15px] lg:text-base';

  const descClass =
    size === 'large'
      ? 'text-xs font-bold text-[#133b5c]'
      : size === 'compact'
      ? 'text-[10px] lg:text-[11px] font-bold text-[#133b5c]'
      : 'text-[11px] font-bold text-[#133b5c]';

  const imgClass =
    size === 'large'
      ? 'w-12 h-12 lg:w-14 lg:h-14'
      : size === 'compact'
      ? 'w-9 h-9 lg:w-10 lg:h-10'
      : 'w-10 h-10 lg:w-12 lg:h-12';

  const rowPadClass = size === 'compact' ? 'py-1 px-2.5' : 'py-1.5 px-3';
  const sectionGapClass = size === 'compact' ? 'space-y-1.5' : 'space-y-2';

  const availableToAdd = allDbCategories.filter(
    (c) => !activeCategories.some((ac) => ac.toUpperCase().trim() === c.toUpperCase().trim())
  );

  return (
    <div className="min-h-screen w-full relative bg-gradient-to-b from-[#e4f2fc] via-[#f4faff] to-[#d9eefb] text-[#0c2d48] flex flex-col select-none overflow-x-hidden">
      <style jsx global>{`
        button[aria-label*="cookie" i],
        button[aria-label*="Cookie" i],
        div[class*="cookie" i],
        aside[class*="cookie" i],
        .fixed.bottom-4.left-4 {
          display: none !important;
        }
      `}</style>

      {/* ΔΙΑΚΡΙΤΙΚΟ ΕΛΛΗΝΙΚΟ BACKGROUND */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-32 -left-32 w-[480px] h-[480px] rounded-full bg-sky-300/25 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-[420px] h-[420px] rounded-full bg-blue-400/15 blur-3xl" />
        <div className="absolute bottom-12 left-1/4 w-[520px] h-[260px] rounded-full bg-cyan-200/30 blur-3xl" />

        <svg
          className="w-full h-full opacity-[0.045] text-[#0f4c81]"
          xmlns="http://www.w3.org/2000/svg"
          width="100%"
          height="100%"
        >
          <defs>
            <pattern
              id="greekMeanderTvBg"
              width="96"
              height="96"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M12 12 H84 V84 H36 V36 H60 V60 H48"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M0 48 H24 M72 48 H96 M48 0 V24 M48 72 V96"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#greekMeanderTvBg)" />
        </svg>
      </div>

      {/* ΚΡΥΦΟ LIVE EDITOR PANEL */}
      {editorOpen && (
        <div className="relative bg-[#081d33] text-white border-b-2 border-sky-400 px-4 py-3 z-50 shadow-2xl">
          <div className="max-w-[1880px] mx-auto flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-widest text-sky-300 bg-sky-500/15 border border-sky-400/30 px-2.5 py-1 rounded">
                  LIVE TV EDITOR
                </span>

                <div className="flex items-center gap-1 bg-white/10 p-0.5 rounded-lg">
                  {(['1', '2'] as TvKey[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setTvScreen(k);
                        loadLayoutForTv(k);
                      }}
                      className={`px-3 py-1 rounded-md text-xs font-extrabold transition-colors ${
                        tvScreen === k
                          ? 'bg-sky-400 text-[#07192c]'
                          : 'text-white hover:bg-white/10'
                      }`}
                    >
                      TV {k}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 ml-1">
                  <button
                    type="button"
                    onClick={() => setEditorTab('categories')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      editorTab === 'categories'
                        ? 'bg-white text-[#081d33] border-white'
                        : 'bg-white/5 text-sky-100 border-white/15 hover:bg-white/10'
                    }`}
                  >
                    Κατηγορίες & Θέσεις
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab('items')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      editorTab === 'items'
                        ? 'bg-white text-[#081d33] border-white'
                        : 'bg-white/5 text-sky-100 border-white/15 hover:bg-white/10'
                    }`}
                  >
                    Προϊόντα ({hiddenItemIds.length} κρυφά)
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab('display')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      editorTab === 'display'
                        ? 'bg-white text-[#081d33] border-white'
                        : 'bg-white/5 text-sky-100 border-white/15 hover:bg-white/10'
                    }`}
                  >
                    Μέγεθος & Γλώσσα
                  </button>
                </div>

                {statusMessage && (
                  <span className="text-xs font-semibold text-emerald-300 ml-2">
                    ✓ {statusMessage}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={saveLayoutToSupabase}
                  disabled={isSavingCloud}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-colors shadow-md ${
                    hasUnsavedChanges
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-[#07192c] animate-pulse'
                      : 'bg-emerald-600/80 hover:bg-emerald-500 text-white'
                  }`}
                >
                  {isSavingCloud
                    ? 'Αποθήκευση...'
                    : hasUnsavedChanges
                    ? '💾 Αποθήκευση Μόνιμα*'
                    : '💾 Αποθηκευμένο'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    fetchMenu();
                    loadLayoutForTv(tvScreen);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-sky-200"
                >
                  ↻ Sync ({lastSync || '--:--'})
                </button>

                <button
                  type="button"
                  onClick={resetCurrentScreen}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-xs font-bold text-amber-200 border border-amber-400/30"
                >
                  Επαναφορά
                </button>

                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold text-white"
                >
                  ✕ (E)
                </button>
              </div>
            </div>

            {editorTab === 'categories' && (
              <div className="flex flex-col gap-2.5 bg-white/5 rounded-xl p-3 border border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-sky-200">
                    Ενεργές κατηγορίες στην TV {tvScreen} (χρησιμοποίησε ▲ ▼ για αλλαγή θέσης):
                  </span>

                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        addCategoryToScreen(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="bg-[#0d2b4a] text-white border border-sky-400/40 rounded-lg px-2.5 py-1 text-xs font-semibold outline-none"
                  >
                    <option value="">+ Προσθήκη κατηγορίας...</option>
                    {availableToAdd.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap gap-2">
                  {activeCategories.map((cat, idx) => (
                    <div
                      key={cat}
                      className="flex items-center gap-1.5 bg-[#0e2d4d] border border-sky-300/30 rounded-lg px-2.5 py-1 text-xs"
                    >
                      <span className="font-bold text-white">{cat}</span>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveCategory(idx, -1)}
                        className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 text-sky-200 font-bold"
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        disabled={idx === activeCategories.length - 1}
                        onClick={() => moveCategory(idx, 1)}
                        className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 text-sky-200 font-bold"
                      >
                        ▼
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCategoryFromScreen(cat)}
                        className="px-1.5 py-0.5 rounded bg-red-500/20 hover:bg-red-500/40 text-red-200 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {editorTab === 'items' && (
              <div className="flex flex-col gap-2.5 bg-white/5 rounded-xl p-3 border border-white/10">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="text-xs font-bold text-sky-200">Κατηγορία:</label>
                  <select
                    value={selectedCategoryForItems}
                    onChange={(e) => setSelectedCategoryForItems(e.target.value)}
                    className="bg-[#0d2b4a] text-white border border-sky-400/40 rounded-lg px-2.5 py-1 text-xs font-semibold outline-none"
                  >
                    {allDbCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
                  {itemsInSelectedCategory.map((item) => {
                    const isHidden = hiddenItemIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleHideItem(item.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                          isHidden
                            ? 'bg-slate-800 text-slate-400 border-slate-600 line-through'
                            : 'bg-sky-500/15 text-white border-sky-400/35 hover:bg-sky-500/25'
                        }`}
                      >
                        {isHidden ? '+ Εμφάνιση: ' : '− Απόκρυψη: '}
                        {getTitle(item)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {editorTab === 'display' && (
              <div className="flex flex-wrap items-center gap-4 bg-white/5 rounded-xl p-3 border border-white/10 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sky-200">Μέγεθος:</span>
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
                      onClick={() => {
                        setSize(opt.id);
                        setHasUnsavedChanges(true);
                      }}
                      className={`px-2.5 py-1 rounded font-bold ${
                        size === opt.id
                          ? 'bg-sky-400 text-[#07192c]'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sky-200">Γλώσσα:</span>
                  {(['da', 'en', 'el'] as LangKey[]).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => {
                        setLang(l);
                        setHasUnsavedChanges(true);
                      }}
                      className={`px-2.5 py-1 rounded font-bold uppercase ${
                        lang === l
                          ? 'bg-sky-400 text-[#07192c]'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowDescriptions((prev) => !prev);
                    setHasUnsavedChanges(true);
                  }}
                  className={`px-3 py-1 rounded font-bold border ${
                    showDescriptions
                      ? 'bg-sky-400 text-[#07192c] border-sky-300'
                      : 'bg-white/10 text-sky-100 border-white/20'
                  }`}
                >
                  Περιγραφές: {showDescriptions ? 'ΝΑΙ' : 'ΟΧΙ'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowStoreCard((prev) => !prev);
                    setHasUnsavedChanges(true);
                  }}
                  className={`px-3 py-1 rounded font-bold border ${
                    showStoreCard
                      ? 'bg-sky-400 text-[#07192c] border-sky-300'
                      : 'bg-white/10 text-sky-100 border-white/20'
                  }`}
                >
                  Ωράριο & QR: {showStoreCard ? 'ΝΑΙ' : 'ΟΧΙ'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowBottomBar((prev) => !prev);
                    setHasUnsavedChanges(true);
                  }}
                  className={`px-3 py-1 rounded font-bold border ${
                    showBottomBar
                      ? 'bg-sky-400 text-[#07192c] border-sky-300'
                      : 'bg-white/10 text-sky-100 border-white/20'
                  }`}
                >
                  Κάτω Μπάρα: {showBottomBar ? 'ΝΑΙ' : 'ΟΧΙ'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ΛΕΥΚΟΣ & ΓΑΛΑΖΙΟΣ HEADER */}
      <header className="relative z-10 bg-white/95 backdrop-blur-md border-b border-[#1d6fa5]/20 px-4 xl:px-7 py-1 shadow-xs">
        <div className="h-0.5 w-full bg-gradient-to-r from-[#1565c0] via-[#42a5f5] to-[#1565c0] absolute top-0 left-0" />

        <div className="max-w-[1880px] mx-auto flex flex-row items-center justify-between gap-3">
          <div
            onClick={(e) => {
              if (e.detail === 3) setEditorOpen((prev) => !prev);
            }}
            className="flex items-center gap-3.5 cursor-default min-w-0"
          >
            {!logoError ? (
              <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-full overflow-hidden shrink-0 border-2 border-[#90caf9] bg-white shadow-xs">
                <img
                  src={LOGO_SRC}
                  alt={STORE_CONTACT.name}
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-cover scale-125"
                />
              </div>
            ) : (
              <span className="inline-block w-3 h-3 rounded-full bg-[#1976d2] shrink-0" />
            )}

            <div className="min-w-0">
              <h1 className="text-xl lg:text-2xl font-black tracking-wide uppercase text-[#0d3b66] leading-none">
                {STORE_CONTACT.name}
              </h1>
              <p className="text-[10px] lg:text-[11px] font-bold tracking-wider uppercase text-[#1e6091] mt-1">
                {tvScreen === '2' ? copy.tagline2 : copy.tagline1}
              </p>
            </div>
          </div>

          <div
            onClick={(e) => {
              if (e.detail === 3) setEditorOpen((prev) => !prev);
            }}
            className="text-right cursor-default shrink-0"
          >
            <p className="text-xs lg:text-sm font-extrabold text-[#0d3b66] leading-tight">
              {STORE_CONTACT.address}
            </p>
            <p className="text-[11px] lg:text-xs font-bold text-[#1976d2] leading-tight">
              {copy.phonePrefix} {STORE_CONTACT.phone}
            </p>
          </div>
        </div>
      </header>

      {/* ΚΥΡΙΩΣ ΠΙΝΑΚΑΣ ΜΕΝΟΥ */}
      <main className="relative z-10 flex-1 max-w-[1880px] w-full mx-auto px-3 xl:px-5 pt-1.5 pb-10">
        {isLoading ? (
          <div className="h-[65vh] flex items-center justify-center text-[#1565c0] font-bold text-base">
            {copy.loading}
          </div>
        ) : visibleSections.length === 0 && !showStoreCard ? (
          <div className="h-[65vh] flex flex-col items-center justify-center text-[#355c7d] gap-1">
            <p className="text-base font-bold">{copy.empty}</p>
            <p className="text-xs text-[#5c7d99]">
              Πάτησε <strong>E</strong> για να ανοίξεις το κρυφό panel και να προσθέσεις κατηγορίες.
            </p>
          </div>
        ) : showStoreCard ? (
          /* ΔΙΑΤΑΞΗ TV 2: ΠΑΝΤΑ 9 ΣΤΗΛΕΣ ΑΡΙΣΤΕΡΑ (2 ΣΤΗΛΕΣ ΚΑΤΗΓΟΡΙΩΝ) + 3 ΣΤΗΛΕΣ ΔΕΞΙΑ (ΩΡΑΡΙΟ & QR) */
          <div className="grid grid-cols-12 gap-3 xl:gap-4 items-start">
            <div className={`col-span-9 columns-2 gap-3 xl:gap-4 ${sectionGapClass}`}>
              {visibleSections.map((group) => (
                <section
                  key={group.key}
                  className="break-inside-avoid bg-white/95 backdrop-blur-xs rounded-xl border border-[#90caf9]/70 shadow-[0_6px_18px_rgba(13,59,102,0.07)] overflow-hidden"
                >
                  <div className="bg-[#f0f8ff] border-b-2 border-[#1e88e5] px-3 py-1 flex items-center justify-between">
                    <h2 className="text-xs font-black uppercase tracking-wider text-[#0f4c81]">
                      {group.title}
                    </h2>
                  </div>

                  <div className="divide-y divide-[#eaf4fc]">
                    {group.items.map((item) => {
                      const available = item.is_available !== false;
                      const price = getPrice(item);
                      const desc = getDesc(item);

                      return (
                        <div
                          key={item.id}
                          className={`${rowPadClass} flex items-center justify-between gap-2.5 transition-colors ${
                            !available ? 'opacity-45 bg-slate-50' : 'hover:bg-[#f4faff]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            {item.image_path && (
                              <img
                                src={`${SUPABASE_IMAGE_URL}${item.image_path}`}
                                alt={getTitle(item)}
                                className={`${imgClass} rounded-lg object-cover shrink-0 border border-[#bbdefb] bg-[#e3f2fd]`}
                              />
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h3
                                  className={`${titleClass} font-black text-[#0c2d48] leading-tight`}
                                >
                                  {getTitle(item)}
                                </h3>
                                {!available && (
                                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                                    {copy.soldOut}
                                  </span>
                                )}
                              </div>

                              {showDescriptions && desc && (
                                <p className={`${descClass} leading-tight mt-0.5 line-clamp-2`}>
                                  {desc}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <span
                              className={`${priceClass} font-black text-[#1565c0] whitespace-nowrap`}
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

            <aside className="col-span-3 bg-gradient-to-br from-[#0f4c81] via-[#1565c0] to-[#1e88e5] text-white rounded-xl p-3.5 shadow-[0_8px_22px_rgba(21,101,192,0.2)] border border-white/40 flex flex-col gap-3">
              <div>
                <div className="border-b border-white/25 pb-1 mb-1.5">
                  <h2 className="text-xs lg:text-sm font-black uppercase tracking-wider text-white">
                    {copy.hoursCardTitle}
                  </h2>
                </div>

                <ul className="space-y-0.5 text-xs lg:text-sm">
                  {formattedHoursRows.map((row) => (
                    <li
                      key={row.id}
                      className="flex items-center justify-between gap-2 border-b border-white/10 last:border-b-0 py-0.5"
                    >
                      <span className="font-semibold text-sky-100">{row.dayLabel}</span>
                      <span
                        className={`font-extrabold whitespace-nowrap ${
                          row.isClosed ? 'text-amber-200' : 'text-white'
                        }`}
                      >
                        {row.timeLabel}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-white text-[#0c2d48] rounded-xl p-2.5 flex flex-col items-center justify-center text-center shadow-md">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#1565c0] mb-1">
                  {copy.qrTitle}
                </span>

                <div className="bg-white p-1 rounded-lg border border-[#bbdefb]">
                  <img
                    src={qrImageUrl}
                    alt={copy.qrTitle}
                    className="w-28 h-28 lg:w-32 lg:h-32 object-contain"
                  />
                </div>

                <p className="text-[11px] font-bold text-[#0c2d48] mt-1.5 leading-tight">
                  {copy.qrSubtitle}
                </p>
                <span className="text-[10px] font-semibold text-[#4a6b88] mt-0.5">
                  {STORE_CONTACT.orderUrl}
                </span>
              </div>
            </aside>
          </div>
        ) : (
          /* ΔΙΑΤΑΞΗ TV 1: ΠΑΝΤΑ 3 ΣΤΗΛΕΣ ΣΕ ΟΡΙΖΟΝΤΙΑ ΟΘΟΝΗ */
          <div className={`columns-2 md:columns-3 gap-3 xl:gap-4 ${sectionGapClass}`}>
            {visibleSections.map((group) => (
              <section
                key={group.key}
                className="break-inside-avoid bg-white/95 backdrop-blur-xs rounded-xl border border-[#90caf9]/70 shadow-[0_6px_18px_rgba(13,59,102,0.07)] overflow-hidden"
              >
                <div className="bg-[#f0f8ff] border-b-2 border-[#1e88e5] px-3 py-1 flex items-center justify-between">
                  <h2 className="text-xs font-black uppercase tracking-wider text-[#0f4c81]">
                    {group.title}
                  </h2>
                </div>

                <div className="divide-y divide-[#eaf4fc]">
                  {group.items.map((item) => {
                    const available = item.is_available !== false;
                    const price = getPrice(item);
                    const desc = getDesc(item);

                    return (
                      <div
                        key={item.id}
                        className={`${rowPadClass} flex items-center justify-between gap-2.5 transition-colors ${
                          !available ? 'opacity-45 bg-slate-50' : 'hover:bg-[#f4faff]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {item.image_path && (
                            <img
                              src={`${SUPABASE_IMAGE_URL}${item.image_path}`}
                              alt={getTitle(item)}
                              className={`${imgClass} rounded-lg object-cover shrink-0 border border-[#bbdefb] bg-[#e3f2fd]`}
                            />
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3
                                className={`${titleClass} font-black text-[#0c2d48] leading-tight`}
                              >
                                {getTitle(item)}
                              </h3>
                              {!available && (
                                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                                  {copy.soldOut}
                                </span>
                              )}
                            </div>

                            {showDescriptions && desc && (
                              <p className={`${descClass} leading-tight mt-0.5 line-clamp-2`}>
                                {desc}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <span
                            className={`${priceClass} font-black text-[#1565c0] whitespace-nowrap`}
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
      </main>

      {/* ΚΟΜΨΗ ΓΑΛΑΖΙΑ ΚΑΤΩ ΜΠΑΡΑ (INFO / TICKER STRIP) */}
      {showBottomBar && (
        <footer className="relative z-10 bg-gradient-to-r from-[#0d3b66] via-[#1565c0] to-[#1976d2] text-white border-t border-sky-200/30 px-4 xl:px-8 py-2 shadow-[0_-4px_16px_rgba(13,59,102,0.14)]">
          <div className="max-w-[1880px] mx-auto flex flex-row items-center justify-between gap-2 text-xs lg:text-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-block w-2 h-2 rounded-full bg-sky-200 shrink-0" />
              <p className="font-semibold text-sky-50 truncate transition-all duration-500">
                {currentTickerMessage}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0 bg-white/10 border border-white/15 rounded-full px-3.5 py-1 text-[11px] lg:text-xs font-bold text-sky-100">
              <span>{copy.hoursLabel}:</span>
              <span className="text-white font-extrabold">{displayTodayHours}</span>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

export default function TvPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#e4f2fc] flex items-center justify-center text-[#1565c0] font-bold text-base">
          Indlæser menu...
        </div>
      }
    >
      <TvMenuBoardInner />
    </Suspense>
  );
}
