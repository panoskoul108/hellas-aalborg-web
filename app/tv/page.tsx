'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import * as Sentry from '@sentry/nextjs';
import { supabase } from '../supabase';
import { translateCategory, translateDay } from '../utils/orderTranslations';
import TvEditorPanel from './TvEditorPanel';
import TvShowcaseCard from './TvShowcaseCard';
import TvStoreSidebar from './TvStoreSidebar';
import TvCarouselView, { TvCarouselSlide } from './TvCarouselView';
import TvBottomVerticalLoop from './TvBottomVerticalLoop';
import TvPhotoGridView, { TvPhotoGridItem, resolveItemImageUrl } from './TvPhotoGridView';
import { useTvWeatherAndWakeLock } from './useTvWeatherAndWakeLock';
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
  TvThemeMode,
  TvLayoutStyle,
  TvBottomStripMode,
  TvShowcasePhoto,
  TvItemOverride,
  TvCustomCategoryItem,
  TvSavedLayout,
  CategoryTranslationRow,
  readLocalTvDraft,
  writeLocalTvDraft,
  clearLocalTvDraft,
  getItemDisplayFields,
  resolveIsNightMode,
} from './tvTypes';

const SMILEY_URL = 'https://www.findsmiley.dk/app/1579343';

type WidgetKey = 'carousel' | 'hours' | 'qrTakeaway' | 'qrSmiley';

interface WidgetBoxLayout {
  xPercent: number;
  yPercent: number;
  widthPx: number;
  heightPx: number;
}

type WidgetLayoutsMap = Record<WidgetKey, WidgetBoxLayout>;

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
  | { type: 'move_widget'; widgetKey: WidgetKey }
  | {
      type: 'resize_widget';
      widgetKey: WidgetKey;
      startX: number;
      startY: number;
      startWidth: number;
      startHeight: number;
    }
  | null;

type ExtendedTvLayoutStyle = TvLayoutStyle | 'split_carousel';

const DEFAULT_WIDGET_LAYOUTS: WidgetLayoutsMap = {
  carousel: { xPercent: 2, yPercent: 4, widthPx: 440, heightPx: 540 },
  hours: { xPercent: 76, yPercent: 3, widthPx: 310, heightPx: 265 },
  qrTakeaway: { xPercent: 76, yPercent: 42, widthPx: 310, heightPx: 225 },
  qrSmiley: { xPercent: 76, yPercent: 75, widthPx: 310, heightPx: 115 },
};

function normalizeWidgetLayouts(raw: any): WidgetLayoutsMap {
  const base = DEFAULT_WIDGET_LAYOUTS;
  if (!raw || typeof raw !== 'object') {
    return {
      carousel: { ...base.carousel },
      hours: { ...base.hours },
      qrTakeaway: { ...base.qrTakeaway },
      qrSmiley: { ...base.qrSmiley },
    };
  }
  const pick = (k: WidgetKey) => {
    const item = raw[k];
    if (!item || typeof item !== 'object') return { ...base[k] };
    return {
      xPercent: typeof item.xPercent === 'number' ? item.xPercent : base[k].xPercent,
      yPercent: typeof item.yPercent === 'number' ? item.yPercent : base[k].yPercent,
      widthPx: typeof item.widthPx === 'number' ? item.widthPx : base[k].widthPx,
      heightPx: typeof item.heightPx === 'number' ? item.heightPx : base[k].heightPx,
    };
  };
  return {
    carousel: pick('carousel'),
    hours: pick('hours'),
    qrTakeaway: pick('qrTakeaway'),
    qrSmiley: pick('qrSmiley'),
  };
}

function parseTvParam(rawTv: string | null): TvKey {
  if (rawTv === '2') return '2';
  if (rawTv === '3') return '3';
  return '1';
}

function isExtraChargeCategoryKey(categoryKey: string): boolean {
  const upper = categoryKey.toUpperCase().trim();
  return (
    upper.includes('EXTRA') ||
    upper.includes('EKSTRA') ||
    upper.includes('TILKØB') ||
    upper.includes('ADDON') ||
    upper.includes('ADD-ON')
  );
}

