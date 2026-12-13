import { CategoryTranslationRow } from '../utils/orderTranslations';

export const SUPABASE_IMAGE_URL =
  'https://keolpijcsvwsrzkjqtkc.supabase.co/storage/v1/object/public/menu-images/';

export const TAKEAWAY_ORDER_URL = 'https://hellasaalborg.dk';
export const LOGO_SRC = '/logo.png';

export type TvKey = '1' | '2' | '3';
export type LangKey = 'da' | 'en' | 'el';
export type CardScaleSize = 'sm' | 'md' | 'lg' | 'xl';
export type TvBadgeType = 'NONE' | 'POPULAR' | 'BESTSELLER' | 'NEW' | 'VEGETARIAN';
export type TvThemeMode = 'day' | 'night' | 'auto_22';
export type TvBottomStripMode = 'cards' | 'vertical_loop' | 'off';
export type TvLayoutStyle = 'list' | 'photo_grid' | 'carousel';

export interface TvShowcasePhoto {
  id: string;
  label: string;
  price?: number | null;
  imageUrl: string;
  xPercent: number;
  yPercent: number;
  size: CardScaleSize;
  widthPx?: number;
  heightPx?: number;
  showCaption: boolean;
}

export interface TvItemOverride {
  title?: string;
  desc?: string;
  price?: number | null;
  strikePrice?: number | null;
  hidden?: boolean;
  badge?: TvBadgeType;
  comboNumber?: number | null;
}

export interface TvCustomCategoryItem {
  id: string;
  title: string;
  desc?: string;
  price: number;
  strikePrice?: number | null;
  badge?: TvBadgeType;
  comboNumber?: number | null;
}

export interface TvSavedLayout {
  categories: string[];
  tvOnlyCategories?: string[];
  tvCustomItems?: Record<string, TvCustomCategoryItem[]>;
  categoryOrderByCat?: Record<string, Array<string | number>>;
  itemOverrides?: Record<string, TvItemOverride>;
  showcasePhotos?: TvShowcasePhoto[];
  lang: LangKey;
  fontScalePercent: number;
  autoFit?: boolean;
  themeMode?: TvThemeMode;
  layoutStyle?: TvLayoutStyle;
  bottomStripMode?: TvBottomStripMode;
  carouselIntervalSec?: number;
  columnsCount: 1 | 2 | 3;
  showHeader: boolean;
  showCategoryTitles: boolean;
  showDescriptions: boolean;
  showStoreCard: boolean;
  showBottomBar: boolean;
  showWeatherCycle?: boolean;
  alertBannerText?: string;
  showAlertBanner?: boolean;
}

export const STORE_CONTACT = {
  name: 'HELLAS AALBORG',
  address: 'Ved Stranden 21',
  phone: '42 17 77 54',
  orderUrl: 'hellasaalborg.dk',
};

export const FALLBACK_DAYS = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

export const DEFAULT_TV_LAYOUTS: Record<TvKey, TvSavedLayout> = {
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
    tvOnlyCategories: [],
    tvCustomItems: {},
    categoryOrderByCat: {},
    itemOverrides: {},
    showcasePhotos: [],
    lang: 'da',
    fontScalePercent: 100,
    autoFit: false,
    themeMode: 'day',
    layoutStyle: 'list',
    bottomStripMode: 'cards',
    carouselIntervalSec: 7,
    columnsCount: 3,
    showHeader: true,
    showCategoryTitles: true,
    showDescriptions: true,
    showStoreCard: false,
    showBottomBar: true,
    showWeatherCycle: false,
    alertBannerText: '',
    showAlertBanner: false,
  },
  '2': {
    categories: ['DIPS', 'TILBEHØR', 'SODAVAND', 'ØL'],
    tvOnlyCategories: [],
    tvCustomItems: {},
    categoryOrderByCat: {},
    itemOverrides: {},
    showcasePhotos: [],
    lang: 'da',
    fontScalePercent: 100,
    autoFit: false,
    themeMode: 'day',
    layoutStyle: 'list',
    bottomStripMode: 'cards',
    carouselIntervalSec: 7,
    columnsCount: 2,
    showHeader: false,
    showCategoryTitles: true,
    showDescriptions: true,
    showStoreCard: true,
    showBottomBar: true,
    showWeatherCycle: true,
    alertBannerText: '',
    showAlertBanner: false,
  },
  '3': {
    categories: ['PORTIONER', 'KOMBO TILBUD', 'TILBEHØR', 'DRIKKEVARER'],
    tvOnlyCategories: [],
    tvCustomItems: {},
    categoryOrderByCat: {},
    itemOverrides: {},
    showcasePhotos: [],
    lang: 'da',
    fontScalePercent: 100,
    autoFit: false,
    themeMode: 'day',
    layoutStyle: 'list',
    bottomStripMode: 'cards',
    carouselIntervalSec: 6,
    columnsCount: 2,
    showHeader: true,
    showCategoryTitles: true,
    showDescriptions: true,
    showStoreCard: false,
    showBottomBar: true,
    showWeatherCycle: false,
    alertBannerText: '',
    showAlertBanner: false,
  },
};

