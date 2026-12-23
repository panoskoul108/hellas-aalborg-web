'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { supabase } from './supabase';
import { translateCategory, CategoryTranslationRow } from './utils/orderTranslations';

const WOLT_URL = 'https://wolt.com/da/dnk/aalborg/restaurant/hellas-food1';
const MAPS_URL = 'https://maps.app.goo.gl/yEVgUQ2z89xAqAdZ7';
const GOOGLE_REVIEW_URL = 'https://g.page/r/CaZD18AavndqEBM/review';
const SUPABASE_IMAGE_URL =
  'https://keolpijcsvwsrzkjqtkc.supabase.co/storage/v1/object/public/menu-images/';

const HERO_GALLERY = [
  { src: '/foto1.jpg', caption: { da: 'Varm gyros pita', en: 'Warm gyros pita', el: 'Ζεστή πίτα γύρος' } },
  { src: '/foto2.jpg', caption: { da: 'Sprøde pommes frites', en: 'Crispy fries', el: 'Τραγανές πατάτες' } },
  { src: '/foto3.jpg', caption: { da: 'Frisk tzatziki & dips', en: 'Fresh tzatziki & dips', el: 'Φρέσκο τζατζίκι' } },
];

const DRAFT_CART_STORAGE_KEY = 'hellas_landing_draft_cart';

interface GoogleReviewItem {
  author: string;
  rating: number;
  text: string;
  relativeTime?: string;
}

