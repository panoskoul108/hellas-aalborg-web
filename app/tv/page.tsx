'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase } from '../supabase';
import { translateCategory, translateDay } from '../utils/orderTranslations';
import TvEditorPanel from './TvEditorPanel';
import {
  SUPABASE_IMAGE_URL,
  TAKEAWAY_ORDER_URL,
  LOGO_SRC,
  STORE_CONTACT,
  FALLBACK_DAYS,
  DEFAULT_TV_LAYOUTS,
  COPY,
  TvKey,
  LangKey,
  TvBadgeType,
  TvShowcasePhoto,
  TvItemOverride,
  TvSavedLayout,
  CategoryTranslationRow,
  readLocalTvDraft,
  writeLocalTvDraft,
  clearLocalTvDraft,
  getItemDisplayFields,
} from './tvTypes';

type ActivePointerInteraction =
  | { type: 'move'; photoId: string }
  | {
      type: 'resize';
      photoId: string;
      startX: number;
      startY: number;
      startWidth: number;
      startHeight: number;
    }
  | null;

interface CityTempMap {
  aalborg: number | null;
  lesvos: number | null;
  athens: number | null;
}

function renderTopBadgeTag(badge: TvBadgeType) {
  if (badge === 'NONE') return null;

  if (badge === 'BESTSELLER') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wider text-[#8a5a00]">
        <span>⭐</span>
        <span>Bestseller</span>
      </span>
    );
  }

  if (badge === 'NEW') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wider text-[#0f6b52]">
        <span>✨</span>
        <span>New</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wider text-[#1565c0]">
      <span>🔥</span>
      <span>Popular</span>
    </span>
  );
}

function getDefaultPhotoBox(size: TvShowcasePhoto['size']) {
  if (size === 'xl') return { w: 384, h: 256 };
  if (size === 'lg') return { w: 320, h: 224 };
  if (size === 'sm') return { w: 208, h: 144 };
  return { w: 288, h: 192 };
}