function renderTopBadgeTag(badge: TvBadgeType, isNightMode: boolean) {
  if (badge === 'NONE') return null;

  if (badge === 'BESTSELLER') {
    return (
      <span
        className={`inline-flex items-center gap-1 text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wider ${
          isNightMode ? 'text-amber-300' : 'text-[#8a5a00]'
        }`}
      >
        <span>⭐</span>
        <span>Bestseller</span>
      </span>
    );
  }

  if (badge === 'NEW') {
    return (
      <span
        className={`inline-flex items-center gap-1 text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wider ${
          isNightMode ? 'text-emerald-300' : 'text-[#0f6b52]'
        }`}
      >
        <span>✨</span>
        <span>New</span>
      </span>
    );
  }

  if (badge === 'VEGETARIAN') {
    return (
      <span
        className={`inline-flex items-center gap-1 text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wider ${
          isNightMode ? 'text-lime-300' : 'text-[#2e7d32]'
        }`}
      >
        <span>🌱</span>
        <span>Vegetarian</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wider ${
        isNightMode ? 'text-sky-300' : 'text-[#1565c0]'
      }`}
    >
      <span>🔥</span>
      <span>Popular</span>
    </span>
  );
}

function TvMenuBoardInner() {
  const searchParams = useSearchParams();
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const menuGridRef = useRef<HTMLDivElement | null>(null);

  const initialTv = parseTvParam(searchParams.get('tv'));
  const paramLang = searchParams.get('lang');
  const initialLang: LangKey =
    paramLang === 'en' || paramLang === 'el' ? paramLang : DEFAULT_TV_LAYOUTS[initialTv].lang;

  const [tvScreen, setTvScreen] = useState<TvKey>(initialTv);
  const tvScreenRef = useRef<TvKey>(initialTv);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, CategoryTranslationRow>>({});
  const [storeHours, setStoreHours] = useState<any[]>([]);
  const [todayHoursText, setTodayHoursText] = useState<string>('');
  const [carouselIdx, setCarouselIdx] = useState<number>(0);
  const [logoError, setLogoError] = useState<boolean>(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const hasUnsavedRef = useRef<boolean>(false);
  const isSyncingRef = useRef<boolean>(false);
  const publishedLayoutRef = useRef<TvSavedLayout | null>(null);
  const loadedTvRef = useRef<TvKey | null>(null);
  const [lastSync, setLastSync] = useState('');

  const [editorOpen, setEditorOpen] = useState<boolean>(searchParams.get('edit') === '1');
  const [selectedCategoryForItems, setSelectedCategoryForItems] = useState<string>('');
  const [selectedProductIdForEdit, setSelectedProductIdForEdit] = useState<string>('');
  const [dragModeEnabled, setDragModeEnabled] = useState<boolean>(false);
  const [interaction, setInteraction] = useState<ActivePointerInteraction>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [computedAutoScale, setComputedAutoScale] = useState<number>(1);

  const [activeCategories, setActiveCategories] = useState<string[]>(DEFAULT_TV_LAYOUTS[initialTv].categories);
  const [tvOnlyCategories, setTvOnlyCategories] = useState<string[]>(DEFAULT_TV_LAYOUTS[initialTv].tvOnlyCategories || []);
  const [tvCustomItems, setTvCustomItems] = useState<Record<string, TvCustomCategoryItem[]>>(
    DEFAULT_TV_LAYOUTS[initialTv].tvCustomItems || {}
  );
  const [categoryOrderByCat, setCategoryOrderByCat] = useState<Record<string, Array<string | number>>>({});
  const [itemOverrides, setItemOverrides] = useState<Record<string, TvItemOverride>>({});
  const [showcasePhotos, setShowcasePhotos] = useState<TvShowcasePhoto[]>([]);
  const [widgetLayouts, setWidgetLayouts] = useState<WidgetLayoutsMap>(() =>
    normalizeWidgetLayouts(null)
  );
  const [lang, setLang] = useState<LangKey>(initialLang);
  const [fontScalePercent, setFontScalePercent] = useState<number>(DEFAULT_TV_LAYOUTS[initialTv].fontScalePercent);
  const [autoFit, setAutoFit] = useState<boolean>(false);
  const [themeMode, setThemeMode] = useState<TvThemeMode>(DEFAULT_TV_LAYOUTS[initialTv].themeMode || 'day');
  const [layoutStyle, setLayoutStyle] = useState<ExtendedTvLayoutStyle>(
    initialTv === '3'
      ? 'split_carousel'
      : DEFAULT_TV_LAYOUTS[initialTv].layoutStyle || 'list'
  );
  const [bottomStripMode, setBottomStripMode] = useState<TvBottomStripMode>(
    DEFAULT_TV_LAYOUTS[initialTv].bottomStripMode || 'cards'
  );
  const [carouselIntervalSec, setCarouselIntervalSec] = useState<number>(DEFAULT_TV_LAYOUTS[initialTv].carouselIntervalSec || 6);
  const [columnsCount, setColumnsCount] = useState<1 | 2 | 3>(DEFAULT_TV_LAYOUTS[initialTv].columnsCount);
  const [showHeader, setShowHeader] = useState<boolean>(DEFAULT_TV_LAYOUTS[initialTv].showHeader);
  const [showCategoryTitles, setShowCategoryTitles] = useState<boolean>(DEFAULT_TV_LAYOUTS[initialTv].showCategoryTitles);
  const [showDescriptions, setShowDescriptions] = useState<boolean>(DEFAULT_TV_LAYOUTS[initialTv].showDescriptions);
  const [showStoreCard, setShowStoreCard] = useState<boolean>(
    initialTv === '3' ? true : DEFAULT_TV_LAYOUTS[initialTv].showStoreCard
  );
  const [showBottomBar, setShowBottomBar] = useState<boolean>(DEFAULT_TV_LAYOUTS[initialTv].showBottomBar);
  const [showWeatherCycle, setShowWeatherCycle] = useState<boolean>(tvScreen === '2');
  const [alertBannerText, setAlertBannerText] = useState<string>('');
  const [showAlertBanner, setShowAlertBanner] = useState<boolean>(false);

  const { activeWeatherPill } = useTvWeatherAndWakeLock(lang);

  useEffect(() => {
    tvScreenRef.current = tvScreen;
  }, [tvScreen]);

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      console.error('[TV_WINDOW_ERROR]', event.message, event.filename, event.lineno);
      const errToCapture = event.error instanceof Error ? event.error : new Error(event.message || 'TV window error');
      Sentry.captureException(errToCapture, {
        tags: { area: 'tv', tvScreen: tvScreenRef.current },
        extra: { filename: event.filename, lineno: event.lineno },
      });
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      console.error('[TV_UNHANDLED_REJECTION]', event.reason);
      const errToCapture =
        event.reason instanceof Error
          ? event.reason
          : new Error(typeof event.reason === 'string' ? event.reason : 'TV unhandled rejection');
      Sentry.captureException(errToCapture, {
        tags: { area: 'tv', tvScreen: tvScreenRef.current, kind: 'unhandled_rejection' },
      });
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  const isNightMode = useMemo(() => {
    void nowTick;
    return resolveIsNightMode(themeMode, new Date());
  }, [themeMode, nowTick]);

  const setDirtyFlag = useCallback((val: boolean) => {
    hasUnsavedRef.current = val;
    setHasUnsavedChanges(val);
  }, []);

  const notify = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage((curr) => (curr === msg ? '' : curr)), 3500);
  }, []);

  const applyLayoutObject = useCallback(
    (tv: TvKey, parsed?: Partial<TvSavedLayout> | null, overrideLang?: LangKey) => {
      const f = DEFAULT_TV_LAYOUTS[tv];
      setActiveCategories(
        Array.isArray(parsed?.categories) && parsed!.categories!.length > 0
          ? parsed!.categories!
          : f.categories
      );
      setTvOnlyCategories(
        Array.isArray(parsed?.tvOnlyCategories) ? parsed!.tvOnlyCategories! : f.tvOnlyCategories || []
      );
      setTvCustomItems(
        parsed?.tvCustomItems && typeof parsed.tvCustomItems === 'object'
          ? parsed.tvCustomItems
          : f.tvCustomItems || {}
      );
      setCategoryOrderByCat(
        parsed?.categoryOrderByCat && typeof parsed.categoryOrderByCat === 'object'
          ? parsed.categoryOrderByCat
          : {}
      );
      setItemOverrides(
        parsed?.itemOverrides && typeof parsed.itemOverrides === 'object' ? parsed.itemOverrides : {}
      );
      setShowcasePhotos(
        Array.isArray(parsed?.showcasePhotos)
          ? parsed.showcasePhotos.map((ph: any) => ({
              ...ph,
              showCaption: typeof ph?.showCaption === 'boolean' ? ph.showCaption : true,
            }))
          : []
      );
      setWidgetLayouts(normalizeWidgetLayouts((parsed as any)?.widgetLayouts));
      setLang(overrideLang || parsed?.lang || f.lang);
      setFontScalePercent(
        typeof parsed?.fontScalePercent === 'number' ? parsed.fontScalePercent : f.fontScalePercent
      );
      setAutoFit(Boolean(parsed?.autoFit));
      setThemeMode(
        parsed?.themeMode === 'day' || parsed?.themeMode === 'night' || parsed?.themeMode === 'auto_22'
          ? parsed.themeMode
          : f.themeMode || 'day'
      );
      const rawStyle = (parsed?.layoutStyle as ExtendedTvLayoutStyle | undefined) || f.layoutStyle || 'list';
      setLayoutStyle(
        rawStyle === 'list' ||
          rawStyle === 'photo_grid' ||
          rawStyle === 'carousel' ||
          rawStyle === 'split_carousel'
          ? rawStyle
          : tv === '3'
          ? 'split_carousel'
          : 'list'
      );
      setBottomStripMode(
        parsed?.bottomStripMode === 'cards' ||
          parsed?.bottomStripMode === 'vertical_loop' ||
          parsed?.bottomStripMode === 'off'
          ? parsed.bottomStripMode
          : f.bottomStripMode || 'cards'
      );
      setCarouselIntervalSec(
        typeof parsed?.carouselIntervalSec === 'number' && parsed.carouselIntervalSec >= 2
          ? parsed.carouselIntervalSec
          : f.carouselIntervalSec || 6
      );
      setColumnsCount(
        parsed?.columnsCount === 1 || parsed?.columnsCount === 2 || parsed?.columnsCount === 3
          ? parsed.columnsCount
          : f.columnsCount
      );
      setShowHeader(typeof parsed?.showHeader === 'boolean' ? parsed.showHeader : f.showHeader);
      setShowCategoryTitles(
        typeof parsed?.showCategoryTitles === 'boolean' ? parsed.showCategoryTitles : f.showCategoryTitles
      );
      setShowDescriptions(
        typeof parsed?.showDescriptions === 'boolean' ? parsed.showDescriptions : f.showDescriptions
      );
      setShowStoreCard(
        typeof parsed?.showStoreCard === 'boolean'
          ? parsed.showStoreCard
          : tv === '3'
          ? true
          : f.showStoreCard
      );
      setShowBottomBar(
        typeof parsed?.showBottomBar === 'boolean' ? parsed.showBottomBar : f.showBottomBar
      );
      setShowWeatherCycle(tv === '2' ? true : Boolean(parsed?.showWeatherCycle));
      setAlertBannerText(typeof parsed?.alertBannerText === 'string' ? parsed.alertBannerText : '');
      setShowAlertBanner(Boolean(parsed?.showAlertBanner));
    },
    []
  );

  const getCurrentPayload = useCallback(
    (): TvSavedLayout =>
      ({
        categories: activeCategories,
        tvOnlyCategories,
        tvCustomItems,
        categoryOrderByCat,
        itemOverrides,
        showcasePhotos,
        widgetLayouts,
        lang,
        fontScalePercent,
        autoFit,
        themeMode,
        layoutStyle,
        bottomStripMode,
        carouselIntervalSec,
        columnsCount,
        showHeader,
        showCategoryTitles,
        showDescriptions,
        showStoreCard,
        showBottomBar,
        showWeatherCycle,
        alertBannerText,
        showAlertBanner,
      }) as unknown as TvSavedLayout,
    [
      activeCategories,
      tvOnlyCategories,
      tvCustomItems,
      categoryOrderByCat,
      itemOverrides,
      showcasePhotos,
      widgetLayouts,
      lang,
      fontScalePercent,
      autoFit,
      themeMode,
      layoutStyle,
      bottomStripMode,
      carouselIntervalSec,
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

  const persistToSupabaseNow = useCallback(
    async (payloadToSave: TvSavedLayout, tvToSave: TvKey, successNote?: string) => {
      setIsSavingCloud(true);
      try {
        const { data: existingRow } = await supabase
          .from('store_settings')
          .select('tv_layouts')
          .eq('id', 1)
          .maybeSingle();
        const mergedLayouts = {
          ...(existingRow?.tv_layouts && typeof existingRow.tv_layouts === 'object'
            ? existingRow.tv_layouts
            : {}),
          [tvToSave]: payloadToSave,
        };

        const { error } = await supabase
          .from('store_settings')
          .update({ tv_layouts: mergedLayouts })
          .eq('id', 1);
        if (error) {
          alert('⚠️ Δεν δημοσιεύτηκε στη Supabase: ' + error.message);
          return;
        }
        publishedLayoutRef.current = payloadToSave;
        clearLocalTvDraft(tvToSave);
        setDirtyFlag(false);
        notify(successNote || `Δημοσιεύτηκε επιτυχώς για TV ${tvToSave}!`);
      } catch (err: any) {
        alert('⚠️ Δεν δημοσιεύτηκε: ' + (err?.message || ''));
      } finally {
        setIsSavingCloud(false);
      }
    },
    [notify, setDirtyFlag]
  );

  const updateLayoutPatch = useCallback(
    (patch: Partial<TvSavedLayout>, _saveImmediately = false) => {
      void _saveImmediately;
      if (patch.categories) setActiveCategories(patch.categories);
      if (patch.tvOnlyCategories) setTvOnlyCategories(patch.tvOnlyCategories);
      if (patch.tvCustomItems) setTvCustomItems(patch.tvCustomItems);
      if (patch.categoryOrderByCat) setCategoryOrderByCat(patch.categoryOrderByCat);
      if (patch.itemOverrides) setItemOverrides(patch.itemOverrides);
      if (patch.showcasePhotos) {
        setShowcasePhotos(
          patch.showcasePhotos.map((ph) => ({
            ...ph,
            showCaption: typeof ph.showCaption === 'boolean' ? ph.showCaption : true,
          }))
        );
      }
      if ((patch as any).widgetLayouts) {
        setWidgetLayouts(normalizeWidgetLayouts((patch as any).widgetLayouts));
      }
      if (patch.lang) setLang(patch.lang);
      if (typeof patch.fontScalePercent === 'number') setFontScalePercent(patch.fontScalePercent);
      if (typeof patch.autoFit === 'boolean') setAutoFit(patch.autoFit);
      if (patch.themeMode) setThemeMode(patch.themeMode);
      if (patch.layoutStyle) setLayoutStyle(patch.layoutStyle as ExtendedTvLayoutStyle);
      if (patch.bottomStripMode) setBottomStripMode(patch.bottomStripMode);
      if (typeof patch.carouselIntervalSec === 'number') setCarouselIntervalSec(patch.carouselIntervalSec);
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
      notify('Preview ενημερώθηκε (μη δημοσιευμένο)');
    },
    [getCurrentPayload, tvScreen, setDirtyFlag, notify]
  );

  const loadLayoutForTv = useCallback(
    async (tv: TvKey, overrideLang?: LangKey) => {
      if (hasUnsavedRef.current) return;

      const localDraft = readLocalTvDraft(tv);

      try {
        const { data, error } = await supabase
          .from('store_settings')
          .select('tv_layouts')
          .eq('id', 1)
          .maybeSingle();

        if (!error && data?.tv_layouts && data.tv_layouts[tv]) {
          const cloudLayout = data.tv_layouts[tv] as Partial<TvSavedLayout>;
          const resolvedLayoutStyle: ExtendedTvLayoutStyle =
            (cloudLayout.layoutStyle as ExtendedTvLayoutStyle | undefined) ||
            (tv === '3' ? 'split_carousel' : DEFAULT_TV_LAYOUTS[tv].layoutStyle || 'list');

          const merged = {
            ...DEFAULT_TV_LAYOUTS[tv],
            ...cloudLayout,
            layoutStyle: resolvedLayoutStyle,
            categories:
              Array.isArray(cloudLayout.categories) && cloudLayout.categories.length > 0
                ? cloudLayout.categories
                : DEFAULT_TV_LAYOUTS[tv].categories,
            showBottomBar:
              typeof cloudLayout.showBottomBar === 'boolean'
                ? cloudLayout.showBottomBar
                : DEFAULT_TV_LAYOUTS[tv].showBottomBar,
            showWeatherCycle:
              tv === '2' ? true : Boolean(cloudLayout.showWeatherCycle),
          } as unknown as TvSavedLayout;
          publishedLayoutRef.current = merged;

          if (localDraft) {
            applyLayoutObject(tv, localDraft, overrideLang);
            setDirtyFlag(true);
          } else {
            applyLayoutObject(tv, merged, overrideLang);
            setDirtyFlag(false);
          }
          return;
        }
      } catch {
        // Fallback στο τοπικό draft ή defaults
      }

      const fallbackPublished = {
        ...DEFAULT_TV_LAYOUTS[tv],
        layoutStyle: (tv === '3'
          ? 'split_carousel'
          : DEFAULT_TV_LAYOUTS[tv].layoutStyle || 'list') as ExtendedTvLayoutStyle,
        showWeatherCycle: tv === '2',
      } as unknown as TvSavedLayout;
      publishedLayoutRef.current = fallbackPublished;

      if (localDraft) {
        applyLayoutObject(tv, localDraft, overrideLang);
        setDirtyFlag(true);
      } else {
        applyLayoutObject(tv, fallbackPublished, overrideLang);
        setDirtyFlag(false);
      }
    },
    [applyLayoutObject, setDirtyFlag]
  );

  const publishLayoutToSupabase = async () => {
    await persistToSupabaseNow(getCurrentPayload(), tvScreen);
  };

  const discardPreviewChanges = () => {
    const base =
      publishedLayoutRef.current ||
      ({
        ...DEFAULT_TV_LAYOUTS[tvScreen],
        layoutStyle: (tvScreen === '3'
          ? 'split_carousel'
          : DEFAULT_TV_LAYOUTS[tvScreen].layoutStyle || 'list') as ExtendedTvLayoutStyle,
        showWeatherCycle: tvScreen === '2',
      } as unknown as TvSavedLayout);
    clearLocalTvDraft(tvScreen);
    applyLayoutObject(tvScreen, base);
    setDirtyFlag(false);
    notify('Απορρίφθηκαν οι αλλαγές preview');
  };

  useEffect(() => {
    const nextTv = parseTvParam(searchParams.get('tv'));
    const nextLangParam = searchParams.get('lang');
    const nextLang: LangKey | undefined =
      nextLangParam === 'da' || nextLangParam === 'en' || nextLangParam === 'el'
        ? nextLangParam
        : undefined;

    if (loadedTvRef.current !== nextTv) {
      loadedTvRef.current = nextTv;
      setTvScreen(nextTv);
      setDirtyFlag(false);
      void loadLayoutForTv(nextTv, nextLang);
    } else if (nextLang) {
      setLang(nextLang);
    }
    if (searchParams.get('edit') === '1') setEditorOpen(true);
  }, [searchParams, loadLayoutForTv, setDirtyFlag]);

  const fetchMenu = useCallback(async () => {
    if (isSyncingRef.current) return;
    isSyncingRef.current = true;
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
        setLastSync(
          new Date().toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' })
        );
      }
    } catch (err) {
      console.error('[TV_FETCH_MENU_ERROR]', err);
      Sentry.captureException(err, {
        tags: { area: 'tv', tvScreen: tvScreenRef.current, step: 'fetch_menu' },
      });
    } finally {
      isSyncingRef.current = false;
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const runSync = async () => {
      if (!active) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      await fetchMenu();
      if (!active) return;
      if (!hasUnsavedRef.current) await loadLayoutForTv(tvScreen);
    };

    void runSync();

    const interval = setInterval(() => {
      void runSync();
    }, 30000);

    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        void runSync();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      active = false;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [fetchMenu, loadLayoutForTv, tvScreen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')
      )
        return;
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
    activeCategories.forEach((ac) => {
      const cat = ac.toUpperCase().trim();
      if (cat) set.add(cat);
    });
    tvOnlyCategories.forEach((tc) => {
      const cat = tc.toUpperCase().trim();
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [menuItems, categoryMap, activeCategories, tvOnlyCategories]);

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
    return [...rawItems].sort(
      (a, b) => (orderMap.get(String(a.id)) ?? 9999) - (orderMap.get(String(b.id)) ?? 9999)
    );
  }, [menuItems, selectedCategoryForItems, categoryOrderByCat]);

  const customItemsInSelectedCategory = useMemo(() => {
    if (!selectedCategoryForItems) return [];
    const normalized = selectedCategoryForItems.toUpperCase().trim();
    return tvCustomItems[normalized] || [];
  }, [tvCustomItems, selectedCategoryForItems]);

  useEffect(() => {
    if (itemsInSelectedCategory.length > 0) {
      const exists = itemsInSelectedCategory.some(
        (it) => String(it.id) === String(selectedProductIdForEdit)
      );
      if (!exists) setSelectedProductIdForEdit(String(itemsInSelectedCategory[0].id));
    } else {
      setSelectedProductIdForEdit('');
    }
  }, [itemsInSelectedCategory, selectedProductIdForEdit]);

  const getItemFields = useCallback(
    (item: any) => getItemDisplayFields(item, lang, itemOverrides),
    [lang, itemOverrides]
  );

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

  const createTvOnlyCategory = (rawName: string) => {
    const normalized = rawName.toUpperCase().trim();
    if (!normalized) return;
    const nextTvOnly = tvOnlyCategories.some(
      (c) => c.toUpperCase().trim() === normalized
    )
      ? tvOnlyCategories
      : [...tvOnlyCategories, normalized];

    const nextActive = activeCategories.some(
      (c) => c.toUpperCase().trim() === normalized
    )
      ? activeCategories
      : [...activeCategories, normalized];

    setSelectedCategoryForItems(normalized);
    updateLayoutPatch({
      tvOnlyCategories: nextTvOnly,
      categories: nextActive,
    });
  };

  const removeCategoryFromScreen = (catUpper: string) => {
    const normalized = catUpper.toUpperCase().trim();
    updateLayoutPatch({
      categories: activeCategories.filter((c) => c.toUpperCase().trim() !== normalized),
    });
  };

  const addCustomItemToCategory = (
    cat: string,
    item: Omit<TvCustomCategoryItem, 'id'>
  ) => {
    const normalized = cat.toUpperCase().trim();
    if (!normalized) return;
    const created: TvCustomCategoryItem = {
      id: `tv_item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ...item,
    };
    const nextMap = {
      ...tvCustomItems,
      [normalized]: [...(tvCustomItems[normalized] || []), created],
    };
    updateLayoutPatch({ tvCustomItems: nextMap });
  };

  const updateCustomItemInCategory = (
    cat: string,
    itemId: string,
    patch: Partial<TvCustomCategoryItem>
  ) => {
    const normalized = cat.toUpperCase().trim();
    const nextMap = {
      ...tvCustomItems,
      [normalized]: (tvCustomItems[normalized] || []).map((it) =>
        it.id === itemId ? { ...it, ...patch } : it
      ),
    };
    updateLayoutPatch({ tvCustomItems: nextMap });
  };

  const removeCustomItemFromCategory = (cat: string, itemId: string) => {
    const normalized = cat.toUpperCase().trim();
    const nextMap = {
      ...tvCustomItems,
      [normalized]: (tvCustomItems[normalized] || []).filter((it) => it.id !== itemId),
    };
    updateLayoutPatch({ tvCustomItems: nextMap });
  };

  const moveItemInCategory = (itemIndex: number, dir: -1 | 1) => {
    if (!selectedCategoryForItems) return;
    const normalized = selectedCategoryForItems.toUpperCase().trim();
    const target = itemIndex + dir;
    if (target < 0 || target >= itemsInSelectedCategory.length) return;
    const copy = [...itemsInSelectedCategory];
    const [moved] = copy.splice(itemIndex, 1);
    copy.splice(target, 0, moved);
    updateLayoutPatch({
      categoryOrderByCat: { ...categoryOrderByCat, [normalized]: copy.map((it) => it.id) },
    });
  };

  const updateSingleItemOverride = (itemId: string | number, patch: TvItemOverride) => {
    const key = String(itemId);
    updateLayoutPatch({
      itemOverrides: { ...itemOverrides, [key]: { ...(itemOverrides[key] || {}), ...patch } },
    });
  };

  const clearSingleItemOverride = (itemId: string | number) => {
    const key = String(itemId);
    const next = { ...itemOverrides };
    delete next[key];
    updateLayoutPatch({ itemOverrides: next });
    notify('Επαναφορά προϊόντος στις αρχικές τιμές (Preview)');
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
    if (layoutStyle === 'list' && bottomStripMode === 'cards') {
      setDragModeEnabled(true);
    }
    updateLayoutPatch({ showcasePhotos: [...showcasePhotos, newCard] });
    notify(
      layoutStyle === 'carousel' || layoutStyle === 'split_carousel'
        ? 'Προστέθηκε στο Carousel (Preview)!'
        : 'Προστέθηκε κάρτα (Preview)!'
    );
  };

  const addStandalonePhoto = (photo: Omit<TvShowcasePhoto, 'id'>) => {
    const newCard: TvShowcasePhoto = {
      id: `photo_custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ...photo,
      showCaption: typeof photo.showCaption === 'boolean' ? photo.showCaption : true,
    };
    updateLayoutPatch({ showcasePhotos: [...showcasePhotos, newCard] });
    notify('Προστέθηκε εικόνα στην TV (Preview)!');
  };

  const updateShowcasePhoto = (photoId: string, patch: Partial<TvShowcasePhoto>) => {
    updateLayoutPatch({
      showcasePhotos: showcasePhotos.map((p) => (p.id === photoId ? { ...p, ...patch } : p)),
    });
  };

  const removeShowcasePhoto = (photoId: string) => {
    updateLayoutPatch({ showcasePhotos: showcasePhotos.filter((p) => p.id !== photoId) });
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interaction) return;

    if (interaction.type === 'move' && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const clampedX = Math.max(
        0,
        Math.min(88, Math.round(((e.clientX - rect.left) / rect.width) * 100))
      );
      const clampedY = Math.max(
        0,
        Math.min(88, Math.round(((e.clientY - rect.top) / rect.height) * 100))
      );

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
      return;
    }

    if (interaction.type === 'move_widget' && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const clampedX = Math.max(
        0,
        Math.min(88, Math.round(((e.clientX - rect.left) / rect.width) * 100))
      );
      const clampedY = Math.max(
        0,
        Math.min(88, Math.round(((e.clientY - rect.top) / rect.height) * 100))
      );

      setWidgetLayouts((prev) => {
        const updated: WidgetLayoutsMap = {
          ...prev,
          [interaction.widgetKey]: {
            ...prev[interaction.widgetKey],
            xPercent: clampedX,
            yPercent: clampedY,
          },
        };
        writeLocalTvDraft(tvScreen, {
          ...getCurrentPayload(),
          widgetLayouts: updated,
        } as unknown as TvSavedLayout);
        return updated;
      });
      setDirtyFlag(true);
      return;
    }

    if (interaction.type === 'resize_widget') {
      const dx = e.clientX - interaction.startX;
      const dy = e.clientY - interaction.startY;
      const nextWidth = Math.max(180, Math.min(920, Math.round(interaction.startWidth + dx)));
      const nextHeight = Math.max(100, Math.min(760, Math.round(interaction.startHeight + dy)));

      setWidgetLayouts((prev) => {
        const updated: WidgetLayoutsMap = {
          ...prev,
          [interaction.widgetKey]: {
            ...prev[interaction.widgetKey],
            widthPx: nextWidth,
            heightPx: nextHeight,
          },
        };
        writeLocalTvDraft(tvScreen, {
          ...getCurrentPayload(),
          widgetLayouts: updated,
        } as unknown as TvSavedLayout);
        return updated;
      });
      setDirtyFlag(true);
    }
  };

  const stopInteraction = () => {
    if (interaction) setInteraction(null);
  };

  const resetCurrentScreen = () => {
    const fallback = {
      ...DEFAULT_TV_LAYOUTS[tvScreen],
      layoutStyle: (tvScreen === '3'
        ? 'split_carousel'
        : DEFAULT_TV_LAYOUTS[tvScreen].layoutStyle || 'list') as ExtendedTvLayoutStyle,
      widgetLayouts: normalizeWidgetLayouts(null),
      showWeatherCycle: tvScreen === '2',
    } as unknown as TvSavedLayout;
    clearLocalTvDraft(tvScreen);
    applyLayoutObject(tvScreen, fallback);
    setDirtyFlag(true);
    notify('Επαναφορά προεπιλογών σε Preview (πάτησε Δημοσίευση)');
  };

  const copy = COPY[lang];
  const displayTodayHours =
    todayHoursText === 'CLOSED' ? copy.closedToday : todayHoursText || '16:00 - 22:00';
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=14&ecc=M&data=${encodeURIComponent(
    TAKEAWAY_ORDER_URL
  )}`;
  const smileyQrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=12&ecc=M&data=${encodeURIComponent(
    SMILEY_URL
  )}`;

  const visibleSections = useMemo(() => {
    return activeCategories
      .map((cat) => {
        const normalized = cat.toUpperCase().trim();
        const isTvOnly = tvOnlyCategories.some(
          (tc) => tc.toUpperCase().trim() === normalized
        );
        const filtered = menuItems.filter((item) => {
          if ((item.category || '').toUpperCase().trim() !== normalized) return false;
          return !itemOverrides[String(item.id)]?.hidden;
        });

        const customOrder = categoryOrderByCat[normalized];
        let sortedItems = filtered;
        if (Array.isArray(customOrder) && customOrder.length > 0) {
          const orderMap = new Map<string, number>();
          customOrder.forEach((idVal, idx) => orderMap.set(String(idVal), idx));
          sortedItems = [...filtered].sort(
            (a, b) => (orderMap.get(String(a.id)) ?? 9999) - (orderMap.get(String(b.id)) ?? 9999)
          );
        }

        const customRows = (tvCustomItems[normalized] || []).map((cRow) => ({
          id: cRow.id,
          isCustomTvRow: true,
          title: cRow.title,
          desc: cRow.desc || '',
          price: cRow.price,
          strikePrice: cRow.strikePrice ?? null,
          badge: cRow.badge || ('NONE' as TvBadgeType),
          isAvailable: true,
          image_path: null,
          comboNumber:
            typeof cRow.comboNumber === 'number' && cRow.comboNumber > 0
              ? cRow.comboNumber
              : null,
        }));

        return {
          key: normalized,
          title: translateCategory(normalized, lang, categoryMap),
          items: sortedItems,
          customRows,
          isTvOnly,
          isExtraCharge: isExtraChargeCategoryKey(normalized),
        };
      })
      .filter((sec) => sec.items.length > 0 || sec.customRows.length > 0 || sec.isTvOnly);
  }, [activeCategories, tvOnlyCategories, tvCustomItems, menuItems, itemOverrides, categoryOrderByCat, lang, categoryMap]);

  const photoGridItems: TvPhotoGridItem[] = useMemo(() => {
    return visibleSections.flatMap((group) => [
      ...group.items.map((item) => {
        const f = getItemFields(item);
        return {
          id: String(item.id),
          title: f.title,
          desc: f.desc,
          price: f.price,
          strikePrice: f.strikePrice,
          badge: f.badge,
          isAvailable: f.isAvailable,
          imageUrl: resolveItemImageUrl(item),
          comboNumber: f.comboNumber,
        };
      }),
      ...group.customRows.map((cRow) => ({
        id: String(cRow.id),
        title: cRow.title,
        desc: cRow.desc,
        price: cRow.price,
        strikePrice: cRow.strikePrice,
        badge: cRow.badge,
        isAvailable: cRow.isAvailable,
        imageUrl: null,
        comboNumber: cRow.comboNumber,
      })),
    ]);
  }, [visibleSections, getItemFields]);

  const carouselSlides: TvCarouselSlide[] = useMemo(() => {
    if (showcasePhotos.length > 0) {
      return showcasePhotos.map((ph) => ({
        id: ph.id,
        title: ph.label,
        price: ph.price ?? null,
        imageUrl: ph.imageUrl,
        showCaption: typeof ph.showCaption === 'boolean' ? ph.showCaption : true,
      }));
    }

    const fromActiveCats = visibleSections.flatMap((sec) =>
      sec.items
        .filter((it) => Boolean(it.image_path) && !itemOverrides[String(it.id)]?.hidden)
        .map((it) => {
          const f = getItemFields(it);
          const displayTitle =
            typeof f.comboNumber === 'number' ? `${f.comboNumber}. ${f.title}` : f.title;
          return {
            id: String(it.id),
            title: displayTitle,
            price: f.price > 0 ? f.price : null,
            imageUrl: `${SUPABASE_IMAGE_URL}${it.image_path}`,
            showCaption: true,
          };
        })
    );

    if (fromActiveCats.length > 0) return fromActiveCats;

    return menuItems
      .filter((it) => Boolean(it.image_path))
      .map((it) => {
        const f = getItemFields(it);
        return {
          id: String(it.id),
          title: f.title,
          price: f.price > 0 ? f.price : null,
          imageUrl: `${SUPABASE_IMAGE_URL}${it.image_path}`,
          showCaption: true,
        };
      });
  }, [showcasePhotos, visibleSections, itemOverrides, getItemFields, menuItems]);

  useEffect(() => {
    if (carouselSlides.length === 0) {
      setCarouselIdx(0);
      return;
    }
    setCarouselIdx((prev) => (prev >= carouselSlides.length ? 0 : prev));
  }, [carouselSlides.length]);

  useEffect(() => {
    const isCarouselActive = layoutStyle === 'carousel' || layoutStyle === 'split_carousel';
    if (!isCarouselActive || carouselSlides.length <= 1) return;
    const ms = Math.max(2000, (carouselIntervalSec || 6) * 1000);
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setCarouselIdx((prev) => (prev + 1) % carouselSlides.length);
    }, ms);
    return () => clearInterval(timer);
  }, [layoutStyle, carouselSlides.length, carouselIntervalSec]);

  useEffect(() => {
    if (!autoFit) {
      setComputedAutoScale((fontScalePercent || 100) / 100);
      return;
    }

    const measureAndFit = () => {
      const el = menuGridRef.current;
      const viewportH = typeof window !== 'undefined' ? window.innerHeight : 1080;
      const reservedTopBottom =
        (showHeader ? 52 : 8) + (showBottomBar ? 38 : 8) + (showAlertBanner ? 44 : 0) + 12;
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
    layoutStyle,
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
          timeLabel: row.is_closed
            ? copy.closedLabel
            : `${(row.open_time || '').slice(0, 5)} - ${(row.close_time || '').slice(0, 5)}`,
          isClosed: Boolean(row.is_closed),
          isToday: dayNum === currentDbDay,
        };
      });
    }
    return FALLBACK_DAYS.map((dayKey, idx) => ({
      id: idx,
      dayLabel: translateDay(dayKey, lang),
      timeLabel:
        idx === 4 || idx === 5
          ? '17:00 - 05:00'
          : idx === 6
          ? '17:00 - 22:00'
          : '16:00 - 22:00',
      isClosed: false,
      isToday: idx + 1 === currentDbDay,
    }));
  }, [storeHours, lang, copy.closedLabel]);

  const availableToAdd = allDbCategories.filter(
    (c) => !activeCategories.some((ac) => ac.toUpperCase().trim() === c.toUpperCase().trim())
  );
  const productsWithImages = useMemo(() => menuItems.filter((m) => Boolean(m.image_path)), [menuItems]);

  const gridColumnsClass =
    columnsCount === 1
      ? 'columns-1'
      : columnsCount === 2
      ? 'columns-2'
      : 'columns-3';

  const rootBgClass = isNightMode
    ? 'bg-gradient-to-b from-[#061121] via-[#09182e] to-[#06101f] text-white'
    : 'bg-gradient-to-b from-[#e4f2fc] via-[#f4faff] to-[#d9eefb] text-[#0c2d48]';

  const activeTagline =
    tvScreen === '2' ? copy.tagline2 : tvScreen === '3' ? copy.tagline3 : copy.tagline1;

  const isFullCarousel = layoutStyle === 'carousel';
  const isSplitCarousel = layoutStyle === 'split_carousel';
  const hasCarouselWidgets = (isFullCarousel || isSplitCarousel) && carouselSlides.length > 0;

  const renderDraggableWidgetBox = (
    widgetKey: WidgetKey,
    children: React.ReactNode
  ) => {
    const box = widgetLayouts[widgetKey] || DEFAULT_WIDGET_LAYOUTS[widgetKey];
    const activeResize =
      interaction?.type === 'resize_widget' && interaction.widgetKey === widgetKey;

    return (
      <div
        key={widgetKey}
        onPointerDown={(e) => {
          if (!dragModeEnabled) return;
          if ((e.target as HTMLElement)?.dataset?.resizeHandle === '1') return;
          e.stopPropagation();
          setInteraction({ type: 'move_widget', widgetKey });
        }}
        style={{
          left: `${box.xPercent}%`,
          top: `${box.yPercent}%`,
          width: `${box.widthPx}px`,
          height: `${box.heightPx}px`,
        }}
        className={`absolute z-30 rounded-xl overflow-hidden transition-shadow ${
          dragModeEnabled
            ? 'cursor-grab active:cursor-grabbing ring-2 ring-amber-400 shadow-2xl'
            : 'shadow-lg'
        } ${activeResize ? 'ring-sky-400' : ''}`}
      >
        <div className="w-full h-full min-h-0">{children}</div>

        {dragModeEnabled && (
          <button
            type="button"
            data-resize-handle="1"
            onPointerDown={(e) => {
              e.stopPropagation();
              setInteraction({
                type: 'resize_widget',
                widgetKey,
                startX: e.clientX,
                startY: e.clientY,
                startWidth: box.widthPx,
                startHeight: box.heightPx,
              });
            }}
            title="Αλλαγή μεγέθους"
            className="absolute bottom-1.5 right-1.5 z-40 w-5 h-5 rounded bg-amber-400/90 text-[#07192c] font-black text-[11px] flex items-center justify-center cursor-nwse-resize shadow"
          >
            ↘
          </button>
        )}
      </div>
    );
  };

  const renderCategorySections = (sectionsList: typeof visibleSections) =>
    sectionsList.map((group) => {
      const combinedRows = [
        ...group.items.map((item) => {
          const f = getItemFields(item);
          return {
            id: String(item.id),
            title: f.title,
            desc: f.desc,
            price: f.price,
            strikePrice: f.strikePrice,
            badge: f.badge,
            isAvailable: f.isAvailable,
            comboNumber: f.comboNumber,
          };
        }),
        ...group.customRows,
      ];

      return (
        <section
          key={group.key}
          className={`break-inside-avoid rounded-xl border overflow-hidden ${
            isNightMode
              ? 'bg-[#0b1f3a]/95 border-sky-400/25 shadow-[0_6px_20px_rgba(0,0,0,0.35)]'
              : group.isExtraCharge
              ? 'bg-[#f8fcff] backdrop-blur-xs border-[#1976d2]/60 shadow-[0_4px_14px_rgba(21,101,192,0.09)]'
              : 'bg-white/95 backdrop-blur-xs border-[#90caf9]/70 shadow-[0_4px_14px_rgba(13,59,102,0.06)]'
          }`}
        >
          {showCategoryTitles && (
            <div
              className={`border-b px-2.5 py-0.5 flex items-center justify-between gap-2 ${
                isNightMode
                  ? 'bg-[#102b4f] border-amber-300/30'
                  : group.isExtraCharge
                  ? 'bg-[#e3f2fd] border-[#1565c0]'
                  : 'bg-[#f0f8ff] border-[#1e88e5]/70'
              }`}
            >
              <h2
                className={`text-[0.76em] font-black uppercase tracking-wider ${
                  isNightMode ? 'text-amber-300' : 'text-[#0f4c81]'
                }`}
              >
                {group.title}
              </h2>
              {group.isExtraCharge && (
                <span
                  className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded ${
                    isNightMode
                      ? 'bg-amber-300 text-[#07192c]'
                      : 'bg-[#1565c0] text-white'
                  }`}
                >
                  + ADD-ON
                </span>
              )}
            </div>
          )}
          <div
            className={`divide-y ${
              isNightMode ? 'divide-white/10' : 'divide-[#eaf4fc]'
            }`}
          >
            {combinedRows.length === 0 ? (
              <div className="py-1.5 px-2.5 text-[0.72em] opacity-60">
                Πρόσθεσε στοιχεία από το panel (E → Προϊόντα & Badge).
              </div>
            ) : (
              combinedRows.map((row, rowIdx) => {
                const zebraClass = isNightMode
                  ? rowIdx % 2 === 1
                    ? 'bg-white/[0.04]'
                    : ''
                  : '';
                const hoverClass = isNightMode
                  ? 'hover:bg-white/[0.08]'
                  : 'hover:bg-[#f4faff]';

                const formattedPrice =
                  group.isExtraCharge && row.price > 0
                    ? `+${row.price} DKK`
                    : `${row.price} DKK`;

                return (
                  <div
                    key={row.id}
                    className={`py-0.5 px-2 flex items-center justify-between gap-2 transition-colors ${zebraClass} ${
                      !row.isAvailable ? 'opacity-45' : hoverClass
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      {row.badge !== 'NONE' && (
                        <div className="leading-none">
                          {renderTopBadgeTag(row.badge, isNightMode)}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3
                          className={`text-[0.92em] font-black leading-[1.15] ${
                            isNightMode ? 'text-white' : 'text-[#0c2d48]'
                          }`}
                        >
                          {typeof row.comboNumber === 'number' && (
                            <span
                              className={`mr-1.5 font-black ${
                                isNightMode ? 'text-amber-300' : 'text-[#1565c0]'
                              }`}
                            >
                              {row.comboNumber}.
                            </span>
                          )}
                          {row.title}
                        </h3>
                        {!row.isAvailable && (
                          <span className="text-[10px] font-black uppercase px-1.5 py-0.2 rounded bg-red-100 text-red-700 border border-red-200">
                            {copy.soldOutLabel}
                          </span>
                        )}
                      </div>
                      {showDescriptions && row.desc && (
                        <p
                          className={`text-[0.66em] font-bold leading-[1.12] mt-0.5 ${
                            isNightMode ? 'text-sky-100/80' : 'text-[#133b5c]'
                          }`}
                        >
                          {row.desc}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 text-right flex items-center gap-1.5">
                      {row.strikePrice !== null && (
                        <span className="text-[0.78em] font-bold line-through whitespace-nowrap text-slate-400">
                          {row.strikePrice} DKK
                        </span>
                      )}
                      <span
                        className={`text-[0.92em] font-black whitespace-nowrap ${
                          isNightMode ? 'text-amber-300' : 'text-[#1565c0]'
                        }`}
                      >
                        {formattedPrice}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      );
    });

  const asideThemeClass = isNightMode
    ? 'bg-gradient-to-br from-[#0b1f3a] via-[#0e2a4d] to-[#123561] text-white border-amber-300/35'
    : 'bg-gradient-to-br from-[#0f4c81] via-[#1565c0] to-[#1e88e5] text-white border-white/40';

  return (
    <div
      ref={canvasRef}
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={stopInteraction}
      onPointerCancel={stopInteraction}
      className={`h-[100dvh] w-full relative flex flex-col select-none overflow-hidden ${rootBgClass}`}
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

      {!isNightMode && !isFullCarousel && (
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
      )}

      {editorOpen && (
        <TvEditorPanel
          tvScreen={tvScreen}
          onSelectTv={(k) => {
            loadedTvRef.current = k;
            setTvScreen(k);
            setDirtyFlag(false);
            void loadLayoutForTv(k);
          }}
          onClose={() => setEditorOpen(false)}
          statusMessage={statusMessage}
          dragModeEnabled={dragModeEnabled}
          onToggleDragMode={() => setDragModeEnabled((p) => !p)}
          onSaveCloud={publishLayoutToSupabase}
          onDiscardPreview={discardPreviewChanges}
          isSavingCloud={isSavingCloud}
          hasUnsavedChanges={hasUnsavedChanges}
          onSyncNow={() => {
            setDirtyFlag(false);
            void fetchMenu();
            void loadLayoutForTv(tvScreen);
          }}
          lastSync={lastSync}
          onResetScreen={resetCurrentScreen}
          activeCategories={activeCategories}
          tvOnlyCategories={tvOnlyCategories}
          onCreateTvOnlyCategory={createTvOnlyCategory}
          availableToAdd={availableToAdd}
          onAddCategory={addCategoryToScreen}
          onMoveCategory={moveCategory}
          onRemoveCategory={removeCategoryFromScreen}
          allDbCategories={allDbCategories}
          selectedCategoryForItems={selectedCategoryForItems}
          onSelectCategoryForItems={setSelectedCategoryForItems}
          itemsInSelectedCategory={itemsInSelectedCategory}
          customItemsInSelectedCategory={customItemsInSelectedCategory}
          onAddCustomItemToCategory={addCustomItemToCategory}
          onUpdateCustomItemInCategory={updateCustomItemInCategory}
          onRemoveCustomItemFromCategory={removeCustomItemFromCategory}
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
          onAddStandalonePhoto={addStandalonePhoto}
          onUpdatePhoto={updateShowcasePhoto}
          onRemovePhoto={removeShowcasePhoto}
          layoutSettings={{
            lang,
            fontScalePercent,
            autoFit,
            themeMode,
            layoutStyle: layoutStyle as TvLayoutStyle,
            bottomStripMode,
            carouselIntervalSec,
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

      {showHeader && !isFullCarousel && (
        <header
          className={`relative z-10 border-b px-4 xl:px-7 py-0.5 shadow-xs shrink-0 ${
            isNightMode
              ? 'bg-[#081529]/95 border-amber-300/20 text-white'
              : 'bg-white/95 backdrop-blur-md border-[#1d6fa5]/20 text-[#0c2d48]'
          }`}
        >
          <div className="h-0.5 w-full bg-gradient-to-r from-[#1565c0] via-[#42a5f5] to-[#1565c0] absolute top-0 left-0" />
          <div className="max-w-[1880px] mx-auto flex flex-row items-center justify-between gap-3">
            <div
              onClick={(e) => e.detail === 3 && setEditorOpen((p) => !p)}
              className="flex items-center gap-3.5 cursor-default min-w-0"
            >
              {!logoError ? (
                <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-full overflow-hidden shrink-0 border-2 border-[#90caf9] bg-white shadow-xs">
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
                <h1
                  className={`text-lg lg:text-xl font-black tracking-wide uppercase leading-none ${
                    isNightMode ? 'text-white' : 'text-[#0d3b66]'
                  }`}
                >
                  {STORE_CONTACT.name}
                </h1>
                <p
                  className={`text-[10px] font-bold tracking-wider uppercase mt-0.5 ${
                    isNightMode ? 'text-amber-300' : 'text-[#1e6091]'
                  }`}
                >
                  {activeTagline}
                </p>
              </div>
            </div>

            <div
              onClick={(e) => e.detail === 3 && setEditorOpen((p) => !p)}
              className="text-right cursor-default shrink-0"
            >
              <p
                className={`text-xs lg:text-sm font-extrabold leading-tight ${
                  isNightMode ? 'text-white' : 'text-[#0d3b66]'
                }`}
              >
                {STORE_CONTACT.address}
              </p>
              <p
                className={`text-[11px] lg:text-xs font-bold leading-tight ${
                  isNightMode ? 'text-amber-300' : 'text-[#1976d2]'
                }`}
              >
                {copy.phonePrefix} {STORE_CONTACT.phone}
              </p>
            </div>
          </div>
        </header>
      )}

      {showAlertBanner && alertBannerText && alertBannerText.trim() !== '' && !isFullCarousel && (
        <div className="relative z-20 max-w-[1880px] w-full mx-auto px-3 xl:px-5 pt-1.5 shrink-0">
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
        className={`relative z-10 flex-1 min-h-0 overflow-hidden ${
          isFullCarousel
            ? 'w-full p-0'
            : 'max-w-[1880px] w-full mx-auto px-2.5 xl:px-4 pt-1 pb-2'
        }`}
      >
        {isLoading ? (
          <div
            className={`h-full flex items-center justify-center font-bold text-base ${
              isNightMode ? 'text-amber-300' : 'text-[#1565c0]'
            }`}
          >
            {copy.loading}
          </div>
        ) : isFullCarousel ? (
          <TvCarouselView
            slides={carouselSlides}
            activeIndex={carouselIdx}
            editorOpen={editorOpen}
            onToggleEditor={() => setEditorOpen((p) => !p)}
            onPrev={() =>
              setCarouselIdx((prev) => (prev - 1 + carouselSlides.length) % carouselSlides.length)
            }
            onNext={() => setCarouselIdx((prev) => (prev + 1) % carouselSlides.length)}
          />
        ) : visibleSections.length === 0 && !showStoreCard ? (
          <div className="h-full flex flex-col items-center justify-center gap-1 opacity-80">
            <p className="text-base font-bold">{copy.empty}</p>
            <p className="text-xs">
              Πάτησε <strong>E</strong> για να ανοίξεις το panel.
            </p>
          </div>
        ) : layoutStyle === 'photo_grid' ? (
          <div ref={menuGridRef} className="h-full">
            <TvPhotoGridView
              items={photoGridItems}
              isNightMode={isNightMode}
              showDescriptions={showDescriptions}
              soldOutLabel={copy.soldOutLabel}
            />
          </div>
        ) : isSplitCarousel ? (
          <div
            ref={menuGridRef}
            className="grid grid-cols-12 gap-2.5 xl:gap-3 h-full items-stretch min-h-0"
          >
            {!dragModeEnabled && hasCarouselWidgets && (
              <div
                className={`col-span-4 min-w-0 min-h-0 rounded-xl border overflow-hidden flex flex-col ${
                  isNightMode
                    ? 'bg-[#0b1f3a]/95 border-sky-400/25 shadow-[0_6px_20px_rgba(0,0,0,0.35)]'
                    : 'bg-white/95 backdrop-blur-xs border-[#90caf9]/70 shadow-[0_4px_14px_rgba(13,59,102,0.08)]'
                }`}
              >
                <div className="flex-1 min-h-0">
                  <TvCarouselView
                    slides={carouselSlides}
                    activeIndex={carouselIdx}
                    editorOpen={editorOpen}
                    onToggleEditor={() => setEditorOpen((p) => !p)}
                    onPrev={() =>
                      setCarouselIdx(
                        (prev) =>
                          (prev - 1 + carouselSlides.length) % Math.max(1, carouselSlides.length)
                      )
                    }
                    onNext={() =>
                      setCarouselIdx((prev) => (prev + 1) % Math.max(1, carouselSlides.length))
                    }
                  />
                </div>
              </div>
            )}

            <div
              className={`${
                dragModeEnabled || !hasCarouselWidgets
                  ? showStoreCard
                    ? 'col-span-9'
                    : 'col-span-12'
                  : showStoreCard
                  ? 'col-span-5'
                  : 'col-span-8'
              } min-w-0 min-h-0 overflow-y-auto pr-1`}
            >
              <div className={`${gridColumnsClass} gap-2.5 xl:gap-3 space-y-1.5`}>
                {renderCategorySections(visibleSections)}
              </div>
            </div>

            {showStoreCard && !dragModeEnabled && (
              <div className="col-span-3 min-w-0 min-h-0 flex flex-col overflow-y-auto">
                <TvStoreSidebar
                  hoursCardTitle={copy.hoursCardTitle}
                  formattedHoursRows={formattedHoursRows}
                  qrTitle={copy.qrTitle}
                  qrSubtitle={copy.qrSubtitle}
                  qrImageUrl={qrImageUrl}
                  isNightMode={isNightMode}
                />
              </div>
            )}
          </div>
        ) : (
          <div ref={menuGridRef} className="flex flex-col justify-between h-full">
            <div className={showStoreCard ? 'grid grid-cols-12 gap-2.5 xl:gap-3 items-start' : ''}>
              <div
                className={
                  showStoreCard
                    ? `col-span-9 min-w-0 ${gridColumnsClass} gap-2.5 xl:gap-3 space-y-1.5`
                    : `min-w-0 ${gridColumnsClass} gap-2.5 xl:gap-3 space-y-1.5`
                }
              >
                {renderCategorySections(visibleSections)}
              </div>

              {showStoreCard && !dragModeEnabled && (
                <TvStoreSidebar
                  hoursCardTitle={copy.hoursCardTitle}
                  formattedHoursRows={formattedHoursRows}
                  qrTitle={copy.qrTitle}
                  qrSubtitle={copy.qrSubtitle}
                  qrImageUrl={qrImageUrl}
                  isNightMode={isNightMode}
                />
              )}
            </div>

            {bottomStripMode === 'vertical_loop' && (
              <TvBottomVerticalLoop photos={showcasePhotos} isNightMode={isNightMode} />
            )}
          </div>
        )}

        {/* Drag & Resize Widgets με κανονική εμφάνιση */}
        {dragModeEnabled && (
          <>
            {hasCarouselWidgets &&
              renderDraggableWidgetBox('carousel', (
                <div className="w-full h-full bg-black">
                  <TvCarouselView
                    slides={carouselSlides}
                    activeIndex={carouselIdx}
                    editorOpen={editorOpen}
                    onToggleEditor={() => setEditorOpen((p) => !p)}
                    onPrev={() =>
                      setCarouselIdx(
                        (prev) =>
                          (prev - 1 + carouselSlides.length) % Math.max(1, carouselSlides.length)
                      )
                    }
                    onNext={() =>
                      setCarouselIdx((prev) => (prev + 1) % Math.max(1, carouselSlides.length))
                    }
                  />
                </div>
              ))}

            {showStoreCard &&
              renderDraggableWidgetBox('hours', (
                <div className={`w-full h-full rounded-xl p-2.5 border overflow-auto ${asideThemeClass}`}>
                  <div className="border-b border-white/25 pb-1 mb-1">
                    <h2 className="text-xs lg:text-sm font-black uppercase tracking-wider text-white">
                      {copy.hoursCardTitle}
                    </h2>
                  </div>
                  <ul className="space-y-0.5 text-xs lg:text-sm">
                    {formattedHoursRows.map((row) => (
                      <li
                        key={row.id}
                        className={`flex items-center justify-between gap-2 border-b border-white/10 last:border-b-0 py-0.5 px-1.5 rounded ${
                          row.isToday
                            ? isNightMode
                              ? 'bg-amber-400/20 font-black text-amber-200'
                              : 'bg-white/15 font-black text-white'
                            : 'font-semibold text-sky-100'
                        }`}
                      >
                        <span className={row.isToday ? 'font-black text-white' : 'text-sky-100'}>
                          {row.dayLabel}
                        </span>
                        <span
                          className={`whitespace-nowrap ${
                            row.isToday
                              ? 'font-black text-amber-300'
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
              ))}

            {showStoreCard &&
              renderDraggableWidgetBox('qrTakeaway', (
                <div className="w-full h-full bg-white text-[#0c2d48] rounded-xl p-2 flex flex-col items-center justify-center text-center shadow-md">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#1565c0] mb-1">
                    {copy.qrTitle}
                  </span>
                  <div className="bg-white p-1 rounded-lg border border-[#bbdefb]">
                    <img
                      src={qrImageUrl}
                      alt={copy.qrTitle}
                      className="w-20 h-20 lg:w-24 lg:h-24 object-contain"
                    />
                  </div>
                  <p className="text-[11px] font-bold text-[#0c2d48] mt-1 leading-tight">
                    {copy.qrSubtitle}
                  </p>
                  <span className="text-[10px] font-semibold text-[#4a6b88] mt-0.5">
                    {STORE_CONTACT.orderUrl}
                  </span>
                </div>
              ))}

            {showStoreCard &&
              SMILEY_URL &&
              renderDraggableWidgetBox('qrSmiley', (
                <div className="w-full h-full bg-white text-[#0c2d48] rounded-xl p-2 flex items-center justify-between gap-2 shadow-md">
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center gap-1.5">
                      <span className="text-base leading-none" aria-hidden="true">
                        😊
                      </span>
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#0f4c81] truncate">
                        Smiley
                      </span>
                    </div>
                    <p className="text-[10px] font-bold text-[#133b5c] mt-0.5 leading-tight">
                      Fødevarestyrelsen
                    </p>
                    <span className="text-[9px] font-semibold text-[#4a6b88] truncate block mt-0.5">
                      findsmiley.dk
                    </span>
                  </div>
                  <div className="bg-white p-1 rounded-lg border border-[#bbdefb] shrink-0">
                    <img
                      src={smileyQrImageUrl}
                      alt="Smiley QR"
                      className="w-14 h-14 lg:w-16 lg:h-16 object-contain"
                    />
                  </div>
                </div>
              ))}
          </>
        )}

        {layoutStyle === 'list' &&
          bottomStripMode === 'cards' &&
          showcasePhotos.map((photo) => (
            <TvShowcaseCard
              key={photo.id}
              photo={photo}
              dragModeEnabled={dragModeEnabled}
              isNightMode={isNightMode}
              onStartMove={(photoId) => setInteraction({ type: 'move', photoId })}
              onStartResize={(photoId, startX, startY, startWidth, startHeight) =>
                setInteraction({
                  type: 'resize',
                  photoId,
                  startX,
                  startY,
                  startWidth,
                  startHeight,
                })
              }
            />
          ))}
      </main>

      {showBottomBar && !isFullCarousel && (
        <footer
          className={`relative z-30 shrink-0 border-t px-4 xl:px-7 py-1.5 shadow-[0_-4px_16px_rgba(13,59,102,0.18)] ${
            isNightMode
              ? 'bg-gradient-to-r from-[#061121] via-[#0b1f3a] to-[#061121] text-white border-amber-300/25'
              : 'bg-gradient-to-r from-[#0d3b66] via-[#1565c0] to-[#1976d2] text-white border-sky-200/30'
          }`}
        >
          <div className="max-w-[1880px] mx-auto flex flex-row items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-block w-2 h-2 rounded-full bg-sky-200 shrink-0" />
              <p className="font-semibold text-sky-50 truncate">
                {copy.allergiesNotice}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {showWeatherCycle && activeWeatherPill && (
                <div className="bg-amber-400/20 border border-amber-300/50 rounded-full px-3 py-0.5 text-[11px] font-black text-amber-200 whitespace-nowrap transition-all duration-500">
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