export const COPY: Record<
  LangKey,
  {
    phonePrefix: string;
    tagline1: string;
    tagline2: string;
    tagline3: string;
    hoursCardTitle: string;
    closedLabel: string;
    soldOutLabel: string;
    qrTitle: string;
    qrSubtitle: string;
    loading: string;
    empty: string;
    hoursLabel: string;
    closedToday: string;
    nowWord: string;
    allergiesNotice: string;
    cities: {
      aalborg: string;
      lesvos: string;
    };
    tickerMessages: string[];
  }
> = {
  da: {
    phonePrefix: 'Tlf.',
    tagline1: 'ÆGTE GRÆSK MAD • PITA, CLUB, PORTIONER & KOMBO',
    tagline2: 'DIPS, TILBEHØR & DRIKKEVARER',
    tagline3: 'ÆGTE GRÆSK MAD • PORTIONER, KOMBO & SPECIALITETER',
    hoursCardTitle: 'Åbningstider',
    closedLabel: 'LUKKET',
    soldOutLabel: 'Udsolgt',
    qrTitle: 'Bestil Takeaway',
    qrSubtitle: 'Scan QR-koden & besøg vores hjemmeside',
    loading: 'Indlæser menu...',
    empty: 'Ingen aktive kategorier på denne skærm.',
    hoursLabel: 'I dag',
    closedToday: 'Lukket i dag',
    nowWord: 'nu',
    allergiesNotice: 'Allergier eller særlige behov? Spørg vores personale!',
    cities: {
      aalborg: 'Aalborg',
      lesvos: 'Lesvos',
    },
    tickerMessages: [
      'Velkommen til Hellas Aalborg • Ægte græsk gyros i hjertet af Aalborg',
      `Bestil Takeaway nemt på ${STORE_CONTACT.orderUrl} • Ved Stranden 21 • Tlf. ${STORE_CONTACT.phone}`,
      'Friskskåret kød, hjemmelavet tzatziki & sprøde pommes frites hver dag',
      'Allergier eller særlige behov? Spørg vores personale!',
    ],
  },
  en: {
    phonePrefix: 'Tel.',
    tagline1: 'AUTHENTIC GREEK FOOD • PITA, CLUB, PORTIONS & COMBO',
    tagline2: 'DIPS, SIDES & DRINKS',
    tagline3: 'AUTHENTIC GREEK FOOD • PORTIONS, COMBOS & SPECIALS',
    hoursCardTitle: 'Opening Hours',
    closedLabel: 'CLOSED',
    soldOutLabel: 'Sold out',
    qrTitle: 'Order Takeaway',
    qrSubtitle: 'Scan the QR code to visit our website & order',
    loading: 'Loading menu...',
    empty: 'No active categories on this screen.',
    hoursLabel: 'Today',
    closedToday: 'Closed today',
    nowWord: 'now',
    allergiesNotice: 'Allergies or dietary needs? Please ask our staff!',
    cities: {
      aalborg: 'Aalborg',
      lesvos: 'Lesvos',
    },
    tickerMessages: [
      'Welcome to Hellas Aalborg • Authentic Greek gyros in the heart of Aalborg',
      `Order Takeaway easily at ${STORE_CONTACT.orderUrl} • Ved Stranden 21 • Tel. ${STORE_CONTACT.phone}`,
      'Freshly carved meat, homemade tzatziki & crispy fries every day',
      'Allergies or dietary needs? Please ask our staff!',
    ],
  },
  el: {
    phonePrefix: 'Τηλ.',
    tagline1: 'ΑΥΘΕΝΤΙΚΗ ΕΛΛΗΝΙΚΗ ΓΕΥΣΗ • PITA, CLUB, PORTIONER & KOMBO',
    tagline2: 'ΣΑΛΤΣΕΣ, ΣΥΝΟΔΕΥΤΙΚΑ & ΑΝΑΨΥΚΤΙΚΑ',
    tagline3: 'ΑΥΘΕΝΤΙΚΗ ΕΛΛΗΝΙΚΗ ΓΕΥΣΗ • ΜΕΡΙΔΕΣ, COMBO & ΠΡΟΣΦΟΡΕΣ',
    hoursCardTitle: 'Ωράριο Λειτουργίας',
    closedLabel: 'ΚΛΕΙΣΤΑ',
    soldOutLabel: 'Εξαντλήθηκε',
    qrTitle: 'Παραγγελία Takeaway',
    qrSubtitle: 'Σκάναρε το QR για την ιστοσελίδα μας & παραγγελία',
    loading: 'Φόρτωση μενού...',
    empty: 'Δεν υπάρχουν ενεργές κατηγορίες σε αυτή την οθόνη.',
    hoursLabel: 'Σήμερα',
    closedToday: 'Κλειστά σήμερα',
    nowWord: 'τώρα',
    allergiesNotice: 'Έχετε αλλεργίες; Ρωτήστε το προσωπικό μας!',
    cities: {
      aalborg: 'Aalborg',
      lesvos: 'Lesvos',
    },
    tickerMessages: [
      'Καλώς ήρθατε στο Hellas Aalborg • Αυθεντικός ελληνικός γύρος στο Aalborg',
      `Παραγγελίες Takeaway στο ${STORE_CONTACT.orderUrl} • Ved Stranden 21 • Τηλ. ${STORE_CONTACT.phone}`,
      'Φρέσκος γύρος, χειροποίητο τζατζίκι & τραγανές πατάτες κάθε μέρα',
      'Έχετε αλλεργίες; Ρωτήστε το προσωπικό μας!',
    ],
  },
};

