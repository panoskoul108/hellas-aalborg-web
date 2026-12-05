'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef, Suspense } from 'react';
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
type CardScaleSize = 'sm' | 'md' | 'lg' | 'xl';

interface TvShowcasePhoto {
  id: string;
  label: string;
  price?: number | null;
  imageUrl: string;
  xPercent: number;
  yPercent: number;
  size: CardScaleSize;
  showCaption: boolean;
}

interface TvItemOverride {
  title?: string;
  desc?: string;
  price?: number | null;
  strikePrice?: number | null;
  hidden?: boolean;
}

interface TvSavedLayout {
  categories: string[];
  categoryOrderByCat?: Record<string, Array<string | number>>;
  itemOverrides?: Record<string, TvItemOverride>;
  showcasePhotos?: TvShowcasePhoto[];
  lang: LangKey;
  fontScalePercent: number;
  columnsCount: 1 | 2 | 3;
  showCategoryTitles: boolean;
  showDescriptions: boolean;
  showStoreCard: boolean;
  showBottomBar: boolean;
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
    categoryOrderByCat: {},
    itemOverrides: {},
    showcasePhotos: [],
    lang: 'da',
    fontScalePercent: 100,
    columnsCount: 3,
    showCategoryTitles: true,
    showDescriptions: true,
    showStoreCard: false,
    showBottomBar: true,
  },
  '2': {
    categories: ['DIPS', 'TILBEHØR', 'SODAVAND', 'ØL'],
    categoryOrderByCat: {},
    itemOverrides: {},
    showcasePhotos: [],
    lang: 'da',
    fontScalePercent: 100,
    columnsCount: 2,
    showCategoryTitles: true,
    showDescriptions: true,
    showStoreCard: true,
    showBottomBar: true,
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
  return `hellas_tv_live_layout_v8_${tv}`;
}