function TvMenuBoardInner() {
  const searchParams = useSearchParams();
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const menuGridRef = useRef<HTMLDivElement | null>(null);
  const wakeLockRef = useRef<any>(null);

  const initialTv: TvKey = searchParams.get('tv') === '2' ? '2' : '1';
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

  const [cityTemps, setCityTemps] = useState<CityTempMap>({
    aalborg: null,
    lesvos: null,
    athens: null,
  });
  const [weatherCycleIdx, setWeatherCycleIdx] = useState<number>(0);

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const hasUnsavedRef = useRef<boolean>(false);
  const [lastSync, setLastSync] = useState('');

  const [editorOpen, setEditorOpen] = useState<boolean>(searchParams.get('edit') === '1');
  const [selectedCategoryForItems, setSelectedCategoryForItems] = useState<string>('');
  const [selectedProductIdForEdit, setSelectedProductIdForEdit] = useState<string>('');
  const [dragModeEnabled, setDragModeEnabled] = useState<boolean>(false);
  const [interaction, setInteraction] = useState<ActivePointerInteraction>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [computedAutoScale, setComputedAutoScale] = useState<number>(1);

  const [activeCategories, setActiveCategories] = useState<string[]>(DEFAULT_TV_LAYOUTS[initialTv].categories);
  const [categoryOrderByCat, setCategoryOrderByCat] = useState<Record<string, Array<string | number>>>({});
  const [itemOverrides, setItemOverrides] = useState<Record<string, TvItemOverride>>({});
  const [showcasePhotos, setShowcasePhotos] = useState<TvShowcasePhoto[]>([]);
  const [lang, setLang] = useState<LangKey>(initialLang);
  const [fontScalePercent, setFontScalePercent] = useState<number>(DEFAULT_TV_LAYOUTS[initialTv].fontScalePercent);
  const [autoFit, setAutoFit] = useState<boolean>(false);
  const [columnsCount, setColumnsCount] = useState<1 | 2 | 3>(DEFAULT_TV_LAYOUTS[initialTv].columnsCount);
  const [showHeader, setShowHeader] = useState<boolean>(DEFAULT_TV_LAYOUTS[initialTv].showHeader);
  const [showCategoryTitles, setShowCategoryTitles] = useState<boolean>(DEFAULT_TV_LAYOUTS[initialTv].showCategoryTitles);
  const [showDescriptions, setShowDescriptions] = useState<boolean>(DEFAULT_TV_LAYOUTS[initialTv].showDescriptions);
  const [showStoreCard, setShowStoreCard] = useState<boolean>(DEFAULT_TV_LAYOUTS[initialTv].showStoreCard);
  const [showBottomBar, setShowBottomBar] = useState<boolean>(DEFAULT_TV_LAYOUTS[initialTv].showBottomBar);
  const [showWeatherCycle, setShowWeatherCycle] = useState<boolean>(Boolean(DEFAULT_TV_LAYOUTS[initialTv].showWeatherCycle));
  const [alertBannerText, setAlertBannerText] = useState<string>('');
  const [showAlertBanner, setShowAlertBanner] = useState<boolean>(false);

  const setDirtyFlag = useCallback((val: boolean) => {
    hasUnsavedRef.current = val;
    setHasUnsavedChanges(val);
  }, []);

  const notify = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage((curr) => (curr === msg ? '' : curr)), 3500);
  }, []);

  // Live θερμοκρασίες για Aalborg, Λέσβο & Αθήνα μέσω Open-Meteo
  useEffect(() => {
    const fetchCityTemps = async () => {
      try {
        const [resAalborg, resLesvos, resAthens] = await Promise.all([
          fetch('https://api.open-meteo.com/v1/forecast?latitude=57.0488&longitude=9.9217&current=temperature_2m'),
          fetch('https://api.open-meteo.com/v1/forecast?latitude=39.1094&longitude=26.5550&current=temperature_2m'),
          fetch('https://api.open-meteo.com/v1/forecast?latitude=37.9838&longitude=23.7275&current=temperature_2m'),
        ]);

        const [dAalborg, dLesvos, dAthens] = await Promise.all([
          resAalborg.ok ? resAalborg.json() : null,
          resLesvos.ok ? resLesvos.json() : null,
          resAthens.ok ? resAthens.json() : null,
        ]);

        setCityTemps({
          aalborg:
            typeof dAalborg?.current?.temperature_2m === 'number'
              ? Math.round(dAalborg.current.temperature_2m)
              : null,
          lesvos:
            typeof dLesvos?.current?.temperature_2m === 'number'
              ? Math.round(dLesvos.current.temperature_2m)
              : null,
          athens:
            typeof dAthens?.current?.temperature_2m === 'number'
              ? Math.round(dAthens.current.temperature_2m)
              : null,
        });
      } catch {
        // αγνόηση σε ασθενές δίκτυο
      }
    };

    fetchCityTemps();
    const refreshTemps = setInterval(fetchCityTemps, 15 * 60 * 1000);
    return () => clearInterval(refreshTemps);
  }, []);

  // Εναλλαγή πόλης κάθε 10 δευτερόλεπτα
  useEffect(() => {
    const cycle = setInterval(() => {
      setWeatherCycleIdx((prev) => prev + 1);
    }, 10000);
    return () => clearInterval(cycle);
  }, []);

  useEffect(() => {
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') {
          wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
        }
      } catch {
        // αγνόηση
      }
    };

    requestWakeLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (wakeLockRef.current?.release) {
        wakeLockRef.current.release().catch(() => {});
      }
    };
  }, []);

  const applyLayoutObject = useCallback(
    (tv: TvKey, parsed?: Partial<TvSavedLayout> | null, overrideLang?: LangKey) => {
      const f = DEFAULT_TV_LAYOUTS[tv];
      setActiveCategories(Array.isArray(parsed?.categories) && parsed!.categories!.length > 0 ? parsed!.categories! : f.categories);
      setCategoryOrderByCat(parsed?.categoryOrderByCat && typeof parsed.categoryOrderByCat === 'object' ? parsed.categoryOrderByCat : {});
      setItemOverrides(parsed?.itemOverrides && typeof parsed.itemOverrides === 'object' ? parsed.itemOverrides : {});
      setShowcasePhotos(Array.isArray(parsed?.showcasePhotos) ? parsed.showcasePhotos : []);
      setLang(overrideLang || parsed?.lang || f.lang);
      setFontScalePercent(typeof parsed?.fontScalePercent === 'number' ? parsed.fontScalePercent : f.fontScalePercent);
      setAutoFit(Boolean(parsed?.autoFit));
      setColumnsCount(parsed?.columnsCount === 1 || parsed?.columnsCount === 2 || parsed?.columnsCount === 3 ? parsed.columnsCount : f.columnsCount);
      setShowHeader(typeof parsed?.showHeader === 'boolean' ? parsed.showHeader : f.showHeader);
      setShowCategoryTitles(typeof parsed?.showCategoryTitles === 'boolean' ? parsed.showCategoryTitles : f.showCategoryTitles);
      setShowDescriptions(typeof parsed?.showDescriptions === 'boolean' ? parsed.showDescriptions : f.showDescriptions);
      setShowStoreCard(typeof parsed?.showStoreCard === 'boolean' ? parsed.showStoreCard : f.showStoreCard);
      setShowBottomBar(typeof parsed?.showBottomBar === 'boolean' ? parsed.showBottomBar : f.showBottomBar);
      setShowWeatherCycle(typeof parsed?.showWeatherCycle === 'boolean' ? parsed.showWeatherCycle : Boolean(f.showWeatherCycle));
      setAlertBannerText(typeof parsed?.alertBannerText === 'string' ? parsed.alertBannerText : '');
      setShowAlertBanner(Boolean(parsed?.showAlertBanner));
    },
    []
  );

  const getCurrentPayload = useCallback(
    (): TvSavedLayout => ({
      categories: activeCategories,
      categoryOrderByCat,
      itemOverrides,
      showcasePhotos,
      lang,
      fontScalePercent,
      autoFit,
      columnsCount,
      showHeader,
      showCategoryTitles,
      showDescriptions,
      showStoreCard,
      showBottomBar,
      showWeatherCycle,
      alertBannerText,
      showAlertBanner,
    }),
    [
      activeCategories,
      categoryOrderByCat,
      itemOverrides,
      showcasePhotos,
      lang,
      fontScalePercent,
      autoFit,
      columnsCount,
      showHeader,
      showCategoryTitles,
      showDescriptions,
      showStoreCard,
      showBottomBar,
      showWeatherCycle,
      alertBannerText,
      showAlertBanner,
    ]
  );

  const updateLayoutPatch = useCallback(
    (patch: Partial<TvSavedLayout>) => {
      if (patch.categories) setActiveCategories(patch.categories);
      if (patch.categoryOrderByCat) setCategoryOrderByCat(patch.categoryOrderByCat);
      if (patch.itemOverrides) setItemOverrides(patch.itemOverrides);
      if (patch.showcasePhotos) setShowcasePhotos(patch.showcasePhotos);
      if (patch.lang) setLang(patch.lang);
      if (typeof patch.fontScalePercent === 'number') setFontScalePercent(patch.fontScalePercent);
      if (typeof patch.autoFit === 'boolean') setAutoFit(patch.autoFit);
      if (patch.columnsCount) setColumnsCount(patch.columnsCount);
      if (typeof patch.showHeader === 'boolean') setShowHeader(patch.showHeader);
      if (typeof patch.showCategoryTitles === 'boolean') setShowCategoryTitles(patch.showCategoryTitles);
      if (typeof patch.showDescriptions === 'boolean') setShowDescriptions(patch.showDescriptions);
      if (typeof patch.showStoreCard === 'boolean') setShowStoreCard(patch.showStoreCard);
      if (typeof patch.showBottomBar === 'boolean') setShowBottomBar(patch.showBottomBar);
      if (typeof patch.showWeatherCycle === 'boolean') setShowWeatherCycle(patch.showWeatherCycle);
      if (typeof patch.alertBannerText === 'string') setAlertBannerText(patch.alertBannerText);
      if (typeof patch.showAlertBanner === 'boolean') setShowAlertBanner(patch.showAlertBanner);

      const fullPayload: TvSavedLayout = { ...getCurrentPayload(), ...patch };
      writeLocalTvDraft(tvScreen, fullPayload);
      setDirtyFlag(true);
    },
    [getCurrentPayload, tvScreen, setDirtyFlag]
  );

  const loadLayoutForTv = useCallback(
    async (tv: TvKey, overrideLang?: LangKey) => {
      if (hasUnsavedRef.current) return;

      try {
        const { data, error } = await supabase.from('store_settings').select('tv_layouts').eq('id', 1).maybeSingle();
        if (!error && data?.tv_layouts && data.tv_layouts[tv]) {
          const cloudLayout = data.tv_layouts[tv] as Partial<TvSavedLayout>;
          applyLayoutObject(tv, cloudLayout, overrideLang);
          writeLocalTvDraft(tv, { ...DEFAULT_TV_LAYOUTS[tv], ...cloudLayout });
          setDirtyFlag(false);
          return;
        }
      } catch {
        // Fallback
      }

      const localDraft = readLocalTvDraft(tv);
      if (localDraft) {
        applyLayoutObject(tv, localDraft, overrideLang);
        return;
      }

      applyLayoutObject(tv, null, overrideLang);
      setDirtyFlag(false);
    },
    [applyLayoutObject, setDirtyFlag]
  );

  const saveLayoutToSupabase = async () => {
    setIsSavingCloud(true);
    try {
      const currentPayload = getCurrentPayload();
      writeLocalTvDraft(tvScreen, currentPayload);

      const { data: existingRow } = await supabase.from('store_settings').select('tv_layouts').eq('id', 1).maybeSingle();
      const mergedLayouts = {
        ...(existingRow?.tv_layouts && typeof existingRow.tv_layouts === 'object' ? existingRow.tv_layouts : {}),
        [tvScreen]: currentPayload,
      };

      const { error } = await supabase.from('store_settings').update({ tv_layouts: mergedLayouts }).eq('id', 1);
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
      nextLangParam === 'da' || nextLangParam === 'en' || nextLangParam === 'el' ? nextLangParam : undefined;

    setTvScreen(nextTv);
    setDirtyFlag(false);
    loadLayoutForTv(nextTv, nextLang);
    if (searchParams.get('edit') === '1') setEditorOpen(true);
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
          if (todayRow.is_closed) setTodayHoursText('CLOSED');
          else if (todayRow.open_time && todayRow.close_time) {
            setTodayHoursText(`${todayRow.open_time.slice(0, 5)} - ${todayRow.close_time.slice(0, 5)}`);
          }
        }
      }

      if (data) {
        setMenuItems(data);
        setLastSync(new Date().toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' }));
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMenu();
    const interval = setInterval(() => {
      fetchMenu();
      if (!hasUnsavedRef.current) loadLayoutForTv(tvScreen);
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchMenu, loadLayoutForTv, tvScreen]);

  useEffect(() => {
    const tickerInterval = setInterval(() => setTickerIndex((prev) => prev + 1), 8000);
    return () => clearInterval(tickerInterval);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'e' || e.key === 'E') setEditorOpen((prev) => !prev);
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
    const rawItems = menuItems.filter((item) => (item.category || '').toUpperCase().trim() === normalized);
    const customOrder = categoryOrderByCat[normalized];
    if (!Array.isArray(customOrder) || customOrder.length === 0) return rawItems;

    const orderMap = new Map<string, number>();
    customOrder.forEach((idVal, idx) => orderMap.set(String(idVal), idx));
    return [...rawItems].sort((a, b) => (orderMap.get(String(a.id)) ?? 9999) - (orderMap.get(String(b.id)) ?? 9999));
  }, [menuItems, selectedCategoryForItems, categoryOrderByCat]);

  useEffect(() => {
    if (itemsInSelectedCategory.length > 0) {
      const exists = itemsInSelectedCategory.some((it) => String(it.id) === String(selectedProductIdForEdit));
      if (!exists) setSelectedProductIdForEdit(String(itemsInSelectedCategory[0].id));
    } else {
      setSelectedProductIdForEdit('');
    }
  }, [itemsInSelectedCategory, selectedProductIdForEdit]);

  const getItemFields = useCallback((item: any) => getItemDisplayFields(item, lang, itemOverrides), [lang, itemOverrides]);

  const moveCategory = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= activeCategories.length) return;
    const next = [...activeCategories];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    updateLayoutPatch({ categories: next });
  };

  const addCategoryToScreen = (catUpper: string) => {
    const normalized = catUpper.toUpperCase().trim();
    if (!normalized) return;
    if (activeCategories.some((c) => c.toUpperCase().trim() === normalized)) {
      notify('Η κατηγορία υπάρχει ήδη σε αυτή την οθόνη');
      return;
    }
    setSelectedCategoryForItems(normalized);
    updateLayoutPatch({ categories: [...activeCategories, normalized] });
  };

  const removeCategoryFromScreen = (catUpper: string) => {
    const normalized = catUpper.toUpperCase().trim();
    updateLayoutPatch({ categories: activeCategories.filter((c) => c.toUpperCase().trim() !== normalized) });
  };

  const moveItemInCategory = (itemIndex: number, dir: -1 | 1) => {
    if (!selectedCategoryForItems) return;
    const normalized = selectedCategoryForItems.toUpperCase().trim();
    const target = itemIndex + dir;
    if (target < 0 || target >= itemsInSelectedCategory.length) return;
    const copy = [...itemsInSelectedCategory];
    const [moved] = copy.splice(itemIndex, 1);
    copy.splice(target, 0, moved);
    updateLayoutPatch({ categoryOrderByCat: { ...categoryOrderByCat, [normalized]: copy.map((it) => it.id) } });
  };

  const updateSingleItemOverride = (itemId: string | number, patch: TvItemOverride) => {
    const key = String(itemId);
    updateLayoutPatch({ itemOverrides: { ...itemOverrides, [key]: { ...(itemOverrides[key] || {}), ...patch } } });
  };

  const clearSingleItemOverride = (itemId: string | number) => {
    const key = String(itemId);
    const next = { ...itemOverrides };
    delete next[key];
    updateLayoutPatch({ itemOverrides: next });
    notify('Επαναφορά προϊόντος στις αρχικές τιμές της TV');
  };

  const addShowcasePhotoFromProduct = (productIdStr: string) => {
    const prod = menuItems.find((m) => String(m.id) === String(productIdStr));
    if (!prod || !prod.image_path) {
      notify('Επίλεξε προϊόν που έχει φωτογραφία');
      return;
    }
    const idx = showcasePhotos.length;
    const newCard: TvShowcasePhoto = {
      id: `photo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: prod[`title_${lang}`] || prod.title_da || prod.title_en || prod.title_el || '',
      price: Number(prod.price_takeaway ?? prod.price ?? 0) || null,
      imageUrl: `${SUPABASE_IMAGE_URL}${prod.image_path}`,
      xPercent: Math.min(72, 10 + idx * 28),
      yPercent: 62,
      size: 'lg',
      showCaption: true,
    };
    setDragModeEnabled(true);
    updateLayoutPatch({ showcasePhotos: [...showcasePhotos, newCard] });
    notify('Προστέθηκε κάρτα — σύρε τη ή τράβα τη γωνία ↘');
  };

  const updateShowcasePhoto = (photoId: string, patch: Partial<TvShowcasePhoto>) => {
    updateLayoutPatch({ showcasePhotos: showcasePhotos.map((p) => (p.id === photoId ? { ...p, ...patch } : p)) });
  };

  const removeShowcasePhoto = (photoId: string) => {
    updateLayoutPatch({ showcasePhotos: showcasePhotos.filter((p) => p.id !== photoId) });
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interaction) return;

    if (interaction.type === 'move' && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const clampedX = Math.max(1, Math.min(88, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
      const clampedY = Math.max(2, Math.min(85, Math.round(((e.clientY - rect.top) / rect.height) * 100)));

      setShowcasePhotos((prev) => {
        const updated = prev.map((p) =>
          p.id === interaction.photoId ? { ...p, xPercent: clampedX, yPercent: clampedY } : p
        );
        writeLocalTvDraft(tvScreen, { ...getCurrentPayload(), showcasePhotos: updated });
        return updated;
      });
      setDirtyFlag(true);
      return;
    }

    if (interaction.type === 'resize') {
      const dx = e.clientX - interaction.startX;
      const dy = e.clientY - interaction.startY;
      const delta = Math.max(dx, dy);
      const nextWidth = Math.max(120, Math.min(640, Math.round(interaction.startWidth + delta)));
      const aspectRatio = interaction.startHeight / Math.max(1, interaction.startWidth);
      const nextHeight = Math.max(90, Math.min(480, Math.round(nextWidth * aspectRatio)));

      setShowcasePhotos((prev) => {
        const updated = prev.map((p) =>
          p.id === interaction.photoId ? { ...p, widthPx: nextWidth, heightPx: nextHeight } : p
        );
        writeLocalTvDraft(tvScreen, { ...getCurrentPayload(), showcasePhotos: updated });
        return updated;
      });
      setDirtyFlag(true);
    }
  };

  const stopInteraction = () => {
    if (interaction) setInteraction(null);
  };

  const resetCurrentScreen = () => {
    const fallback = DEFAULT_TV_LAYOUTS[tvScreen];
    clearLocalTvDraft(tvScreen);
    applyLayoutObject(tvScreen, fallback);
    updateLayoutPatch(fallback);
    notify('Επαναφορά προεπιλογών (πάτα Αποθήκευση Μόνιμα)');
  };

  const copy = COPY[lang];
  const currentTickerMessage = copy.tickerMessages[tickerIndex % copy.tickerMessages.length] || copy.tickerMessages[0];
  const displayTodayHours = todayHoursText === 'CLOSED' ? copy.closedToday : todayHoursText || '16:00 - 22:00';
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=14&ecc=M&data=${encodeURIComponent(TAKEAWAY_ORDER_URL)}`;

  const activeWeatherPill = useMemo(() => {
    const sequence = [
      {
        label: `${copy.cities.aalborg} ${copy.nowWord}`,
        temp: cityTemps.aalborg,
      },
      {
        label: copy.cities.lesvos,
        temp: cityTemps.lesvos,
      },
      {
        label: copy.cities.athens,
        temp: cityTemps.athens,
      },
    ];
    const picked = sequence[weatherCycleIdx % sequence.length];
    if (picked.temp === null) return null;
    return `${picked.label} ${picked.temp}°C`;
  }, [cityTemps, weatherCycleIdx, copy]);

  const visibleSections = useMemo(() => {
    return activeCategories
      .map((cat) => {
        const normalized = cat.toUpperCase().trim();
        const filtered = menuItems.filter((item) => {
          if ((item.category || '').toUpperCase().trim() !== normalized) return false;
          return !itemOverrides[String(item.id)]?.hidden;
        });

        const customOrder = categoryOrderByCat[normalized];
        let sortedItems = filtered;
        if (Array.isArray(customOrder) && customOrder.length > 0) {
          const orderMap = new Map<string, number>();
          customOrder.forEach((idVal, idx) => orderMap.set(String(idVal), idx));
          sortedItems = [...filtered].sort((a, b) => (orderMap.get(String(a.id)) ?? 9999) - (orderMap.get(String(b.id)) ?? 9999));
        }

        return { key: normalized, title: translateCategory(normalized, lang, categoryMap), items: sortedItems };
      })
      .filter((sec) => sec.items.length > 0);
  }, [activeCategories, menuItems, itemOverrides, categoryOrderByCat, lang, categoryMap]);

  useEffect(() => {
    if (!autoFit) {
      setComputedAutoScale((fontScalePercent || 100) / 100);
      return;
    }

    const measureAndFit = () => {
      const el = menuGridRef.current;
      const viewportH = typeof window !== 'undefined' ? window.innerHeight : 1080;
      const reservedTopBottom = (showHeader ? 52 : 8) + (showBottomBar ? 36 : 8) + (showAlertBanner ? 44 : 0) + 16;
      const availableH = Math.max(240, viewportH - reservedTopBottom);

      if (!el) return;
      const contentH = el.scrollHeight;
      if (contentH <= 0) return;

      const ratio = availableH / contentH;
      const nextScale = Math.max(0.72, Math.min(1.06, Number(ratio.toFixed(2))));
      setComputedAutoScale(nextScale);
    };

    const timer = setTimeout(measureAndFit, 60);
    window.addEventListener('resize', measureAndFit);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', measureAndFit);
    };
  }, [
    autoFit,
    fontScalePercent,
    visibleSections,
    columnsCount,
    showStoreCard,
    showHeader,
    showBottomBar,
    showAlertBanner,
    showCategoryTitles,
    showDescriptions,
  ]);

  const formattedHoursRows = useMemo(() => {
    const jsDay = new Date().getDay();
    const currentDbDay = jsDay === 0 ? 7 : jsDay;
    if (storeHours && storeHours.length > 0) {
      return storeHours.map((row: any, idx: number) => {
        const dayNum = Number(row.day_of_week) || idx + 1;
        const dayKey = FALLBACK_DAYS[(dayNum - 1 + 7) % 7] || FALLBACK_DAYS[idx % 7];
        return {
          id: row.id || dayNum || idx,
          dayLabel: translateDay(dayKey, lang),
          timeLabel: row.is_closed ? copy.closedLabel : `${(row.open_time || '').slice(0, 5)} - ${(row.close_time || '').slice(0, 5)}`,
          isClosed: Boolean(row.is_closed),
          isToday: dayNum === currentDbDay,
        };
      });
    }
    return FALLBACK_DAYS.map((dayKey, idx) => ({
      id: idx,
      dayLabel: translateDay(dayKey, lang),
      timeLabel: idx === 4 || idx === 5 ? '17:00 - 05:00' : idx === 6 ? '17:00 - 22:00' : '16:00 - 22:00',
      isClosed: false,
      isToday: idx + 1 === currentDbDay,
    }));
  }, [storeHours, lang, copy.closedLabel]);

  const availableToAdd = allDbCategories.filter(
    (c) => !activeCategories.some((ac) => ac.toUpperCase().trim() === c.toUpperCase().trim())
  );
  const productsWithImages = useMemo(() => menuItems.filter((m) => Boolean(m.image_path)), [menuItems]);
  const gridColumnsClass = showStoreCard ? 'columns-2' : columnsCount === 1 ? 'columns-1 max-w-4xl mx-auto' : columnsCount === 2 ? 'columns-2' : 'columns-2 md:columns-3';

  return (
    <div
      ref={canvasRef}
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={stopInteraction}
      onPointerCancel={stopInteraction}
      className="min-h-screen w-full relative bg-gradient-to-b from-[#e4f2fc] via-[#f4faff] to-[#d9eefb] text-[#0c2d48] flex flex-col select-none overflow-x-hidden"
    >
      <style jsx global>{`
        button[aria-label*="cookie" i], button[aria-label*="Cookie" i], div[class*="cookie" i], aside[class*="cookie" i], .fixed.bottom-4.left-4 {
          display: none !important;
        }
      `}</style>

      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 w-[480px] h-[480px] rounded-full bg-sky-300/25 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-[420px] h-[420px] rounded-full bg-blue-400/15 blur-3xl" />
        <div className="absolute bottom-12 left-1/4 w-[520px] h-[260px] rounded-full bg-cyan-200/30 blur-3xl" />
        <svg className="w-full h-full opacity-[0.045] text-[#0f4c81]" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
          <defs>
            <pattern id="greekMeanderTvBg" width="96" height="96" patternUnits="userSpaceOnUse">
              <path d="M12 12 H84 V84 H36 V36 H60 V60 H48" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M0 48 H24 M72 48 H96 M48 0 V24 M48 72 V96" fill="none" stroke="currentColor" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#greekMeanderTvBg)" />
        </svg>
      </div>

      {editorOpen && (
        <TvEditorPanel
          tvScreen={tvScreen}
          onSelectTv={(k) => {
            setTvScreen(k);
            setDirtyFlag(false);
            loadLayoutForTv(k);
          }}
          onClose={() => setEditorOpen(false)}
          statusMessage={statusMessage}
          dragModeEnabled={dragModeEnabled}
          onToggleDragMode={() => setDragModeEnabled((p) => !p)}
          onSaveCloud={saveLayoutToSupabase}
          isSavingCloud={isSavingCloud}
          hasUnsavedChanges={hasUnsavedChanges}
          onSyncNow={() => {
            setDirtyFlag(false);
            fetchMenu();
            loadLayoutForTv(tvScreen);
          }}
          lastSync={lastSync}
          onResetScreen={resetCurrentScreen}
          activeCategories={activeCategories}
          availableToAdd={availableToAdd}
          onAddCategory={addCategoryToScreen}
          onMoveCategory={moveCategory}
          onRemoveCategory={removeCategoryFromScreen}
          allDbCategories={allDbCategories}
          selectedCategoryForItems={selectedCategoryForItems}
          onSelectCategoryForItems={setSelectedCategoryForItems}
          itemsInSelectedCategory={itemsInSelectedCategory}
          selectedProductIdForEdit={selectedProductIdForEdit}
          onSelectProductIdForEdit={setSelectedProductIdForEdit}
          onMoveItemInCategory={moveItemInCategory}
          itemOverrides={itemOverrides}
          onUpdateItemOverride={updateSingleItemOverride}
          onClearItemOverride={clearSingleItemOverride}
          getItemFields={getItemFields}
          productsWithImages={productsWithImages}
          showcasePhotos={showcasePhotos}
          onAddPhotoFromProduct={addShowcasePhotoFromProduct}
          onUpdatePhoto={updateShowcasePhoto}
          onRemovePhoto={removeShowcasePhoto}
          layoutSettings={{
            lang,
            fontScalePercent,
            autoFit,
            columnsCount,
            showHeader,
            showCategoryTitles,
            showDescriptions,
            showStoreCard,
            showBottomBar,
            showWeatherCycle,
            alertBannerText,
            showAlertBanner,
          }}
          onUpdateLayoutPatch={updateLayoutPatch}
        />
      )}

      {showHeader && (
        <header className="relative z-10 bg-white/95 backdrop-blur-md border-b border-[#1d6fa5]/20 px-4 xl:px-7 py-0.5 shadow-xs">
          <div className="h-0.5 w-full bg-gradient-to-r from-[#1565c0] via-[#42a5f5] to-[#1565c0] absolute top-0 left-0" />
          <div className="max-w-[1880px] mx-auto flex flex-row items-center justify-between gap-3">
            <div onClick={(e) => e.detail === 3 && setEditorOpen((p) => !p)} className="flex items-center gap-3.5 cursor-default min-w-0">
              {!logoError ? (
                <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-full overflow-hidden shrink-0 border-2 border-[#90caf9] bg-white shadow-xs">
                  <img src={LOGO_SRC} alt={STORE_CONTACT.name} onError={() => setLogoError(true)} className="w-full h-full object-cover scale-125" />
                </div>
              ) : (
                <span className="inline-block w-3 h-3 rounded-full bg-[#1976d2] shrink-0" />
              )}
              <div className="min-w-0">
                <h1 className="text-lg lg:text-xl font-black tracking-wide uppercase text-[#0d3b66] leading-none">{STORE_CONTACT.name}</h1>
                <p className="text-[10px] font-bold tracking-wider uppercase text-[#1e6091] mt-0.5">
                  {tvScreen === '2' ? copy.tagline2 : copy.tagline1}
                </p>
              </div>
            </div>

            <div onClick={(e) => e.detail === 3 && setEditorOpen((p) => !p)} className="text-right cursor-default shrink-0">
              <p className="text-xs lg:text-sm font-extrabold text-[#0d3b66] leading-tight">{STORE_CONTACT.address}</p>
              <p className="text-[11px] lg:text-xs font-bold text-[#1976d2] leading-tight">{copy.phonePrefix} {STORE_CONTACT.phone}</p>
            </div>
          </div>
        </header>
      )}

      {showAlertBanner && alertBannerText && alertBannerText.trim() !== '' && (
        <div className="relative z-20 max-w-[1880px] w-full mx-auto px-3 xl:px-5 pt-1.5">
          <div className="bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 text-[#081d33] border-2 border-amber-500 rounded-xl px-4 py-1.5 shadow-md flex items-center justify-center gap-2 text-center">
            <span className="text-base leading-none">⚡</span>
            <p className="text-sm lg:text-base font-black tracking-wide uppercase">
              {alertBannerText}
            </p>
          </div>
        </div>
      )}

      <main
        style={{ fontSize: `${computedAutoScale}rem` }}
        className="relative z-10 flex-1 max-w-[1880px] w-full mx-auto px-2.5 xl:px-4 pt-1 pb-7"
      >
        {isLoading ? (
          <div className="h-[65vh] flex items-center justify-center text-[#1565c0] font-bold text-base">{copy.loading}</div>
        ) : visibleSections.length === 0 && !showStoreCard ? (
          <div className="h-[65vh] flex flex-col items-center justify-center text-[#355c7d] gap-1">
            <p className="text-base font-bold">{copy.empty}</p>
            <p className="text-xs text-[#5c7d99]">Πάτησε <strong>E</strong> για να ανοίξεις το panel.</p>
          </div>
        ) : (
          <div ref={menuGridRef} className={showStoreCard ? 'grid grid-cols-12 gap-2.5 xl:gap-3 items-start' : ''}>
            <div className={showStoreCard ? `col-span-9 ${gridColumnsClass} gap-2.5 xl:gap-3 space-y-1.5` : `${gridColumnsClass} gap-2.5 xl:gap-3 space-y-1.5`}>
              {visibleSections.map((group) => (
                <section key={group.key} className="break-inside-avoid bg-white/95 backdrop-blur-xs rounded-xl border border-[#90caf9]/70 shadow-[0_4px_14px_rgba(13,59,102,0.06)] overflow-hidden">
                  {showCategoryTitles && (
                    <div className="bg-[#f0f8ff] border-b border-[#1e88e5]/70 px-2.5 py-0.5">
                      <h2 className="text-[0.76em] font-black uppercase tracking-wider text-[#0f4c81]">{group.title}</h2>
                    </div>
                  )}
                  <div className="divide-y divide-[#eaf4fc]">
                    {group.items.map((item) => {
                      const f = getItemFields(item);
                      return (
                        <div
                          key={item.id}
                          className={`py-0.5 px-2 flex items-center justify-between gap-2 transition-colors ${
                            !f.isAvailable ? 'opacity-45 bg-slate-50' : 'hover:bg-[#f4faff]'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            {f.badge !== 'NONE' && (
                              <div className="leading-none">{renderTopBadgeTag(f.badge)}</div>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="text-[0.92em] font-black text-[#0c2d48] leading-[1.15]">
                                {f.title}
                              </h3>
                              {!f.isAvailable && (
                                <span className="text-[10px] font-black uppercase px-1.5 py-0.2 rounded bg-red-100 text-red-700 border border-red-200">
                                  {copy.soldOutLabel}
                                </span>
                              )}
                            </div>
                            {showDescriptions && f.desc && (
                              <p className="text-[0.66em] font-bold text-[#133b5c] leading-[1.12] mt-0.5">
                                {f.desc}
                              </p>
                            )}
                          </div>
                          <div className="shrink-0 text-right flex items-center gap-1.5">
                            {f.strikePrice !== null && (
                              <span className="text-[0.78em] font-bold line-through text-slate-400 whitespace-nowrap">{f.strikePrice} DKK</span>
                            )}
                            <span className="text-[0.92em] font-black text-[#1565c0] whitespace-nowrap">{f.price} DKK</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>

            {showStoreCard && (
              <aside className="col-span-3 bg-gradient-to-br from-[#0f4c81] via-[#1565c0] to-[#1e88e5] text-white rounded-xl p-3 shadow-[0_8px_22px_rgba(21,101,192,0.2)] border border-white/40 flex flex-col gap-2.5">
                <div>
                  <div className="border-b border-white/25 pb-1 mb-1">
                    <h2 className="text-xs lg:text-sm font-black uppercase tracking-wider text-white">{copy.hoursCardTitle}</h2>
                  </div>
                  <ul className="space-y-0.5 text-xs lg:text-sm">
                    {formattedHoursRows.map((row) => (
                      <li
                        key={row.id}
                        className={`flex items-center justify-between gap-2 border-b border-white/10 last:border-b-0 py-0.5 px-1.5 rounded ${
                          row.isToday ? 'bg-white/15 font-black text-white' : 'font-semibold text-sky-100'
                        }`}
                      >
                        <span className={row.isToday ? 'font-black text-white' : 'text-sky-100'}>{row.dayLabel}</span>
                        <span className={`whitespace-nowrap ${row.isToday ? 'font-black text-amber-200' : row.isClosed ? 'font-extrabold text-amber-200' : 'font-bold text-white'}`}>
                          {row.timeLabel}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white text-[#0c2d48] rounded-xl p-2 flex flex-col items-center justify-center text-center shadow-md">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#1565c0] mb-1">{copy.qrTitle}</span>
                  <div className="bg-white p-1 rounded-lg border border-[#bbdefb]">
                    <img src={qrImageUrl} alt={copy.qrTitle} className="w-24 h-24 lg:w-28 lg:h-28 object-contain" />
                  </div>
                  <p className="text-[11px] font-bold text-[#0c2d48] mt-1 leading-tight">{copy.qrSubtitle}</p>
                  <span className="text-[10px] font-semibold text-[#4a6b88] mt-0.5">{STORE_CONTACT.orderUrl}</span>
                </div>
              </aside>
            )}
          </div>
        )}

        {showcasePhotos.map((photo) => {
          const fallbackBox = getDefaultPhotoBox(photo.size);
          const currentW = photo.widthPx ?? fallbackBox.w;
          const currentH = photo.heightPx ?? fallbackBox.h;
          const isTinyCard = currentH < 145 || currentW < 170;
          const showAdaptiveCaption = photo.showCaption && !isTinyCard;
          const captionFontClass =
            currentW < 230 ? 'text-[9px] leading-none' : 'text-[11px] lg:text-xs leading-tight';

          return (
            <div
              key={photo.id}
              onPointerDown={(e) => {
                if (!dragModeEnabled) return;
                e.stopPropagation();
                setInteraction({ type: 'move', photoId: photo.id });
              }}
              style={{
                left: `${photo.xPercent}%`,
                top: `${photo.yPercent}%`,
                width: `${currentW}px`,
                height: `${currentH}px`,
              }}
              className={`fixed z-40 rounded-2xl overflow-hidden bg-white/75 backdrop-blur-md border border-white/90 shadow-[0_12px_28px_rgba(13,59,102,0.16)] flex flex-col p-1 transition-shadow ${
                dragModeEnabled
                  ? 'border-amber-400 cursor-grab active:cursor-grabbing ring-4 ring-amber-400/30'
                  : 'pointer-events-none'
              }`}
            >
              <div className="relative flex-1 min-h-0 w-full rounded-xl overflow-hidden bg-white/60">
                <img src={photo.imageUrl} alt={photo.label} draggable={false} className="w-full h-full object-contain" />
              </div>

              {showAdaptiveCaption && (
                <div className="bg-white/85 backdrop-blur-xs mt-1 px-2 py-1 rounded-lg border border-white/80 flex items-center justify-between gap-1.5 shrink-0">
                  <span className={`font-black text-[#0d3b66] break-words ${captionFontClass}`}>{photo.label}</span>
                  {typeof photo.price === 'number' && photo.price > 0 && (
                    <span className={`font-black text-[#1565c0] whitespace-nowrap shrink-0 ${captionFontClass}`}>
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
                    setInteraction({
                      type: 'resize',
                      photoId: photo.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      startWidth: currentW,
                      startHeight: currentH,
                    });
                  }}
                  className="absolute bottom-1 right-1 w-5 h-5 rounded-md bg-amber-400 text-[#081d33] font-black text-[11px] flex items-center justify-center shadow cursor-nwse-resize hover:bg-amber-300"
                >
                  ↘
                </button>
              )}
            </div>
          );
        })}
      </main>

      {showBottomBar && (
        <footer className="relative z-10 bg-gradient-to-r from-[#0d3b66] via-[#1565c0] to-[#1976d2] text-white border-t border-sky-200/30 px-4 xl:px-7 py-1 shadow-[0_-4px_16px_rgba(13,59,102,0.14)]">
          <div className="max-w-[1880px] mx-auto flex flex-row items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-block w-2 h-2 rounded-full bg-sky-200 shrink-0" />
              <p className="font-semibold text-sky-50 truncate transition-all duration-500">{currentTickerMessage}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {showWeatherCycle && activeWeatherPill && (
                <div className="bg-white/15 border border-white/25 rounded-full px-3 py-0.5 text-[11px] font-extrabold text-amber-200 whitespace-nowrap transition-all duration-500">
                  🌡️ {activeWeatherPill}
                </div>
              )}

              <div className="flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-3 py-0.5 text-[11px] font-bold text-sky-100 whitespace-nowrap">
                <span>{copy.hoursLabel}:</span>
                <span className="text-white font-extrabold">{displayTodayHours}</span>
              </div>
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