export function resolveIsNightMode(themeMode?: TvThemeMode, now: Date = new Date()): boolean {
  if (themeMode === 'night') return true;
  if (themeMode === 'auto_22') {
    const h = now.getHours();
    return h >= 22 || h < 5;
  }
  return false;
}

export function getTvStorageKey(tv: TvKey) {
  return `hellas_tv_live_layout_v11_${tv}`;
}

export function readLocalTvDraft(tv: TvKey): Partial<TvSavedLayout> | null {
  try {
    const raw = localStorage.getItem(getTvStorageKey(tv));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeLocalTvDraft(tv: TvKey, payload: TvSavedLayout) {
  try {
    localStorage.setItem(getTvStorageKey(tv), JSON.stringify(payload));
  } catch {
    // αγνόηση
  }
}

export function clearLocalTvDraft(tv: TvKey) {
  try {
    localStorage.removeItem(getTvStorageKey(tv));
  } catch {
    // αγνόηση
  }
}

export function getItemDisplayFields(
  item: any,
  lang: LangKey,
  overrides: Record<string, TvItemOverride>
) {
  const ov = overrides[String(item.id)];
  const title =
    ov?.title && ov.title.trim() !== ''
      ? ov.title
      : item[`title_${lang}`] || item.title_da || item.title_en || item.title_el || item.name || '';
  const desc =
    ov?.desc !== undefined && ov.desc !== ''
      ? ov.desc
      : item[`desc_${lang}`] || item.desc_da || item.desc_en || item.desc_el || '';
  const basePrice =
    Number(item.price_takeaway ?? item.price ?? item.final_price ?? item.price_dkk ?? 0) || 0;
  const price =
    typeof ov?.price === 'number' && !Number.isNaN(ov.price) ? ov.price : basePrice;
  const strikePrice =
    typeof ov?.strikePrice === 'number' && ov.strikePrice > 0 ? ov.strikePrice : null;
  const badge: TvBadgeType = ov?.badge || 'NONE';
  const isAvailable = item.is_available !== false;
  const comboNumber =
    typeof ov?.comboNumber === 'number' && !Number.isNaN(ov.comboNumber) && ov.comboNumber > 0
      ? ov.comboNumber
      : null;

  return {
    title,
    desc,
    price,
    strikePrice,
    hidden: Boolean(ov?.hidden),
    badge,
    isAvailable,
    comboNumber,
  };
}

export type { CategoryTranslationRow };