function TvMenuBoardInner() {
  const searchParams = useSearchParams();
  const canvasRef = useRef<HTMLDivElement | null>(null);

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
  const hasUnsavedRef = useRef<boolean>(false);
  const [lastSync, setLastSync] = useState('');

  const [editorOpen, setEditorOpen] = useState<boolean>(searchParams.get('edit') === '1');
  const [editorTab, setEditorTab] = useState<'categories' | 'items' | 'photos' | 'display'>('categories');
  const [selectedCategoryForItems, setSelectedCategoryForItems] = useState<string>('');
  const [selectedProductIdForEdit, setSelectedProductIdForEdit] = useState<string>('');
  const [selectedPhotoSourceId, setSelectedPhotoSourceId] = useState<string>('');
  const [dragModeEnabled, setDragModeEnabled] = useState<boolean>(false);
  const [draggingPhotoId, setDraggingPhotoId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');

  const [activeCategories, setActiveCategories] = useState<string[]>(
    DEFAULT_TV_LAYOUTS[initialTv].categories
  );
  const [categoryOrderByCat, setCategoryOrderByCat] = useState<Record<string, Array<string | number>>>({});
  const [itemOverrides, setItemOverrides] = useState<Record<string, TvItemOverride>>({});
  const [showcasePhotos, setShowcasePhotos] = useState<TvShowcasePhoto[]>([]);
  const [lang, setLang] = useState<LangKey>(initialLang);
  const [fontScalePercent, setFontScalePercent] = useState<number>(
    DEFAULT_TV_LAYOUTS[initialTv].fontScalePercent
  );
  const [columnsCount, setColumnsCount] = useState<1 | 2 | 3>(
    DEFAULT_TV_LAYOUTS[initialTv].columnsCount
  );
  const [showCategoryTitles, setShowCategoryTitles] = useState<boolean>(
    DEFAULT_TV_LAYOUTS[initialTv].showCategoryTitles
  );
  const [showDescriptions, setShowDescriptions] = useState<boolean>(
    DEFAULT_TV_LAYOUTS[initialTv].showDescriptions
  );
  const [showStoreCard, setShowStoreCard] = useState<boolean>(
    DEFAULT_TV_LAYOUTS[initialTv].showStoreCard
  );
  const [showBottomBar, setShowBottomBar] = useState<boolean>(
    DEFAULT_TV_LAYOUTS[initialTv].showBottomBar
  );

  const setDirtyFlag = useCallback((val: boolean) => {
    hasUnsavedRef.current = val;
    setHasUnsavedChanges(val);
  }, []);

  const notify = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? '' : curr));
    }, 3500);
  }, []);

  const persistLocalDraft = useCallback(
    (tv: TvKey, payload: TvSavedLayout) => {
      try {
        localStorage.setItem(getStorageKey(tv), JSON.stringify(payload));
      } catch {
        // αγνόηση
      }
    },
    []
  );

  const applyLayoutObject = useCallback(
    (tv: TvKey, parsed?: Partial<TvSavedLayout> | null, overrideLang?: LangKey) => {
      const fallback = DEFAULT_TV_LAYOUTS[tv];
      setActiveCategories(
        Array.isArray(parsed?.categories) && parsed!.categories!.length > 0
          ? parsed!.categories!
          : fallback.categories
      );
      setCategoryOrderByCat(
        parsed?.categoryOrderByCat && typeof parsed.categoryOrderByCat === 'object'
          ? parsed.categoryOrderByCat
          : {}
      );
      setItemOverrides(
        parsed?.itemOverrides && typeof parsed.itemOverrides === 'object'
          ? parsed.itemOverrides
          : {}
      );
      setShowcasePhotos(
        Array.isArray(parsed?.showcasePhotos) ? parsed.showcasePhotos : []
      );
      setLang(overrideLang || parsed?.lang || fallback.lang);
      setFontScalePercent(
        typeof parsed?.fontScalePercent === 'number'
          ? parsed.fontScalePercent
          : fallback.fontScalePercent
      );
      setColumnsCount(
        parsed?.columnsCount === 1 || parsed?.columnsCount === 2 || parsed?.columnsCount === 3
          ? parsed.columnsCount
          : fallback.columnsCount
      );
      setShowCategoryTitles(
        typeof parsed?.showCategoryTitles === 'boolean'
          ? parsed.showCategoryTitles
          : fallback.showCategoryTitles
      );
      setShowDescriptions(
        typeof parsed?.showDescriptions === 'boolean'
          ? parsed.showDescriptions
          : fallback.showDescriptions
      );
      setShowStoreCard(
        typeof parsed?.showStoreCard === 'boolean'
          ? parsed.showStoreCard
          : fallback.showStoreCard
      );
      setShowBottomBar(
        typeof parsed?.showBottomBar === 'boolean'
          ? parsed.showBottomBar
          : fallback.showBottomBar
      );
    },
    []
  );

  const getCurrentPayload = useCallback((): TvSavedLayout => ({
    categories: activeCategories,
    categoryOrderByCat,
    itemOverrides,
    showcasePhotos,
    lang,
    fontScalePercent,
    columnsCount,
    showCategoryTitles,
    showDescriptions,
    showStoreCard,
    showBottomBar,
  }), [
    activeCategories,
    categoryOrderByCat,
    itemOverrides,
    showcasePhotos,
    lang,
    fontScalePercent,
    columnsCount,
    showCategoryTitles,
    showDescriptions,
    showStoreCard,
    showBottomBar,
  ]);

  const markDirtyAndSaveLocal = useCallback(
    (nextPartial?: Partial<TvSavedLayout>) => {
      const fullPayload: TvSavedLayout = {
        ...getCurrentPayload(),
        ...(nextPartial || {}),
      };
      persistLocalDraft(tvScreen, fullPayload);
      setDirtyFlag(true);
    },
    [getCurrentPayload, persistLocalDraft, tvScreen, setDirtyFlag]
  );

  const loadLayoutForTv = useCallback(
    async (tv: TvKey, overrideLang?: LangKey) => {
      if (hasUnsavedRef.current) return;

      try {
        const { data, error } = await supabase
          .from('store_settings')
          .select('tv_layouts')
          .eq('id', 1)
          .maybeSingle();

        if (!error && data?.tv_layouts && data.tv_layouts[tv]) {
          const cloudLayout = data.tv_layouts[tv] as Partial<TvSavedLayout>;
          applyLayoutObject(tv, cloudLayout, overrideLang);
          persistLocalDraft(tv, {
            ...DEFAULT_TV_LAYOUTS[tv],
            ...cloudLayout,
          });
          setDirtyFlag(false);
          return;
        }
      } catch {
        // Fallback σε localStorage
      }

      try {
        const raw = localStorage.getItem(getStorageKey(tv));
        if (raw) {
          applyLayoutObject(tv, JSON.parse(raw), overrideLang);
          return;
        }
      } catch {
        // αγνόηση
      }

      applyLayoutObject(tv, null, overrideLang);
      setDirtyFlag(false);
    },
    [applyLayoutObject, persistLocalDraft, setDirtyFlag]
  );

  const saveLayoutToSupabase = async () => {
    setIsSavingCloud(true);
    try {
      const currentPayload = getCurrentPayload();
      persistLocalDraft(tvScreen, currentPayload);

      const { data: existingRow } = await supabase
        .from('store_settings')
        .select('tv_layouts')
        .eq('id', 1)
        .maybeSingle();

      const mergedLayouts = {
        ...(existingRow?.tv_layouts && typeof existingRow.tv_layouts === 'object'
          ? existingRow.tv_layouts
          : {}),
        [tvScreen]: currentPayload,
      };

      const { error } = await supabase
        .from('store_settings')
        .update({ tv_layouts: mergedLayouts })
        .eq('id', 1);

      if (error) {
        alert('⚠️ Δεν αποθηκεύτηκε στη Supabase: ' + error.message);
        return;
      }

      setDirtyFlag(false);
      notify(`Αποθηκεύτηκε μόνιμα για TV ${tvScreen}!`);
    } catch (err: any) {
      alert('⚠️ Δεν αποθηκεύτηκε: ' + (err?.message || ''));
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
    setDirtyFlag(false);
    loadLayoutForTv(nextTv, nextLang);

    if (searchParams.get('edit') === '1') {
      setEditorOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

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

      const jsDay = new Date().getDay();
      const dbDay = jsDay === 0 ? 7 : jsDay;

      if (hoursData && hoursData.length > 0) {
        setStoreHours(hoursData);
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
      if (!hasUnsavedRef.current) {
        loadLayoutForTv(tvScreen);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchMenu, loadLayoutForTv, tvScreen]);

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

  const itemsInSelectedCategory = useMemo(() => {
    if (!selectedCategoryForItems) return [];
    const normalized = selectedCategoryForItems.toUpperCase().trim();
    const rawItems = menuItems.filter(
      (item) => (item.category || '').toUpperCase().trim() === normalized
    );
    const customOrder = categoryOrderByCat[normalized];
    if (!Array.isArray(customOrder) || customOrder.length === 0) return rawItems;

    const orderMap = new Map<string, number>();
    customOrder.forEach((idVal, idx) => orderMap.set(String(idVal), idx));

    return [...rawItems].sort((a, b) => {
      const ia = orderMap.has(String(a.id)) ? orderMap.get(String(a.id))! : 9999;
      const ib = orderMap.has(String(b.id)) ? orderMap.get(String(b.id))! : 9999;
      return ia - ib;
    });
  }, [menuItems, selectedCategoryForItems, categoryOrderByCat]);

  useEffect(() => {
    if (itemsInSelectedCategory.length > 0) {
      const exists = itemsInSelectedCategory.some(
        (it) => String(it.id) === String(selectedProductIdForEdit)
      );
      if (!exists) {
        setSelectedProductIdForEdit(String(itemsInSelectedCategory[0].id));
      }
    } else {
      setSelectedProductIdForEdit('');
    }
  }, [itemsInSelectedCategory, selectedProductIdForEdit]);

  const moveCategory = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= activeCategories.length) return;
    const next = [...activeCategories];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    setActiveCategories(next);
    markDirtyAndSaveLocal({ categories: next });
  };

  const addCategoryToScreen = (catUpper: string) => {
    if (!catUpper) return;
    const normalized = catUpper.toUpperCase().trim();
    if (activeCategories.some((c) => c.toUpperCase().trim() === normalized)) {
      notify('Η κατηγορία υπάρχει ήδη σε αυτή την οθόνη');
      return;
    }
    const next = [...activeCategories, normalized];
    setActiveCategories(next);
    setSelectedCategoryForItems(normalized);
    markDirtyAndSaveLocal({ categories: next });
  };

  const removeCategoryFromScreen = (catUpper: string) => {
    const normalized = catUpper.toUpperCase().trim();
    const next = activeCategories.filter((c) => c.toUpperCase().trim() !== normalized);
    setActiveCategories(next);
    markDirtyAndSaveLocal({ categories: next });
  };

  const moveItemInCategory = (itemIndex: number, direction: -1 | 1) => {
    if (!selectedCategoryForItems) return;
    const normalized = selectedCategoryForItems.toUpperCase().trim();
    const targetIndex = itemIndex + direction;
    if (targetIndex < 0 || targetIndex >= itemsInSelectedCategory.length) return;

    const copyList = [...itemsInSelectedCategory];
    const [moved] = copyList.splice(itemIndex, 1);
    copyList.splice(targetIndex, 0, moved);

    const nextOrderMap = {
      ...categoryOrderByCat,
      [normalized]: copyList.map((it) => it.id),
    };
    setCategoryOrderByCat(nextOrderMap);
    markDirtyAndSaveLocal({ categoryOrderByCat: nextOrderMap });
  };

  const updateSingleItemOverride = (itemId: string | number, patch: TvItemOverride) => {
    const key = String(itemId);
    const nextOverrides = {
      ...itemOverrides,
      [key]: {
        ...(itemOverrides[key] || {}),
        ...patch,
      },
    };
    setItemOverrides(nextOverrides);
    markDirtyAndSaveLocal({ itemOverrides: nextOverrides });
  };

  const clearSingleItemOverride = (itemId: string | number) => {
    const key = String(itemId);
    const nextOverrides = { ...itemOverrides };
    delete nextOverrides[key];
    setItemOverrides(nextOverrides);
    markDirtyAndSaveLocal({ itemOverrides: nextOverrides });
    notify('Επαναφορά προϊόντος στις αρχικές τιμές της TV');
  };

  const addShowcasePhotoFromProduct = (productIdStr: string) => {
    const prod = menuItems.find((m) => String(m.id) === String(productIdStr));
    if (!prod || !prod.image_path) {
      notify('Επίλεξε προϊόν που έχει φωτογραφία');
      return;
    }

    const index = showcasePhotos.length;
    const defaultX = Math.min(72, 10 + index * 28);
    const defaultY = 62;
    const titleVal =
      prod[`title_${lang}`] || prod.title_da || prod.title_en || prod.title_el || '';
    const priceVal = Number(prod.price_takeaway ?? prod.price ?? 0) || null;

    const newCard: TvShowcasePhoto = {
      id: `photo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: titleVal,
      price: priceVal,
      imageUrl: `${SUPABASE_IMAGE_URL}${prod.image_path}`,
      xPercent: defaultX,
      yPercent: defaultY,
      size: 'lg',
      showCaption: true,
    };

    const nextPhotos = [...showcasePhotos, newCard];
    setShowcasePhotos(nextPhotos);
    setDragModeEnabled(true);
    markDirtyAndSaveLocal({ showcasePhotos: nextPhotos });
    notify('Προστέθηκε κάρτα φωτογραφίας — σύρε τη όπου θες!');
  };

  const updateShowcasePhoto = (photoId: string, patch: Partial<TvShowcasePhoto>) => {
    const nextPhotos = showcasePhotos.map((p) => (p.id === photoId ? { ...p, ...patch } : p));
    setShowcasePhotos(nextPhotos);
    markDirtyAndSaveLocal({ showcasePhotos: nextPhotos });
  };

  const removeShowcasePhoto = (photoId: string) => {
    const nextPhotos = showcasePhotos.filter((p) => p.id !== photoId);
    setShowcasePhotos(nextPhotos);
    markDirtyAndSaveLocal({ showcasePhotos: nextPhotos });
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingPhotoId || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;

    const clampedX = Math.max(1, Math.min(88, Math.round(rawX)));
    const clampedY = Math.max(2, Math.min(85, Math.round(rawY)));

    setShowcasePhotos((prev) => {
      const updated = prev.map((p) =>
        p.id === draggingPhotoId ? { ...p, xPercent: clampedX, yPercent: clampedY } : p
      );
      persistLocalDraft(tvScreen, {
        ...getCurrentPayload(),
        showcasePhotos: updated,
      });
      return updated;
    });
    setDirtyFlag(true);
  };

  const handleCanvasPointerUp = () => {
    if (draggingPhotoId) {
      setDraggingPhotoId(null);
    }
  };

  const resetCurrentScreen = () => {
    const fallback = DEFAULT_TV_LAYOUTS[tvScreen];
    try {
      localStorage.removeItem(getStorageKey(tvScreen));
    } catch {
      // αγνόηση
    }
    applyLayoutObject(tvScreen, fallback);
    markDirtyAndSaveLocal(fallback);
    notify('Επαναφορά προεπιλογών (πάτα Αποθήκευση Μόνιμα)');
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

  const getDisplayTitle = useCallback(
    (item: any) => {
      const ov = itemOverrides[String(item.id)];
      if (ov?.title && ov.title.trim() !== '') return ov.title;
      return item[`title_${lang}`] || item.title_da || item.title_en || item.title_el || item.name || '';
    },
    [itemOverrides, lang]
  );

  const getDisplayDesc = useCallback(
    (item: any) => {
      const ov = itemOverrides[String(item.id)];
      if (ov?.desc !== undefined && ov.desc !== '') return ov.desc;
      return item[`desc_${lang}`] || item.desc_da || item.desc_en || item.desc_el || '';
    },
    [itemOverrides, lang]
  );

  const getDisplayPrice = useCallback(
    (item: any) => {
      const ov = itemOverrides[String(item.id)];
      if (typeof ov?.price === 'number' && !Number.isNaN(ov.price)) return ov.price;
      const p = item.price_takeaway ?? item.price ?? item.final_price ?? item.price_dkk ?? 0;
      return Number(p) || 0;
    },
    [itemOverrides]
  );

  const getDisplayStrikePrice = useCallback(
    (item: any) => {
      const ov = itemOverrides[String(item.id)];
      if (typeof ov?.strikePrice === 'number' && ov.strikePrice > 0) return ov.strikePrice;
      return null;
    },
    [itemOverrides]
  );

  const visibleSections = useMemo(() => {
    return activeCategories
      .map((cat) => {
        const normalized = cat.toUpperCase().trim();
        const filtered = menuItems.filter((item) => {
          if ((item.category || '').toUpperCase().trim() !== normalized) return false;
          const ov = itemOverrides[String(item.id)];
          return !ov?.hidden;
        });

        const customOrder = categoryOrderByCat[normalized];
        let sortedItems = filtered;
        if (Array.isArray(customOrder) && customOrder.length > 0) {
          const orderMap = new Map<string, number>();
          customOrder.forEach((idVal, idx) => orderMap.set(String(idVal), idx));
          sortedItems = [...filtered].sort((a, b) => {
            const ia = orderMap.has(String(a.id)) ? orderMap.get(String(a.id))! : 9999;
            const ib = orderMap.has(String(b.id)) ? orderMap.get(String(b.id))! : 9999;
            return ia - ib;
          });
        }

        return {
          key: normalized,
          title: translateCategory(normalized, lang, categoryMap),
          items: sortedItems,
        };
      })
      .filter((sec) => sec.items.length > 0);
  }, [activeCategories, menuItems, itemOverrides, categoryOrderByCat, lang, categoryMap]);

  const formattedHoursRows = useMemo(() => {
    const jsDay = new Date().getDay();
    const currentDbDay = jsDay === 0 ? 7 : jsDay;

    if (storeHours && storeHours.length > 0) {
      return storeHours.map((row: any, idx: number) => {
        const dayNum = Number(row.day_of_week) || idx + 1;
        const dayKey = FALLBACK_DAYS[(dayNum - 1 + 7) % 7] || FALLBACK_DAYS[idx % 7];
        const dayLabel = translateDay(dayKey, lang);
        const timeLabel = row.is_closed
          ? copy.closedLabel
          : `${(row.open_time || '').slice(0, 5)} - ${(row.close_time || '').slice(0, 5)}`;
        return {
          id: row.id || dayNum || idx,
          dayLabel,
          timeLabel,
          isClosed: Boolean(row.is_closed),
          isToday: dayNum === currentDbDay,
        };
      });
    }

    return FALLBACK_DAYS.map((dayKey, idx) => ({
      id: idx,
      dayLabel: translateDay(dayKey, lang),
      timeLabel:
        idx === 4 || idx === 5 ? '17:00 - 05:00' : idx === 6 ? '17:00 - 22:00' : '16:00 - 22:00',
      isClosed: false,
      isToday: idx + 1 === currentDbDay,
    }));
  }, [storeHours, lang, copy.closedLabel]);

  const availableToAdd = allDbCategories.filter(
    (c) => !activeCategories.some((ac) => ac.toUpperCase().trim() === c.toUpperCase().trim())
  );

  const productsWithImages = useMemo(
    () => menuItems.filter((m) => Boolean(m.image_path)),
    [menuItems]
  );

  const activeEditingProduct = useMemo(
    () =>
      itemsInSelectedCategory.find((it) => String(it.id) === String(selectedProductIdForEdit)) ||
      null,
    [itemsInSelectedCategory, selectedProductIdForEdit]
  );

  const activeOverrideObj: TvItemOverride = activeEditingProduct
    ? itemOverrides[String(activeEditingProduct.id)] || {}
    : {};

  const scaleFactor = (fontScalePercent || 100) / 100;

  const gridColumnsClass = showStoreCard
    ? 'columns-2'
    : columnsCount === 1
    ? 'columns-1 max-w-4xl mx-auto'
    : columnsCount === 2
    ? 'columns-2'
    : 'columns-2 md:columns-3';

  return (
    <div
      ref={canvasRef}
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={handleCanvasPointerUp}
      onPointerCancel={handleCanvasPointerUp}
      className="min-h-screen w-full relative bg-gradient-to-b from-[#e4f2fc] via-[#f4faff] to-[#d9eefb] text-[#0c2d48] flex flex-col select-none overflow-x-hidden"
    >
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
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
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
                        setDirtyFlag(false);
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

                <div className="flex flex-wrap items-center gap-1 ml-1">
                  <button
                    type="button"
                    onClick={() => setEditorTab('categories')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      editorTab === 'categories'
                        ? 'bg-white text-[#081d33] border-white'
                        : 'bg-white/5 text-sky-100 border-white/15 hover:bg-white/10'
                    }`}
                  >
                    Κατηγορίες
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
                    Προϊόντα & Kombo
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab('photos')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      editorTab === 'photos'
                        ? 'bg-white text-[#081d33] border-white'
                        : 'bg-white/5 text-sky-100 border-white/15 hover:bg-white/10'
                    }`}
                  >
                    Φωτογραφίες ({showcasePhotos.length})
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
                    Διάταξη & Μέγεθος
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
                  onClick={() => setDragModeEnabled((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black border transition-colors ${
                    dragModeEnabled
                      ? 'bg-amber-400 text-[#07192c] border-amber-300'
                      : 'bg-white/10 text-amber-200 border-amber-400/30 hover:bg-white/15'
                  }`}
                >
                  {dragModeEnabled ? '✋ Drag: ΕΝΕΡΓΟ' : '✋ Drag Φωτο'}
                </button>

                <button
                  type="button"
                  onClick={saveLayoutToSupabase}
                  disabled={isSavingCloud}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-colors shadow-md ${
                    hasUnsavedChanges
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-[#07192c]'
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
                    setDirtyFlag(false);
                    fetchMenu();
                    loadLayoutForTv(tvScreen);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-sky-200"
                >
                  ↻ ({lastSync || '--:--'})
                </button>

                <button
                  type="button"
                  onClick={resetCurrentScreen}
                  className="px-2.5 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs font-bold text-red-200 border border-red-400/30"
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
                    Κατηγορίες στην TV {tvScreen} (πάτα Αποθήκευση Μόνιμα για να ενημερωθεί και η τηλεόραση):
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
              <div className="flex flex-col gap-3 bg-white/5 rounded-xl p-3 border border-white/10 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="font-bold text-sky-200">Κατηγορία:</label>
                  <select
                    value={selectedCategoryForItems}
                    onChange={(e) => setSelectedCategoryForItems(e.target.value)}
                    className="bg-[#0d2b4a] text-white border border-sky-400/40 rounded-lg px-2.5 py-1 font-semibold outline-none"
                  >
                    {allDbCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <label className="font-bold text-sky-200 ml-2">Προϊόν για επεξεργασία (TV):</label>
                  <select
                    value={selectedProductIdForEdit}
                    onChange={(e) => setSelectedProductIdForEdit(e.target.value)}
                    className="bg-[#0d2b4a] text-white border border-sky-400/40 rounded-lg px-2.5 py-1 font-semibold outline-none max-w-xs"
                  >
                    {itemsInSelectedCategory.map((item) => (
                      <option key={item.id} value={String(item.id)}>
                        {getDisplayTitle(item)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {itemsInSelectedCategory.map((item, idx) => {
                    const ov = itemOverrides[String(item.id)];
                    const isHidden = Boolean(ov?.hidden);
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center gap-1 rounded-lg px-2 py-1 border ${
                          isHidden
                            ? 'bg-slate-800/80 text-slate-400 border-slate-600'
                            : 'bg-[#0e2d4d] text-white border-sky-400/30'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedProductIdForEdit(String(item.id))}
                          className={`font-semibold text-left ${isHidden ? 'line-through' : ''}`}
                        >
                          {getDisplayTitle(item)}
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItemInCategory(idx, -1)}
                          className="px-1 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 text-sky-200"
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          disabled={idx === itemsInSelectedCategory.length - 1}
                          onClick={() => moveItemInCategory(idx, 1)}
                          className="px-1 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 text-sky-200"
                        >
                          ▼
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSingleItemOverride(item.id, { hidden: !isHidden })
                          }
                          className="px-1.5 rounded bg-white/10 hover:bg-white/20 text-amber-200 font-bold"
                        >
                          {isHidden ? '👁' : '✕'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {activeEditingProduct && (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 bg-[#0b2540] p-2.5 rounded-xl border border-sky-400/25 items-end">
                    <div className="md:col-span-3">
                      <span className="block text-[10px] font-bold text-sky-200 mb-1">
                        Τίτλος (μόνο TV)
                      </span>
                      <input
                        type="text"
                        value={activeOverrideObj.title ?? getDisplayTitle(activeEditingProduct)}
                        onChange={(e) =>
                          updateSingleItemOverride(activeEditingProduct.id, {
                            title: e.target.value,
                          })
                        }
                        className="w-full bg-[#07192c] border border-white/15 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-sky-400"
                      />
                    </div>

                    <div className="md:col-span-4">
                      <span className="block text-[10px] font-bold text-sky-200 mb-1">
                        Περιγραφή (μόνο TV)
                      </span>
                      <input
                        type="text"
                        value={activeOverrideObj.desc ?? getDisplayDesc(activeEditingProduct)}
                        onChange={(e) =>
                          updateSingleItemOverride(activeEditingProduct.id, {
                            desc: e.target.value,
                          })
                        }
                        className="w-full bg-[#07192c] border border-white/15 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-sky-400"
                      />
                    </div>

                    <div className="md:col-span-1">
                      <span className="block text-[10px] font-bold text-amber-200 mb-1">
                        Σβησμένη
                      </span>
                      <input
                        type="number"
                        placeholder="-"
                        value={
                          activeOverrideObj.strikePrice !== undefined &&
                          activeOverrideObj.strikePrice !== null
                            ? activeOverrideObj.strikePrice
                            : ''
                        }
                        onChange={(e) => {
                          const val = e.target.value.trim();
                          updateSingleItemOverride(activeEditingProduct.id, {
                            strikePrice: val === '' ? null : Number(val),
                          });
                        }}
                        className="w-full bg-[#07192c] border border-amber-400/35 rounded-lg px-2 py-1.5 text-amber-200 outline-none focus:border-amber-400"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <span className="block text-[10px] font-bold text-sky-200 mb-1">
                        Τιμή (DKK)
                      </span>
                      <input
                        type="number"
                        value={
                          activeOverrideObj.price !== undefined &&
                          activeOverrideObj.price !== null
                            ? activeOverrideObj.price
                            : getDisplayPrice(activeEditingProduct)
                        }
                        onChange={(e) => {
                          const val = e.target.value.trim();
                          updateSingleItemOverride(activeEditingProduct.id, {
                            price: val === '' ? null : Number(val),
                          });
                        }}
                        className="w-full bg-[#07192c] border border-white/15 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-sky-400"
                      />
                    </div>

                    <div className="md:col-span-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => clearSingleItemOverride(activeEditingProduct.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sky-100 font-bold"
                      >
                        Καθαρισμός TV
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {editorTab === 'photos' && (
              <div className="flex flex-col gap-2.5 bg-white/5 rounded-xl p-3 border border-white/10 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sky-200">
                      Προσθήκη φωτογραφίας (π.χ. Πίτα, Πίτα Club, Σκεπαστή):
                    </span>
                    <select
                      value={selectedPhotoSourceId}
                      onChange={(e) => setSelectedPhotoSourceId(e.target.value)}
                      className="bg-[#0d2b4a] text-white border border-sky-400/40 rounded-lg px-2.5 py-1 font-semibold outline-none"
                    >
                      <option value="">Διάλεξε προϊόν με φωτο...</option>
                      {productsWithImages.map((m) => (
                        <option key={m.id} value={String(m.id)}>
                          {m.title_da || m.title_el || m.name} ({m.category})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedPhotoSourceId) {
                          addShowcasePhotoFromProduct(selectedPhotoSourceId);
                        }
                      }}
                      className="px-3 py-1 rounded-lg bg-sky-400 hover:bg-sky-300 text-[#07192c] font-black"
                    >
                      + Προσθήκη Κάρτας
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDragModeEnabled((prev) => !prev)}
                    className={`px-3 py-1 rounded-lg font-bold border ${
                      dragModeEnabled
                        ? 'bg-amber-400 text-[#07192c] border-amber-300'
                        : 'bg-white/10 text-white border-white/20'
                    }`}
                  >
                    {dragModeEnabled ? 'Σύρε τις κάρτες στην οθόνη' : 'Ενεργοποίηση Drag'}
                  </button>
                </div>

                {showcasePhotos.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {showcasePhotos.map((ph) => (
                      <div
                        key={ph.id}
                        className="flex items-center gap-2 bg-[#0e2d4d] border border-sky-300/30 rounded-lg px-2.5 py-1"
                      >
                        <span className="font-bold text-white">{ph.label}</span>
                        {(['sm', 'md', 'lg', 'xl'] as CardScaleSize[]).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => updateShowcasePhoto(ph.id, { size: sz })}
                            className={`px-1.5 py-0.5 rounded uppercase font-bold ${
                              ph.size === sz
                                ? 'bg-sky-400 text-[#07192c]'
                                : 'bg-white/10 text-sky-100'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateShowcasePhoto(ph.id, { showCaption: !ph.showCaption })
                          }
                          className="px-1.5 py-0.5 rounded bg-white/10 text-sky-200 font-semibold"
                        >
                          {ph.showCaption ? 'Ταμπελάκι: ΝΑΙ' : 'Ταμπελάκι: ΟΧΙ'}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeShowcasePhoto(ph.id)}
                          className="px-1.5 py-0.5 rounded bg-red-500/20 hover:bg-red-500/40 text-red-200 font-bold"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {editorTab === 'display' && (
              <div className="flex flex-wrap items-center gap-4 bg-white/5 rounded-xl p-3 border border-white/10 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sky-200">Στήλες:</span>
                  {([1, 2, 3] as const).map((cols) => (
                    <button
                      key={cols}
                      type="button"
                      onClick={() => {
                        setColumnsCount(cols);
                        markDirtyAndSaveLocal({ columnsCount: cols });
                      }}
                      className={`px-2.5 py-1 rounded font-bold ${
                        columnsCount === cols
                          ? 'bg-sky-400 text-[#07192c]'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {cols}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sky-200">Μέγεθος:</span>
                  {[85, 100, 115, 130].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => {
                        setFontScalePercent(pct);
                        markDirtyAndSaveLocal({ fontScalePercent: pct });
                      }}
                      className={`px-2 py-1 rounded font-bold ${
                        fontScalePercent === pct
                          ? 'bg-sky-400 text-[#07192c]'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {pct}%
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
                        markDirtyAndSaveLocal({ lang: l });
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
                    const next = !showCategoryTitles;
                    setShowCategoryTitles(next);
                    markDirtyAndSaveLocal({ showCategoryTitles: next });
                  }}
                  className={`px-3 py-1 rounded font-bold border ${
                    showCategoryTitles
                      ? 'bg-sky-400 text-[#07192c] border-sky-300'
                      : 'bg-white/10 text-sky-100 border-white/20'
                  }`}
                >
                  Τίτλοι Κατηγοριών: {showCategoryTitles ? 'ΝΑΙ' : 'ΟΧΙ'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = !showDescriptions;
                    setShowDescriptions(next);
                    markDirtyAndSaveLocal({ showDescriptions: next });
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
                    const next = !showStoreCard;
                    setShowStoreCard(next);
                    markDirtyAndSaveLocal({ showStoreCard: next });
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
                    const next = !showBottomBar;
                    setShowBottomBar(next);
                    markDirtyAndSaveLocal({ showBottomBar: next });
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
      <main
        style={{ fontSize: `${scaleFactor}rem` }}
        className="relative z-10 flex-1 max-w-[1880px] w-full mx-auto px-3 xl:px-5 pt-1.5 pb-10"
      >
        {isLoading ? (
          <div className="h-[65vh] flex items-center justify-center text-[#1565c0] font-bold text-base">
            {copy.loading}
          </div>
        ) : visibleSections.length === 0 && !showStoreCard ? (
          <div className="h-[65vh] flex flex-col items-center justify-center text-[#355c7d] gap-1">
            <p className="text-base font-bold">{copy.empty}</p>
            <p className="text-xs text-[#5c7d99]">
              Πάτησε <strong>E</strong> για να ανοίξεις το panel.
            </p>
          </div>
        ) : showStoreCard ? (
          <div className="grid grid-cols-12 gap-3 xl:gap-4 items-start">
            <div className={`col-span-9 ${gridColumnsClass} gap-3 xl:gap-4 space-y-2`}>
              {visibleSections.map((group) => (
                <section
                  key={group.key}
                  className="break-inside-avoid bg-white/95 backdrop-blur-xs rounded-xl border border-[#90caf9]/70 shadow-[0_6px_18px_rgba(13,59,102,0.07)] overflow-hidden"
                >
                  {showCategoryTitles && (
                    <div className="bg-[#f0f8ff] border-b-2 border-[#1e88e5] px-3 py-1 flex items-center justify-between">
                      <h2 className="text-[0.8em] font-black uppercase tracking-wider text-[#0f4c81]">
                        {group.title}
                      </h2>
                    </div>
                  )}

                  <div className="divide-y divide-[#eaf4fc]">
                    {group.items.map((item) => {
                      const price = getDisplayPrice(item);
                      const strikePrice = getDisplayStrikePrice(item);
                      const desc = getDisplayDesc(item);

                      return (
                        <div
                          key={item.id}
                          className="py-1 px-2.5 flex items-center justify-between gap-2.5 hover:bg-[#f4faff] transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <h3 className="text-[0.95em] font-black text-[#0c2d48] leading-tight">
                              {getDisplayTitle(item)}
                            </h3>
                            {showDescriptions && desc && (
                              <p className="text-[0.68em] font-bold text-[#133b5c] leading-tight mt-0.5">
                                {desc}
                              </p>
                            )}
                          </div>

                          <div className="shrink-0 text-right flex items-center gap-1.5">
                            {strikePrice !== null && (
                              <span className="text-[0.8em] font-bold line-through text-slate-400 whitespace-nowrap">
                                {strikePrice} DKK
                              </span>
                            )}
                            <span className="text-[0.95em] font-black text-[#1565c0] whitespace-nowrap">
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
                      className={`flex items-center justify-between gap-2 border-b border-white/10 last:border-b-0 py-0.5 px-1.5 rounded ${
                        row.isToday ? 'bg-white/15 font-black text-white' : 'font-semibold text-sky-100'
                      }`}
                    >
                      <span className={row.isToday ? 'font-black text-white' : 'text-sky-100'}>
                        {row.dayLabel}
                      </span>
                      <span
                        className={`whitespace-nowrap ${
                          row.isToday
                            ? 'font-black text-amber-200'
                            : row.isClosed
                            ? 'font-extrabold text-amber-200'
                            : 'font-bold text-white'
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
          <div className={`${gridColumnsClass} gap-3 xl:gap-4 space-y-2`}>
            {visibleSections.map((group) => (
              <section
                key={group.key}
                className="break-inside-avoid bg-white/95 backdrop-blur-xs rounded-xl border border-[#90caf9]/70 shadow-[0_6px_18px_rgba(13,59,102,0.07)] overflow-hidden"
              >
                {showCategoryTitles && (
                  <div className="bg-[#f0f8ff] border-b-2 border-[#1e88e5] px-3 py-1 flex items-center justify-between">
                    <h2 className="text-[0.8em] font-black uppercase tracking-wider text-[#0f4c81]">
                      {group.title}
                    </h2>
                  </div>
                )}

                <div className="divide-y divide-[#eaf4fc]">
                  {group.items.map((item) => {
                    const price = getDisplayPrice(item);
                    const strikePrice = getDisplayStrikePrice(item);
                    const desc = getDisplayDesc(item);

                    return (
                      <div
                        key={item.id}
                        className="py-1 px-2.5 flex items-center justify-between gap-2.5 hover:bg-[#f4faff] transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <h3 className="text-[0.95em] font-black text-[#0c2d48] leading-tight">
                            {getDisplayTitle(item)}
                          </h3>
                          {showDescriptions && desc && (
                            <p className="text-[0.68em] font-bold text-[#133b5c] leading-tight mt-0.5">
                              {desc}
                            </p>
                          )}
                        </div>

                        <div className="shrink-0 text-right flex items-center gap-1.5">
                          {strikePrice !== null && (
                            <span className="text-[0.8em] font-bold line-through text-slate-400 whitespace-nowrap">
                              {strikePrice} DKK
                            </span>
                          )}
                          <span className="text-[0.95em] font-black text-[#1565c0] whitespace-nowrap">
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

        {/* ΕΠΙΛΟΓΗ 4: ΓΥΑΛΙΝΟ (FROSTED GLASS) ΠΛΑΙΣΙΟ ΦΩΤΟΓΡΑΦΙΩΝ */}
        {showcasePhotos.map((photo) => {
          const boxSizeClass =
            photo.size === 'xl'
              ? 'w-72 h-52 lg:w-96 lg:h-64'
              : photo.size === 'lg'
              ? 'w-64 h-44 lg:w-80 lg:h-56'
              : photo.size === 'sm'
              ? 'w-44 h-32 lg:w-52 lg:h-36'
              : 'w-56 h-40 lg:w-72 lg:h-48';

          return (
            <div
              key={photo.id}
              onPointerDown={(e) => {
                if (!dragModeEnabled) return;
                e.stopPropagation();
                setDraggingPhotoId(photo.id);
              }}
              style={{
                left: `${photo.xPercent}%`,
                top: `${photo.yPercent}%`,
              }}
              className={`fixed z-40 rounded-2xl overflow-hidden bg-white/75 backdrop-blur-md border border-white/90 shadow-[0_12px_28px_rgba(13,59,102,0.16)] flex flex-col p-1.5 transition-shadow ${
                dragModeEnabled
                  ? 'border-amber-400 cursor-grab active:cursor-grabbing ring-4 ring-amber-400/30'
                  : 'pointer-events-none'
              } ${boxSizeClass}`}
            >
              <div className="relative flex-1 w-full rounded-xl overflow-hidden bg-white/60">
                <img
                  src={photo.imageUrl}
                  alt={photo.label}
                  draggable={false}
                  className="w-full h-full object-contain"
                />
              </div>

              {photo.showCaption && (
                <div className="bg-white/85 backdrop-blur-xs mt-1.5 px-2.5 py-1.5 rounded-xl border border-white/80 flex items-center justify-between gap-2 shrink-0">
                  <span className="text-[11px] lg:text-xs font-black text-[#0d3b66] leading-tight break-words">
                    {photo.label}
                  </span>
                  {typeof photo.price === 'number' && photo.price > 0 && (
                    <span className="text-[11px] lg:text-xs font-black text-[#1565c0] whitespace-nowrap shrink-0">
                      {photo.price} kr
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </main>

      {/* ΚΟΜΨΗ ΓΑΛΑΖΙΑ ΚΑΤΩ ΜΠΑΡΑ */}
      {showBottomBar && (
        <footer className="relative z-10 bg-gradient-to-r from-[#0d3b66] via-[#1565c0] to-[#1976d2] text-white border-t border-sky-200/30 px-4 xl:px-8 py-1.5 shadow-[0_-4px_16px_rgba(13,59,102,0.14)]">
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