const translations = {
  da: {
    menu: 'Menu',
    location: 'Find os',
    reviewsNav: 'Anmeldelser',
    orderWolt: 'Wolt',
    orderTakeaway: 'Bestil takeaway',
    seeMenu: 'Se menu',
    openNow: 'Åben nu',
    closedNow: 'Lukket nu',
    opensAtPrefix: 'Åbner kl.',
    heroTitle: 'Ægte græsk gyros i Aalborg',
    heroSubtitle: 'Frisk pita med gyros & tzatziki — afhent på',
    addressText: 'Ved Stranden 21, 9000 Aalborg',
    perks: [
      { title: 'Lavere end Wolt', desc: 'Bedre pris ved afhentning.' },
      { title: 'Ved havnefronten', desc: 'Hurtig afhentning på Ved Stranden 21.' },
      { title: 'Point & saldo', desc: 'Optjen på takeaway-ordrer.' },
    ],
    featuredTitle: 'Mest bestilt',
    featuredSub: 'Frisklavet til afhentning.',
    pickerTabQuiz: 'Hjælp mig',
    pickerTabSum: 'Overblik',
    quizTitle: 'Hvad skal det være?',
    quizMoodLabel: 'Smag',
    quizHungerLabel: 'Sult',
    moods: [
      { id: 'pork', label: 'Svinekød' },
      { id: 'chicken', label: 'Kylling' },
      { id: 'bacon', label: 'Bacon' },
      { id: 'veg', label: 'Vegetar' },
    ],
    hungers: [
      { id: 'one', label: 'Én pita' },
      { id: 'sides', label: 'Combo' },
      { id: 'hungry', label: 'Pita Club' },
      { id: 'two', label: 'Til to' },
    ],
    compareNote: 'Kurven følger med til /order.',
    yourSum: 'Pris-tjek',
    addToSum: '+ Kurv',
    resetSum: 'Ryd',
    emptySum: 'Klik "+ Kurv" på en ret for at tjekke prisen.',
    atHellas: 'Takeaway',
    sameOnWolt: 'Wolt',
    savePrefix: 'Spar',
    saveSuffix: 'ved afhentning',
    goToOrder: 'Fortsæt til /order',
    pickOnOrder: 'Gemmes automatisk.',
    nightTitle: 'Åbningstider',
    nightSub: 'Fre–lør til 05:00 · Øvrige dage til 22:00.',
    holidayBanner: 'Juleferie: Lukket 23–24 dec og 1–7 jan.',
    findUs: 'Åbn i Maps',
    menuTitle: 'Menu',
    menuDesc: 'Live fra køkkenet — Takeaway eller Wolt.',
    tabTakeaway: 'Takeaway',
    tabDelivery: 'Wolt',
    categoryLabel: 'Kategori',
    popular: 'Populær',
    takeawayLabel: 'Takeaway',
    deliveryLabel: 'Wolt',
    veg: 'Veg',
    allergies: 'Allergier? Spørg personalet ved disken.',
    reviewsTitle: 'Google anmeldelser',
    reviewsSub: 'Gæster i Aalborg.',
    writeReview: 'Skriv anmeldelse',
    cateringTitle: 'Events & større bestillinger',
    cateringDesc: 'Særlige priser til firmafrokoster og fester i Aalborg.',
    getQuote: 'Få tilbud',
    callStore: 'Ring 42 17 77 54',
    storyTitle: 'Fra Lesbos til Aalborg',
    storyDesc: 'Spyros og Nikolaos driver Hellas med græske råvarer og hurtig afhentning.',
    moreAboutFood: 'Gå til menu',
    faqTitle: 'Hurtig info',
    faqs: [
      { q: 'Hvor afhenter jeg?', a: 'Ved Stranden 21, 9000 Aalborg.' },
      { q: 'Er takeaway billigere?', a: 'Ja, direkte på /order sparer du i forhold til Wolt.' },
      { q: 'Vegetarisk?', a: 'Ja, bl.a. halloumi og grønt.' },
      { q: 'Åbningstider?', a: 'Man–tors 16–22, fre–lør 17–05, søn 17–22.' },
    ],
    openHeading: 'Åbningstider',
    days: ['Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag', 'Søndag'],
    closedDay: 'LUKKET',
    foodHeading: 'Links',
    menuLink: 'Menu',
  },
  en: {
    menu: 'Menu',
    location: 'Find us',
    reviewsNav: 'Reviews',
    orderWolt: 'Wolt',
    orderTakeaway: 'Order takeaway',
    seeMenu: 'See menu',
    openNow: 'Open now',
    closedNow: 'Closed now',
    opensAtPrefix: 'Opens at',
    heroTitle: 'Real Greek gyros in Aalborg',
    heroSubtitle: 'Fresh pita with gyros & tzatziki — pickup at',
    addressText: 'Ved Stranden 21, 9000 Aalborg',
    perks: [
      { title: 'Lower than Wolt', desc: 'Better prices on direct pickup.' },
      { title: 'Harbour pickup', desc: 'Quick counter pickup on Ved Stranden 21.' },
      { title: 'Loyalty balance', desc: 'Earn on takeaway orders.' },
    ],
    featuredTitle: 'Most ordered',
    featuredSub: 'Made fresh for pickup.',
    pickerTabQuiz: 'Picker',
    pickerTabSum: 'Sum',
    quizTitle: 'What are you craving?',
    quizMoodLabel: 'Flavor',
    quizHungerLabel: 'Appetite',
    moods: [
      { id: 'pork', label: 'Pork' },
      { id: 'chicken', label: 'Chicken' },
      { id: 'bacon', label: 'Bacon' },
      { id: 'veg', label: 'Vegetarian' },
    ],
    hungers: [
      { id: 'one', label: 'One pita' },
      { id: 'sides', label: 'Combo' },
      { id: 'hungry', label: 'Pita Club' },
      { id: 'two', label: 'For two' },
    ],
    compareNote: 'Basket carries over to /order.',
    yourSum: 'Price check',
    addToSum: '+ Basket',
    resetSum: 'Clear',
    emptySum: 'Tap "+ Basket" on any item to compare.',
    atHellas: 'Takeaway',
    sameOnWolt: 'Wolt',
    savePrefix: 'Save',
    saveSuffix: 'on pickup',
    goToOrder: 'Continue to /order',
    pickOnOrder: 'Saved automatically.',
    nightTitle: 'Opening hours',
    nightSub: 'Fri–Sat until 05:00 · Other days until 22:00.',
    holidayBanner: 'Holiday hours: Closed Dec 23–24 and Jan 1–7.',
    findUs: 'Open Maps',
    menuTitle: 'Menu',
    menuDesc: 'Live from the kitchen — Takeaway or Wolt.',
    tabTakeaway: 'Takeaway',
    tabDelivery: 'Wolt',
    categoryLabel: 'Category',
    popular: 'Popular',
    takeawayLabel: 'Takeaway',
    deliveryLabel: 'Wolt',
    veg: 'Veg',
    allergies: 'Allergies? Ask at the counter.',
    reviewsTitle: 'Google reviews',
    reviewsSub: 'Guests in Aalborg.',
    writeReview: 'Write a review',
    cateringTitle: 'Group orders & events',
    cateringDesc: 'Custom pricing for teams and events in Aalborg.',
    getQuote: 'Request quote',
    callStore: 'Call 42 17 77 54',
    storyTitle: 'From Lesbos to Aalborg',
    storyDesc: 'Spyros and Nikolaos run Hellas with Greek staples and quick pickup.',
    moreAboutFood: 'Browse menu',
    faqTitle: 'Quick info',
    faqs: [
      { q: 'Where is pickup?', a: 'Ved Stranden 21, 9000 Aalborg.' },
      { q: 'Cheaper on /order?', a: 'Yes, direct pickup beats Wolt prices.' },
      { q: 'Vegetarian?', a: 'Yes, including halloumi and veg options.' },
      { q: 'Hours?', a: 'Mon–Thu 16–22, Fri–Sat 17–05, Sun 17–22.' },
    ],
    openHeading: 'Hours',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    closedDay: 'CLOSED',
    foodHeading: 'Links',
    menuLink: 'Menu',
  },
  el: {
    menu: 'Μενού',
    location: 'Χάρτης',
    reviewsNav: 'Κριτικές',
    orderWolt: 'Wolt',
    orderTakeaway: 'Παραγγελία takeaway',
    seeMenu: 'Μενού',
    openNow: 'Ανοιχτά τώρα',
    closedNow: 'Κλειστά τώρα',
    opensAtPrefix: 'Ανοίγει',
    heroTitle: 'Αυθεντικός ελληνικός γύρος στο Aalborg',
    heroSubtitle: 'Φρέσκια πίτα με γύρο & τζατζίκι — παραλαβή στη',
    addressText: 'Ved Stranden 21, 9000 Aalborg',
    perks: [
      { title: 'Φθηνότερα από Wolt', desc: 'Καλύτερη τιμή στην παραλαβή.' },
      { title: 'Στην προκυμαία', desc: 'Γρήγορη παραλαβή στο Ved Stranden 21.' },
      { title: 'Πόντοι & υπόλοιπο', desc: 'Κέρδος σε takeaway παραγγελίες.' },
    ],
    featuredTitle: 'Πιο δημοφιλή',
    featuredSub: 'Φτιαγμένα για παραλαβή.',
    pickerTabQuiz: 'Επιλογή',
    pickerTabSum: 'Σύνολο',
    quizTitle: 'Τι σου ταιριάζει;',
    quizMoodLabel: 'Γεύση',
    quizHungerLabel: 'Πείνα',
    moods: [
      { id: 'pork', label: 'Χοιρινό' },
      { id: 'chicken', label: 'Κοτόπουλο' },
      { id: 'bacon', label: 'Μπέικον' },
      { id: 'veg', label: 'Χορτοφαγικό' },
    ],
    hungers: [
      { id: 'one', label: 'Μία πίτα' },
      { id: 'sides', label: 'Combo' },
      { id: 'hungry', label: 'Pita Club' },
      { id: 'two', label: 'Για δύο' },
    ],
    compareNote: 'Περνάει στο /order.',
    yourSum: 'Σύγκριση τιμής',
    addToSum: '+ Καλάθι',
    resetSum: 'Καθαρισμός',
    emptySum: 'Πάτησε "+ Καλάθι" σε πιάτα για σύγκριση.',
    atHellas: 'Takeaway',
    sameOnWolt: 'Wolt',
    savePrefix: 'Κέρδος',
    saveSuffix: 'στην παραλαβή',
    goToOrder: 'Συνέχεια στο /order',
    pickOnOrder: 'Αποθηκεύεται αυτόματα.',
    nightTitle: 'Ωράριο',
    nightSub: 'Παρ–Σάβ έως 05:00 · Υπόλοιπες έως 22:00.',
    holidayBanner: 'Γιορτές: Κλειστά 23–24 Δεκ και 1–7 Ιαν.',
    findUs: 'Άνοιγμα Χάρτη',
    menuTitle: 'Μενού',
    menuDesc: 'Live από την κουζίνα — Takeaway ή Wolt.',
    tabTakeaway: 'Takeaway',
    tabDelivery: 'Wolt',
    categoryLabel: 'Κατηγορία',
    popular: 'Δημοφιλές',
    takeawayLabel: 'Takeaway',
    deliveryLabel: 'Wolt',
    veg: 'Veg',
    allergies: 'Αλλεργίες; Ρωτήστε στον πάγκο.',
    reviewsTitle: 'Κριτικές Google',
    reviewsSub: 'Επισκέπτες στο Aalborg.',
    writeReview: 'Γράψε κριτική',
    cateringTitle: 'Events & ομαδικές',
    cateringDesc: 'Ειδικές τιμές για ομάδες και εκδηλώσεις στο Aalborg.',
    getQuote: 'Ζήτα προσφορά',
    callStore: 'Κλήση 42 17 77 54',
    storyTitle: 'Από τη Λέσβο στο Aalborg',
    storyDesc: 'Ο Σπύρος και ο Νικόλαος λειτουργούν το Hellas με έμφαση στη γρήγορη παραλαβή.',
    moreAboutFood: 'Δες το μενού',
    faqTitle: 'Χρήσιμα',
    faqs: [
      { q: 'Πού παραλαμβάνω;', a: 'Ved Stranden 21, 9000 Aalborg.' },
      { q: 'Φθηνότερα στο /order;', a: 'Ναι, η απευθείας παραλαβή έχει χαμηλότερη τιμή.' },
      { q: 'Χορτοφαγικό;', a: 'Ναι, με χαλούμι και φυτικές επιλογές.' },
      { q: 'Ωράριο;', a: 'Δευ–Πεμ 16–22, Παρ–Σαβ 17–05, Κυρ 17–22.' },
    ],
    openHeading: 'Ωράριο',
    days: ['Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο', 'Κυριακή'],
    closedDay: 'ΚΛΕΙΣΤΑ',
    foodHeading: 'Σύνδεσμοι',
    menuLink: 'Μενού',
  },
};

const normalizeCategoryKey = (cat?: string) => (cat || 'OTHER').toString().toUpperCase().trim();

function parseMinutes(timeStr?: string) {
  if (!timeStr) return null;
  const [h, m] = String(timeStr).split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export default function Home() {
  const [lang, setLang] = useState<'da' | 'en' | 'el'>('da');
  const [menuType, setMenuType] = useState<'takeaway' | 'wolt'>('takeaway');
  const [mobilePickerTab, setMobilePickerTab] = useState<'quiz' | 'sum'>('quiz');
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);

  const [mood, setMood] = useState<string>('pork');
  const [hunger, setHunger] = useState<string>('sides');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, CategoryTranslationRow>>({});
  const [storeHours, setStoreHours] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [googleRating, setGoogleRating] = useState<number | null>(null);
  const [googleReviewCount, setGoogleReviewCount] = useState<number | null>(null);
  const [googleReviews, setGoogleReviews] = useState<GoogleReviewItem[]>([]);

  const [brokenGallery, setBrokenGallery] = useState<Record<string, boolean>>({});
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [sumQuantities, setSumQuantities] = useState<Record<string, number>>({});

  const t = translations[lang];

  const fetchLiveData = useCallback(async () => {
    const [{ data: menuData }, { data: hoursData }, { data: catTransData }] = await Promise.all([
      supabase.from('menu_items').select('*').order('sort_order', { ascending: true }),
      supabase.from('store_hours').select('*').order('day_of_week', { ascending: true }),
      supabase.from('category_translations').select('*').order('sort_order', { ascending: true }),
    ]);

    const nextCatMap: Record<string, CategoryTranslationRow> = {};
    if (catTransData) {
      catTransData.forEach((row: CategoryTranslationRow) => {
        nextCatMap[normalizeCategoryKey(row.category_key)] = row;
      });
      setCategoryMap(nextCatMap);
    }

    if (menuData) {
      setMenuItems(
        menuData.map((item) => ({
          id: item.id,
          category: (item.category || 'OTHER').toString().trim(),
          title: { da: item.title_da, en: item.title_en, el: item.title_el },
          desc: { da: item.desc_da, en: item.desc_en, el: item.desc_el },
          priceTakeaway: Number(item.price_takeaway ?? 0),
          priceDelivery: Number(item.price_delivery ?? item.price_takeaway ?? 0),
          popular: Boolean(item.popular),
          vegetarian: Boolean(item.vegetarian),
          featured: Boolean(item.featured),
          isAvailable: item.is_available !== false,
          sortOrder: Number(item.sort_order ?? 999),
          imagePath: item.image_path,
          raw: item,
        }))
      );
    }

    if (hoursData) setStoreHours(hoursData);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchLiveData();

    const channel = supabase
      .channel('landing_live_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items' }, fetchLiveData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_hours' }, fetchLiveData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'category_translations' }, fetchLiveData)
      .subscribe();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') fetchLiveData();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      supabase.removeChannel(channel);
    };
  }, [fetchLiveData]);

  useEffect(() => {
    let active = true;
    fetch('/api/google-reviews')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (typeof data.rating === 'number') setGoogleRating(data.rating);
        if (typeof data.userRatingCount === 'number') setGoogleReviewCount(data.userRatingCount);
        if (Array.isArray(data.reviews)) setGoogleReviews(data.reviews.slice(0, 3));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = selectedItem ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedItem]);

  const scheduleStatus = useMemo(() => {
    if (!storeHours.length) return { isOpen: false, nextOpenLabel: '' };
    const now = new Date();
    const todayDbDay = now.getDay() === 0 ? 7 : now.getDay();
    const nowMin = now.getHours() * 60 + now.getMinutes();

    const todayRow = storeHours.find((d) => Number(d.day_of_week) === todayDbDay);
    if (todayRow && !todayRow.is_closed) {
      const openMin = parseMinutes(todayRow.open_time);
      const closeMinRaw = parseMinutes(todayRow.close_time);
      if (openMin !== null && closeMinRaw !== null) {
        let closeMin = closeMinRaw;
        if (closeMin <= openMin) closeMin += 24 * 60;
        if (nowMin >= openMin && nowMin <= closeMin) return { isOpen: true, nextOpenLabel: '' };
        if (nowMin < openMin) {
          return { isOpen: false, nextOpenLabel: String(todayRow.open_time).slice(0, 5) };
        }
      }
    }

    for (let offset = 1; offset <= 7; offset++) {
      const nextDay = ((todayDbDay - 1 + offset) % 7) + 1;
      const row = storeHours.find((d) => Number(d.day_of_week) === nextDay);
      if (row && !row.is_closed && row.open_time) {
        const dayPrefix = offset === 1 ? '' : `${t.days[nextDay - 1]} `;
        return { isOpen: false, nextOpenLabel: `${dayPrefix}${String(row.open_time).slice(0, 5)}` };
      }
    }
    return { isOpen: false, nextOpenLabel: '' };
  }, [storeHours, t.days]);

  const statusText = useMemo(() => {
    if (scheduleStatus.isOpen) return t.openNow;
    if (!scheduleStatus.nextOpenLabel) return t.closedNow;
    return `${t.closedNow} · ${t.opensAtPrefix} ${scheduleStatus.nextOpenLabel}`;
  }, [scheduleStatus, t]);

  const featuredItems = useMemo(() => {
    const picked = menuItems.filter((item) => item.popular || item.featured);
    return (picked.length > 0 ? picked : menuItems).slice(0, 4);
  }, [menuItems]);

  const quizMatch = useMemo(() => {
    if (!menuItems.length) return null;
    const hay = (item: any) =>
      `${item.title?.en || ''} ${item.title?.da || ''} ${item.title?.el || ''} ${item.desc?.en || ''} ${item.desc?.da || ''} ${item.category || ''}`.toLowerCase();
    const findByTerms = (terms: string[]) =>
      menuItems.find((item) => terms.some((term) => hay(item).includes(term)));

    if (hunger === 'hungry') return findByTerms(['pita club', 'club pita', 'club']) || menuItems[0];
    if (hunger === 'sides') return findByTerms(['combo', 'kombo']) || menuItems[0];
    if (hunger === 'two') {
      return (
        findByTerms(['μενού για 2', 'menu for 2', 'til 2', 'for 2', '2 personer', 'duo']) ||
        menuItems[0]
      );
    }
    if (mood === 'veg') return menuItems.find((i) => i.vegetarian) || findByTerms(['halloumi', 'veg']) || menuItems[0];
    if (mood === 'chicken') return findByTerms(['chicken', 'kylling', 'κοτόπουλο']) || menuItems[0];
    if (mood === 'bacon') return findByTerms(['bacon', 'μπέικον']) || menuItems[0];
    return findByTerms(['gyros', 'pork', 'svine', 'γύρος']) || menuItems[0];
  }, [menuItems, mood, hunger]);

  const groupedCategories = useMemo(() => {
    const rawCats = Array.from(
      new Set(menuItems.map((item) => normalizeCategoryKey(item.category)).filter(Boolean))
    );
    const sortedCats = rawCats.sort((a, b) => {
      const orderA = categoryMap[a]?.sort_order ?? 999;
      const orderB = categoryMap[b]?.sort_order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      return a.localeCompare(b);
    });
    return sortedCats
      .map((key) => ({
        key,
        label: translateCategory(key, lang, categoryMap),
        items: menuItems
          .filter((item) => normalizeCategoryKey(item.category) === key)
          .sort((a, b) => a.sortOrder - b.sortOrder),
      }))
      .filter((g) => g.items.length > 0);
  }, [menuItems, categoryMap, lang]);

  useEffect(() => {
    if (groupedCategories.length > 0 && !activeCategory) {
      setActiveCategory(groupedCategories[0].key);
    }
  }, [groupedCategories, activeCategory]);

  const scrollToCategory = (catKey: string) => {
    setActiveCategory(catKey);
    setIsCategoryDropdownOpen(false);
    const el = document.getElementById(`landing-cat-${catKey}`);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 116;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  };

  const adjustSumQty = (itemId: string | number, delta: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const key = String(itemId);
    setSumQuantities((prev) => {
      const nextQty = Math.max(0, (prev[key] || 0) + delta);
      const copy = { ...prev };
      if (nextQty === 0) delete copy[key];
      else copy[key] = nextQty;
      return copy;
    });
  };

  const selectedSumRows = useMemo(() => {
    return Object.entries(sumQuantities)
      .map(([id, qty]) => {
        const item = menuItems.find((m) => String(m.id) === id);
        if (!item || qty <= 0) return null;
        return { item, qty };
      })
      .filter(Boolean) as Array<{ item: any; qty: number }>;
  }, [sumQuantities, menuItems]);

  const hellasSum = selectedSumRows.reduce((acc, { item, qty }) => acc + item.priceTakeaway * qty, 0);
  const woltSum = selectedSumRows.reduce((acc, { item, qty }) => acc + item.priceDelivery * qty, 0);
  const savingsDkk = Math.max(0, woltSum - hellasSum);
  const savingsPct = woltSum > 0 ? Math.round((savingsDkk / woltSum) * 100) : 0;

  const handleProceedToOrder = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (selectedSumRows.length === 0) return;
    e.preventDefault();
    try {
      const draftCart = selectedSumRows.map(({ item, qty }) => ({
        cartId: `landing-${item.id}`,
        quantity: qty,
        item: {
          ...(item.raw || {}),
          id: item.id,
          title_da: item.title?.da,
          title_en: item.title?.en,
          title_el: item.title?.el,
          price_takeaway: item.priceTakeaway,
          price_delivery: item.priceDelivery,
          final_price: item.priceTakeaway,
          selectedOptions: [],
          note: '',
        },
      }));
      localStorage.setItem(DRAFT_CART_STORAGE_KEY, JSON.stringify(draftCart));
    } catch {}
    window.location.href = '/order';
  };

  const currentActiveKey = activeCategory || groupedCategories[0]?.key || '';
  const totalSumCount = selectedSumRows.reduce((s, r) => s + r.qty, 0);

  return (
    <div className="min-h-screen bg-[#E6F6FC] text-[#0C2D48] font-sans pb-24 md:pb-12">
      {/* COMPACT NAV */}
      <nav className="sticky top-0 z-50 bg-[#E6F6FC]/95 backdrop-blur-md border-b border-[#BAE6FD]">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-3">
          <a href="#" className="flex items-center gap-2 shrink-0">
            <Image
              src="/logo.png"
              alt="Hellas Aalborg"
              width={38}
              height={38}
              priority
              className="rounded-full object-contain bg-white p-0.5 border border-[#BAE6FD]"
            />
            <span className="font-black tracking-tight text-[#0C2D48] text-sm sm:text-base whitespace-nowrap">
              Hellas Aalborg
            </span>
          </a>

          <div className="hidden md:flex items-center gap-6 font-bold text-sm text-[#0C2D48]">
            <a href="#menu" className="hover:text-[#0284C7]">{t.menu}</a>
            <a href="#picker" className="hover:text-[#0284C7]">{t.yourSum}</a>
            <a href="#reviews" className="hover:text-[#0284C7]">{t.reviewsNav}</a>
            <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="hover:text-[#0284C7]">
              {t.location}
            </a>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-white rounded-full p-0.5 border border-[#BAE6FD]">
              {(['da', 'en', 'el'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2 py-1 rounded-full text-[11px] font-black uppercase ${
                    lang === code ? 'bg-[#0284C7] text-white' : 'text-[#0C2D48]/70'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <a
              href="/order"
              onClick={handleProceedToOrder}
              className="hidden md:inline-flex bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold text-sm px-4 py-2 rounded-full whitespace-nowrap"
            >
              {t.orderTakeaway}
            </a>
          </div>
        </div>
      </nav>

      {/* MOBILE-FIRST CENTERED HERO + SWIPE STRIP */}
      <header className="max-w-6xl mx-auto px-4 md:px-6 pt-7 pb-8 text-center">
        <div className="inline-flex items-center gap-2 bg-white border border-[#BAE6FD] px-3 py-1 rounded-full text-[11px] font-extrabold mb-4">
          <span className={`w-2 h-2 rounded-full ${scheduleStatus.isOpen ? 'bg-emerald-500' : 'bg-rose-600'}`} />
          <span>{statusText}</span>
          {googleRating && (
            <>
              <span className="text-[#0C2D48]/30">·</span>
              <span className="text-[#0E7490]">★ {googleRating.toFixed(1)}</span>
            </>
          )}
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#0C2D48] max-w-3xl mx-auto leading-[1.08] mb-3">
          {t.heroTitle}
        </h1>
        <p className="text-sm sm:text-base text-[#0C2D48]/75 max-w-xl mx-auto mb-5">
          {t.heroSubtitle}{' '}
          <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="underline font-bold text-[#0E7490]">
            {t.addressText}
          </a>
          .
        </p>

        <div className="flex justify-center gap-2.5 mb-7">
          <a
            href="/order"
            onClick={handleProceedToOrder}
            className="min-h-[44px] inline-flex items-center justify-center bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold text-sm px-6 py-2.5 rounded-full shadow-sm"
          >
            {t.orderTakeaway}
          </a>
          <a
            href="#menu"
            className="min-h-[44px] inline-flex items-center justify-center bg-white hover:bg-[#F4FAFF] text-[#0C2D48] border border-[#0284C7]/35 font-extrabold text-sm px-5 py-2.5 rounded-full"
          >
            {t.seeMenu}
          </a>
        </div>

        {/* Horizontal swipe gallery on mobile, 3-col grid on desktop */}
        <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3 sm:overflow-visible no-scrollbar">
          {HERO_GALLERY.map((photo) => (
            <figure
              key={photo.src}
              className="snap-start shrink-0 w-[72vw] sm:w-auto bg-white rounded-2xl p-2 border border-[#BAE6FD] shadow-sm text-left"
            >
              <div className="aspect-[16/10] sm:aspect-[4/3] rounded-xl overflow-hidden bg-[#F4FAFF]">
                {!brokenGallery[photo.src] && (
                  <img
                    src={photo.src}
                    alt={photo.caption[lang]}
                    onError={() => setBrokenGallery((prev) => ({ ...prev, [photo.src]: true }))}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <figcaption className="px-1.5 pt-2 pb-0.5 text-xs font-extrabold text-[#0C2D48]">
                {photo.caption[lang]}
              </figcaption>
            </figure>
          ))}
        </div>
      </header>

      {/* COMPACT PERKS */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pb-8">
        <div className="flex overflow-x-auto gap-3 pb-1 md:grid md:grid-cols-3 md:overflow-visible no-scrollbar">
          {t.perks.map((perk) => (
            <div
              key={perk.title}
              className="shrink-0 w-60 md:w-auto bg-white/90 border border-[#BAE6FD] rounded-2xl p-4"
            >
              <h2 className="text-xs font-black text-[#0E7490] uppercase tracking-wider mb-0.5">
                {perk.title}
              </h2>
              <p className="text-xs text-[#0C2D48]/80">{perk.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MOST ORDERED */}
      <section className="bg-white/75 border-y border-[#BAE6FD] py-10">
        <div className="max-w-6xl mx-auto px-4 md:px-6">
          <div className="flex items-end justify-between gap-2 mb-5">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0C2D48]">{t.featuredTitle}</h2>
              <p className="text-xs sm:text-sm text-[#0C2D48]/70">{t.featuredSub}</p>
            </div>
            <a href="#menu" className="text-xs sm:text-sm font-extrabold text-[#0284C7] shrink-0">
              {t.seeMenu} →
            </a>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {featuredItems.map((item) => {
              const title = item.title?.[lang] || item.title?.da || 'Hellas Dish';
              const mainPrice = menuType === 'takeaway' ? item.priceTakeaway : item.priceDelivery;
              const altPrice = menuType === 'takeaway' ? item.priceDelivery : item.priceTakeaway;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="text-left group bg-white rounded-2xl p-3 border border-[#BAE6FD] hover:border-[#0284C7]/60 shadow-sm flex flex-col"
                >
                  <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F4FAFF] mb-2.5">
                    {item.imagePath && (
                      <img
                        src={`${SUPABASE_IMAGE_URL}${item.imagePath}`}
                        alt={title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    )}
                  </div>
                  <h3 className="font-black text-sm text-[#0C2D48] line-clamp-1">{title}</h3>
                  <div className="flex items-baseline justify-between pt-1.5 mt-auto">
                    <span className="font-black text-xs sm:text-sm text-[#0369A1]">DKK {mainPrice}</span>
                    {item.priceTakeaway !== item.priceDelivery && (
                      <span className="text-[10px] font-bold text-[#0C2D48]/55 line-through">
                        {altPrice}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* PICKER & SUM (TABBED ON MOBILE, SPLIT ON DESKTOP) */}
      <section id="picker" className="py-10 max-w-6xl mx-auto px-4 md:px-6">
        <div className="lg:hidden flex bg-white p-1 rounded-2xl border border-[#BAE6FD] mb-4">
          <button
            type="button"
            onClick={() => setMobilePickerTab('quiz')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase ${
              mobilePickerTab === 'quiz' ? 'bg-[#0284C7] text-white' : 'text-[#0C2D48]'
            }`}
          >
            {t.pickerTabQuiz}
          </button>
          <button
            type="button"
            onClick={() => setMobilePickerTab('sum')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase ${
              mobilePickerTab === 'sum' ? 'bg-[#0284C7] text-white' : 'text-[#0C2D48]'
            }`}
          >
            {t.pickerTabSum} ({totalSumCount})
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div
            className={`${
              mobilePickerTab === 'quiz' ? 'block' : 'hidden'
            } lg:block lg:col-span-6 bg-white rounded-3xl p-5 sm:p-7 border border-[#BAE6FD] shadow-sm`}
          >
            <h2 className="text-xl sm:text-2xl font-black text-[#0C2D48] mb-4">{t.quizTitle}</h2>

            <p className="text-[11px] font-black uppercase tracking-wider text-[#0E7490] mb-2">
              {t.quizMoodLabel}
            </p>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {t.moods.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMood(m.id)}
                  className={`min-h-[42px] px-3 rounded-xl font-extrabold text-xs sm:text-sm border ${
                    mood === m.id
                      ? 'bg-[#0284C7] text-white border-[#0284C7]'
                      : 'bg-[#F4FAFF] text-[#0C2D48] border-[#BAE6FD]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <p className="text-[11px] font-black uppercase tracking-wider text-[#0E7490] mb-2">
              {t.quizHungerLabel}
            </p>
            <div className="grid grid-cols-2 gap-2 mb-5">
              {t.hungers.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setHunger(h.id)}
                  className={`min-h-[42px] px-3 rounded-xl font-extrabold text-xs sm:text-sm border ${
                    hunger === h.id
                      ? 'bg-[#0284C7] text-white border-[#0284C7]'
                      : 'bg-[#F4FAFF] text-[#0C2D48] border-[#BAE6FD]'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>

            {quizMatch && (
              <div className="flex items-center justify-between gap-3 bg-[#F4FAFF] border border-[#BAE6FD] rounded-2xl p-3.5">
                <div className="min-w-0">
                  <div className="text-sm font-black text-[#0C2D48] truncate">
                    {quizMatch.title?.[lang] || quizMatch.title?.da}
                  </div>
                  <div className="text-xs font-bold text-[#0E7490]">
                    DKK {quizMatch.priceTakeaway}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => adjustSumQty(quizMatch.id, 1, e)}
                  className="min-h-[40px] bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold text-xs px-4 rounded-xl shrink-0"
                >
                  {t.addToSum}
                </button>
              </div>
            )}
          </div>

          <div
            className={`${
              mobilePickerTab === 'sum' ? 'block' : 'hidden'
            } lg:block lg:col-span-6 bg-white rounded-3xl p-5 sm:p-7 border border-[#BAE6FD] shadow-sm`}
          >
            <div className="flex items-center justify-between gap-3 mb-2">
              <h3 className="text-xl sm:text-2xl font-black text-[#0C2D48]">{t.yourSum}</h3>
              {selectedSumRows.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSumQuantities({})}
                  className="text-xs font-extrabold underline text-[#0E7490]"
                >
                  {t.resetSum}
                </button>
              )}
            </div>
            <p className="text-xs text-[#0C2D48]/65 mb-4">{t.compareNote}</p>

            <div className="space-y-2 border-y border-[#BAE6FD] py-3 mb-4 min-h-[96px]">
              {selectedSumRows.length === 0 ? (
                <p className="text-xs sm:text-sm text-[#0C2D48]/65 py-6 text-center">{t.emptySum}</p>
              ) : (
                selectedSumRows.map(({ item, qty }) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 bg-[#F4FAFF] rounded-xl px-3 py-2 border border-[#BAE6FD]"
                  >
                    <span className="font-bold text-xs sm:text-sm truncate">
                      {item.title?.[lang] || item.title?.da}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex items-center bg-white rounded-lg border border-[#BAE6FD]">
                        <button type="button" onClick={() => adjustSumQty(item.id, -1)} className="w-8 h-8 font-black">
                          −
                        </button>
                        <span className="px-1.5 text-xs font-black">{qty}</span>
                        <button type="button" onClick={() => adjustSumQty(item.id, 1)} className="w-8 h-8 font-black">
                          +
                        </button>
                      </div>
                      <span className="font-black text-xs sm:text-sm min-w-[58px] text-right">
                        {item.priceTakeaway * qty} kr.
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-baseline justify-between mb-1">
              <span className="text-sm font-black text-[#0C2D48]">{t.atHellas}</span>
              <span className="text-2xl font-black text-[#0369A1]">DKK {hellasSum}</span>
            </div>
            <div className="flex justify-between text-xs text-[#0C2D48]/65 mb-3">
              <span>{t.sameOnWolt}</span>
              <span className="line-through">DKK {woltSum}</span>
            </div>

            {savingsDkk > 0 && (
              <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl px-3.5 py-2 mb-3 flex items-center justify-between text-xs font-black">
                <span>{t.savePrefix} DKK {savingsDkk} {t.saveSuffix}</span>
                {savingsPct > 0 && <span>-{savingsPct}%</span>}
              </div>
            )}

            <a
              href="/order"
              onClick={handleProceedToOrder}
              className="min-h-[44px] flex items-center justify-center w-full bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold text-sm py-3 rounded-xl"
            >
              {t.goToOrder}
            </a>
            <p className="text-[11px] text-center text-[#0C2D48]/60 mt-2">{t.pickOnOrder}</p>
          </div>
        </div>
      </section>

      {/* LIVE MENU */}
      <section id="menu" className="py-10 max-w-6xl mx-auto px-4 md:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#0C2D48]">{t.menuTitle}</h2>
            <p className="text-xs sm:text-sm text-[#0C2D48]/70 mt-0.5">{t.menuDesc}</p>
          </div>

          <div className="inline-flex bg-white p-1 rounded-full border border-[#BAE6FD] self-start">
            <button
              type="button"
              onClick={() => setMenuType('takeaway')}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold ${
                menuType === 'takeaway' ? 'bg-[#0284C7] text-white' : 'text-[#0C2D48]'
              }`}
            >
              {t.tabTakeaway}
            </button>
            <button
              type="button"
              onClick={() => setMenuType('wolt')}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold ${
                menuType === 'wolt' ? 'bg-[#0E7490] text-white' : 'text-[#0C2D48]'
              }`}
            >
              {t.tabDelivery}
            </button>
          </div>
        </div>

        {!isLoading && groupedCategories.length > 0 && (
          <div className="sticky top-16 z-30 bg-[#E6F6FC]/95 backdrop-blur-md py-2.5 mb-6 border-b border-[#BAE6FD]">
            <div className="relative max-w-xs">
              <button
                type="button"
                onClick={() => setIsCategoryDropdownOpen((p) => !p)}
                className="w-full min-h-[42px] bg-white border border-[#BAE6FD] rounded-xl px-3.5 py-2 text-xs sm:text-sm font-extrabold text-[#0C2D48] flex items-center justify-between"
              >
                <span className="truncate">
                  {t.categoryLabel}: {translateCategory(currentActiveKey, lang, categoryMap)}
                </span>
                <span>▼</span>
              </button>
              {isCategoryDropdownOpen && (
                <div className="absolute left-0 mt-2 w-full max-h-64 overflow-y-auto rounded-xl bg-white border border-[#BAE6FD] shadow-xl py-1 z-40">
                  {groupedCategories.map((g) => (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => scrollToCategory(g.key)}
                      className="w-full px-4 py-2.5 text-left text-sm font-bold text-[#0C2D48] hover:bg-[#F4FAFF] flex justify-between"
                    >
                      <span>{g.label}</span>
                      <span className="text-xs opacity-60">{g.items.length}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="py-14 text-center font-extrabold text-[#0C2D48]">Loading menu...</div>
        ) : (
          <div className="space-y-8">
            {groupedCategories.map((group) => (
              <div key={group.key} id={`landing-cat-${group.key}`} className="scroll-mt-32">
                <h3 className="text-xl sm:text-2xl font-black text-[#0C2D48] border-b border-[#BAE6FD] pb-2 mb-3">
                  {group.label}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {group.items.map((item) => {
                    const title = item.title?.[lang] || item.title?.da;
                    const desc = item.desc?.[lang] || item.desc?.da;
                    const price = menuType === 'takeaway' ? item.priceTakeaway : item.priceDelivery;
                    const altPrice = menuType === 'takeaway' ? item.priceDelivery : item.priceTakeaway;
                    const qty = sumQuantities[String(item.id)] || 0;

                    return (
                      <div
                        key={item.id}
                        onClick={() => item.isAvailable && setSelectedItem(item)}
                        className={`bg-white rounded-2xl p-3.5 sm:p-4 border border-[#BAE6FD] flex items-start justify-between gap-3 ${
                          item.isAvailable ? 'cursor-pointer hover:bg-[#F4FAFF]' : 'opacity-60 grayscale'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          {item.imagePath && (
                            <img
                              src={`${SUPABASE_IMAGE_URL}${item.imagePath}`}
                              alt={title}
                              className="w-16 h-16 rounded-xl object-cover border border-[#BAE6FD] shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap gap-1 mb-0.5">
                              {!item.isAvailable && (
                                <span className="text-[9px] font-black uppercase bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full">
                                  SOLD OUT
                                </span>
                              )}
                              {item.popular && (
                                <span className="text-[9px] font-black uppercase bg-[#E6F6FC] text-[#0E7490] px-2 py-0.5 rounded-full">
                                  {t.popular}
                                </span>
                              )}
                              {item.vegetarian && (
                                <span className="text-[9px] font-black uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                                  {t.veg}
                                </span>
                              )}
                            </div>
                            <h4 className="font-black text-sm sm:text-base text-[#0C2D48]">{title}</h4>
                            {desc && <p className="text-xs text-[#0C2D48]/70 line-clamp-2 mt-0.5">{desc}</p>}
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <div className="text-right">
                            <div className="font-black text-sm text-[#0C2D48]">DKK {price}</div>
                            {item.priceTakeaway !== item.priceDelivery && (
                              <div className="text-[10px] font-bold text-[#0C2D48]/55 line-through">
                                {altPrice} DKK
                              </div>
                            )}
                          </div>

                          {item.isAvailable &&
                            (qty === 0 ? (
                              <button
                                type="button"
                                onClick={(e) => adjustSumQty(item.id, 1, e)}
                                className="min-h-[34px] bg-[#E6F6FC] hover:bg-[#BAE6FD] text-[#0C2D48] text-[11px] font-black px-3 rounded-lg"
                              >
                                {t.addToSum}
                              </button>
                            ) : (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center bg-[#0284C7] text-white rounded-lg text-xs font-black"
                              >
                                <button type="button" onClick={(e) => adjustSumQty(item.id, -1, e)} className="w-8 h-8">
                                  −
                                </button>
                                <span className="px-1.5">{qty}</span>
                                <button type="button" onClick={(e) => adjustSumQty(item.id, 1, e)} className="w-8 h-8">
                                  +
                                </button>
                              </div>
                            ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-center text-[#0C2D48]/65 mt-8">{t.allergies}</p>
      </section>

      {/* REVIEWS */}
      <section id="reviews" className="py-10 bg-white border-y border-[#BAE6FD]">
        <div className="max-w-6xl mx-auto px-4 md:px-6">
          <div className="flex items-end justify-between gap-3 mb-5">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0C2D48]">{t.reviewsTitle}</h2>
              <p className="text-xs sm:text-sm text-[#0C2D48]/70">
                {googleRating ? `★ ${googleRating.toFixed(1)}` : '★ Google'}
                {googleReviewCount ? ` (${googleReviewCount})` : ''} — {t.reviewsSub}
              </p>
            </div>
            <a
              href={GOOGLE_REVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#0284C7] text-white font-extrabold text-xs px-4 py-2.5 rounded-full shrink-0"
            >
              {t.writeReview}
            </a>
          </div>

          {googleReviews.length > 0 ? (
            <div className="flex overflow-x-auto gap-3 pb-1 md:grid md:grid-cols-3 md:overflow-visible no-scrollbar">
              {googleReviews.map((rev, i) => (
                <div key={`${rev.author}-${i}`} className="shrink-0 w-72 md:w-auto bg-[#F4FAFF] border border-[#BAE6FD] rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-black text-xs sm:text-sm text-[#0C2D48]">{rev.author}</span>
                    <span className="text-amber-500 font-black text-xs">
                      {'★'.repeat(Math.max(1, Math.min(5, Math.round(rev.rating || 5))))}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#0C2D48]/85 leading-relaxed">{rev.text}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#F4FAFF] border border-[#BAE6FD] rounded-2xl p-4 flex items-center justify-between gap-4">
              <p className="text-xs sm:text-sm font-bold text-[#0C2D48]/80">{t.reviewsSub}</p>
              <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="underline font-extrabold text-xs text-[#0E7490]">
                Maps →
              </a>
            </div>
          )}
        </div>
      </section>

      {/* STORY, HOURS & CATERING */}
      <section className="py-10 max-w-6xl mx-auto px-4 md:px-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white rounded-3xl p-6 border border-[#BAE6FD] shadow-sm">
            <h2 className="text-2xl sm:text-3xl font-black text-[#0C2D48] mb-2">{t.storyTitle}</h2>
            <p className="text-sm sm:text-base text-[#0C2D48]/80 mb-4">{t.storyDesc}</p>
            <a href="#menu" className="inline-flex bg-[#0284C7] text-white font-extrabold px-5 py-2.5 rounded-full text-xs sm:text-sm">
              {t.moreAboutFood}
            </a>
          </div>

          <div className="bg-[#0284C7] rounded-3xl p-6 text-white">
            <h2 className="text-xl sm:text-2xl font-black mb-1.5">{t.cateringTitle}</h2>
            <p className="text-xs sm:text-sm text-white/90 mb-4">{t.cateringDesc}</p>
            <div className="flex flex-wrap gap-2.5">
              <a href="tel:+4542177754" className="bg-white text-[#0C2D48] font-extrabold px-5 py-2.5 rounded-full text-xs sm:text-sm">
                {t.getQuote}
              </a>
              <a href="tel:+4542177754" className="border border-white/60 text-white font-extrabold px-5 py-2.5 rounded-full text-xs sm:text-sm">
                {t.callStore}
              </a>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-[#BAE6FD] shadow-sm">
          <h2 className="text-xl sm:text-2xl font-black text-[#0C2D48] mb-1">{t.openHeading}</h2>
          <p className="text-xs font-bold text-[#0E7490] mb-3">{t.nightSub}</p>
          <div className="bg-[#F4FAFF] border border-[#BAE6FD] rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#0C2D48] mb-4">
            {t.holidayBanner}
          </div>
          <ul className="space-y-2 text-xs sm:text-sm">
            {Array.from({ length: 7 }, (_, idx) => idx + 1).map((dayNum) => {
              const row = storeHours.find((d) => Number(d.day_of_week) === dayNum);
              const isClosed = row ? Boolean(row.is_closed) : false;
              const label = isClosed
                ? t.closedDay
                : row
                ? `${String(row.open_time).slice(0, 5)}–${String(row.close_time).slice(0, 5)}`
                : dayNum === 5 || dayNum === 6
                ? '17:00–05:00'
                : dayNum === 7
                ? '17:00–22:00'
                : '16:00–22:00';
              return (
                <li key={dayNum} className="flex justify-between border-b border-[#BAE6FD]/60 pb-1.5 last:border-0">
                  <span className="font-bold text-[#0C2D48]">{t.days[dayNum - 1]}</span>
                  <span className={isClosed ? 'text-rose-700 font-extrabold' : 'font-semibold text-[#0E7490]'}>
                    {label}
                  </span>
                </li>
              );
            })}
          </ul>
          <a
            href={MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 block text-center bg-[#F4FAFF] text-[#0C2D48] border border-[#BAE6FD] font-extrabold py-2.5 rounded-xl text-xs sm:text-sm"
          >
            {t.findUs}
          </a>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-10 bg-white border-t border-[#BAE6FD]">
        <div className="max-w-4xl mx-auto px-4 md:px-6">
          <h2 className="text-xl sm:text-2xl font-black text-[#0C2D48] mb-4">{t.faqTitle}</h2>
          <div className="divide-y divide-[#BAE6FD] border-y border-[#BAE6FD]">
            {t.faqs.map((faq, idx) => {
              const open = openFaqIdx === idx;
              return (
                <div key={faq.q} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(open ? null : idx)}
                    className="w-full flex items-center justify-between text-left font-extrabold text-sm sm:text-base text-[#0C2D48]"
                  >
                    <span>{faq.q}</span>
                    <span className="text-xl leading-none">{open ? '−' : '+'}</span>
                  </button>
                  {open && <p className="text-xs sm:text-sm text-[#0C2D48]/75 mt-1.5">{faq.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer id="location" className="bg-[#0C2D48] text-white pt-10 pb-24 md:pb-8">
        <div className="max-w-6xl mx-auto px-4 md:px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <Image src="/logo.png" alt="Hellas Aalborg" width={48} height={48} className="rounded-full bg-white p-0.5 mb-2" />
            <p className="text-xs sm:text-sm font-bold">{t.addressText}</p>
            <a href="tel:+4542177754" className="underline text-xs sm:text-sm text-[#7DD3FC] block mt-1">
              42 17 77 54
            </a>
          </div>
          <div>
            <h3 className="font-black text-xs uppercase tracking-wider mb-2">{t.foodHeading}</h3>
            <ul className="space-y-1 text-xs sm:text-sm text-white/85">
              <li><a href="/order" onClick={handleProceedToOrder} className="underline">{t.orderTakeaway}</a></li>
              <li><a href="#menu" className="underline">{t.menuLink}</a></li>
              <li><a href="#reviews" className="underline">{t.reviewsNav}</a></li>
              <li><a href={WOLT_URL} target="_blank" rel="noopener noreferrer" className="underline">{t.orderWolt}</a></li>
            </ul>
          </div>
          <div className="flex md:justify-end items-end text-[11px] text-white/65">
            <span>© {new Date().getFullYear()} Nordic-mythos 1 ApS · CVR: 46414373</span>
          </div>
        </div>
      </footer>

      {/* MOBILE STICKY BAR */}
      <div className="md:hidden fixed bottom-3 left-3 right-3 z-40 bg-[#0284C7] rounded-full p-1.5 shadow-xl flex items-center gap-2">
        <a
          href="/order"
          onClick={handleProceedToOrder}
          className="min-h-[44px] flex-1 bg-white text-[#0C2D48] font-black text-sm px-4 rounded-full flex items-center justify-center gap-2"
        >
          <span>{t.orderTakeaway}</span>
          {totalSumCount > 0 && (
            <span className="bg-[#0284C7] text-white text-[11px] px-2 py-0.5 rounded-full">
              {totalSumCount}
            </span>
          )}
        </a>
        <a href="tel:+4542177754" aria-label="Call" className="w-11 h-11 rounded-full bg-white text-[#0284C7] flex items-center justify-center font-black shrink-0">
          ☎
        </a>
      </div>

      {/* ITEM MODAL */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-[100] bg-[#0C2D48]/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bg-white text-[#0C2D48] rounded-3xl max-w-lg w-full max-h-[90dvh] overflow-y-auto shadow-2xl border border-[#BAE6FD]"
            onClick={(e) => e.stopPropagation()}
          >
            {selectedItem.imagePath && (
              <div className="h-52 sm:h-56 bg-[#F4FAFF] relative shrink-0">
                <img
                  src={`${SUPABASE_IMAGE_URL}${selectedItem.imagePath}`}
                  alt={selectedItem.title?.[lang] || selectedItem.title?.da}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 text-[#0C2D48] font-black shadow"
                >
                  ✕
                </button>
              </div>
            )}
            <div className="p-5 sm:p-6">
              <div className="text-xs font-black uppercase text-[#0E7490] mb-1">
                {translateCategory(selectedItem.category, lang, categoryMap)}
              </div>
              <h3 className="text-xl sm:text-2xl font-black mb-1.5">
                {selectedItem.title?.[lang] || selectedItem.title?.da}
              </h3>
              <p className="text-xs sm:text-sm text-[#0C2D48]/80 mb-4">
                {selectedItem.desc?.[lang] || selectedItem.desc?.da}
              </p>
              <div className="flex items-center justify-between border-t border-[#BAE6FD] pt-4 gap-3">
                <div>
                  <div className="text-xl sm:text-2xl font-black text-[#0369A1]">
                    DKK {menuType === 'takeaway' ? selectedItem.priceTakeaway : selectedItem.priceDelivery}
                  </div>
                  {selectedItem.priceTakeaway !== selectedItem.priceDelivery && (
                    <div className="text-xs font-bold text-[#0C2D48]/55 line-through">
                      {menuType === 'takeaway' ? selectedItem.priceDelivery : selectedItem.priceTakeaway} DKK
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => adjustSumQty(selectedItem.id, 1, e)}
                    className="min-h-[44px] border border-[#0284C7] text-[#0C2D48] font-extrabold px-3.5 rounded-full text-xs sm:text-sm"
                  >
                    {t.addToSum}
                  </button>
                  <a
                    href={menuType === 'wolt' ? WOLT_URL : '/order'}
                    target={menuType === 'wolt' ? '_blank' : undefined}
                    rel={menuType === 'wolt' ? 'noopener noreferrer' : undefined}
                    onClick={menuType === 'wolt' ? undefined : handleProceedToOrder}
                    className="min-h-[44px] inline-flex items-center bg-[#0284C7] text-white font-extrabold px-4 rounded-full text-xs sm:text-sm"
                  >
                    {menuType === 'wolt' ? t.orderWolt : t.orderTakeaway}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
