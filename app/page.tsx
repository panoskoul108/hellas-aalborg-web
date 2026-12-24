'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { supabase } from './supabase';
import { translateCategory, CategoryTranslationRow } from './utils/orderTranslations';

const WOLT_URL = 'https://wolt.com/da/dnk/aalborg/restaurant/hellas-food1';
const MAPS_URL = 'https://maps.app.goo.gl/yEVgUQ2z89xAqAdZ7';
const GOOGLE_REVIEW_URL = 'https://g.page/r/CaZD18AavndqEBM/review';
const SUPABASE_IMAGE_URL =
  'https://keolpijcsvwsrzkjqtkc.supabase.co/storage/v1/object/public/menu-images/';

const HERO_SLIDES = ['/foto1.jpg', '/foto2.jpg', '/foto3.jpg', '/foto4.jpg'];

interface GoogleReviewItem {
  author: string;
  rating: number;
  text: string;
  relativeTime?: string;
}

function StarRating({ rating, sizeClass = 'text-sm' }: { rating: number; sizeClass?: string }) {
  const safeRating = Math.max(0, Math.min(5, rating));
  const fillPct = (safeRating / 5) * 100;

  return (
    <span
      className={`relative inline-flex leading-none select-none ${sizeClass}`}
      aria-label={`${safeRating.toFixed(1)} out of 5 stars`}
    >
      <span className="text-[#BAE6FD]">★★★★★</span>
      <span
        className="absolute inset-y-0 left-0 overflow-hidden text-amber-500 whitespace-nowrap"
        style={{ width: `${fillPct}%` }}
      >
        ★★★★★
      </span>
    </span>
  );
}

const translations = {
  da: {
    menu: 'Menu',
    location: 'Find os',
    reviewsNav: 'Anmeldelser',
    orderWolt: 'Wolt',
    orderTakeaway: 'Bestil takeaway',
    seeMenu: 'Se menuen',
    openNow: 'Åben nu',
    closedNow: 'Lukket nu',
    opensAtPrefix: 'Åbner kl.',
    heroTitle: 'Hellas Aalborg — Ægte græsk køkken',
    heroSubtitle: 'Hele vores univers på Ved Stranden 21, 9000 Aalborg — og bedst pris ved direkte takeaway.',
    addressText: 'Ved Stranden 21, 9000 Aalborg',
    whyTitle: 'Hvorfor bestille direkte på vores site?',
    whySub: 'Hele butikken er samlet her, men takeaway via vores egen side giver dig den bedste værdi.',
    whyPoints: [
      {
        badge: 'Bedste pris',
        title: 'Lavere priser end Wolt',
        desc: 'Ingen markedsplads-tillæg på takeaway — du betaler direkte til køkkenet.',
      },
      {
        badge: 'Loyalitet',
        title: 'Point, saldo & velkomstfordele',
        desc: 'Optjen på dine ordrer og brug din konto direkte i checkout.',
      },
      {
        badge: 'Hurtigt & live',
        title: 'Live menu & direkte support',
        desc: 'Opdaterede retter, præcis afhentningstid og chat med butikken.',
      },
      {
        badge: 'Hele butikken',
        title: 'Mere end kun takeaway',
        desc: 'Se åbningstider, anmeldelser, events/catering og Wolt-link samlet ét sted.',
      },
    ],
    featuredTitle: 'Populære retter',
    featuredSub: 'Opdateres live fra køkkenet.',
    nightTitle: 'Åbningstider & nat-gyros',
    nightSub: 'Fredag og lørdag til kl. 05:00 · Øvrige dage til kl. 22:00.',
    holidayBanner: 'Juleferie: Lukket 23–24 december og 1–7 januar.',
    findUs: 'Åbn i Maps',
    menuTitle: 'Menu',
    menuDesc: 'Skift mellem Takeaway og Wolt — Takeaway-prisen vises altid.',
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
    storyDesc: 'Spyros og Nikolaos driver Hellas med græske råvarer, gæstfrihed og hurtig afhentning.',
    moreAboutFood: 'Gå til menu',
    faqTitle: 'Hurtig info',
    faqs: [
      { q: 'Hvor afhenter jeg?', a: 'Ved Stranden 21, 9000 Aalborg.' },
      { q: 'Hvorfor er takeaway billigere her?', a: 'Fordi vi ikke har Wolt-kommissioner på direkte bestillinger.' },
      { q: 'Har I vegetarisk?', a: 'Ja, bl.a. halloumi og grønt.' },
      { q: 'Åbningstider?', a: 'Man–tors 16–22, fre–lør 17–05, søn 17–22.' },
    ],
    openHeading: 'Åbningstider',
    days: ['Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag', 'Søndag'],
    closedDay: 'LUKKET',
    foodHeading: 'Sider',
    menuLink: 'Menu',
    privacyLink: 'Privatlivspolitik & Vilkår',
    cookieSettings: 'Cookie indstillinger',
    drawerTitle: 'Navigation',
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
    heroTitle: 'Hellas Aalborg — Real Greek kitchen',
    heroSubtitle: 'Our whole restaurant at Ved Stranden 21, 9000 Aalborg — best value on direct takeaway.',
    addressText: 'Ved Stranden 21, 9000 Aalborg',
    whyTitle: 'Why order directly on our site?',
    whySub: 'The whole store is here, while takeaway on our website saves you the most.',
    whyPoints: [
      {
        badge: 'Best value',
        title: 'Lower prices than Wolt',
        desc: 'No marketplace markups on takeaway — straight from our kitchen.',
      },
      {
        badge: 'Rewards',
        title: 'Points, balance & perks',
        desc: 'Earn on orders and manage your account right in checkout.',
      },
      {
        badge: 'Live & direct',
        title: 'Live menu & store chat',
        desc: 'Real-time availability, pickup timing, and direct help.',
      },
      {
        badge: 'Full store',
        title: 'More than takeaway',
        desc: 'Hours, Google reviews, catering quotes, and Wolt access in one place.',
      },
    ],
    featuredTitle: 'Popular dishes',
    featuredSub: 'Synced live from the kitchen.',
    nightTitle: 'Opening hours & late-night',
    nightSub: 'Fri–Sat until 05:00 · Other days until 22:00.',
    holidayBanner: 'Holiday hours: Closed Dec 23–24 and Jan 1–7.',
    findUs: 'Open Maps',
    menuTitle: 'Menu',
    menuDesc: 'Switch between Takeaway and Wolt — Takeaway price is always shown.',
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
    storyDesc: 'Spyros and Nikolaos run Hellas with Greek staples, hospitality, and quick pickup.',
    moreAboutFood: 'Browse menu',
    faqTitle: 'Quick info',
    faqs: [
      { q: 'Where is pickup?', a: 'Ved Stranden 21, 9000 Aalborg.' },
      { q: 'Why is takeaway cheaper here?', a: 'Direct orders avoid third-party delivery fees.' },
      { q: 'Vegetarian?', a: 'Yes, including halloumi and veg options.' },
      { q: 'Hours?', a: 'Mon–Thu 16–22, Fri–Sat 17–05, Sun 17–22.' },
    ],
    openHeading: 'Hours',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    closedDay: 'CLOSED',
    foodHeading: 'Pages',
    menuLink: 'Menu',
    privacyLink: 'Privacy Policy & Terms',
    cookieSettings: 'Cookie settings',
    drawerTitle: 'Navigation',
  },
  el: {
    menu: 'Μενού',
    location: 'Χάρτης',
    reviewsNav: 'Κριτικές',
    orderWolt: 'Wolt',
    orderTakeaway: 'Παραγγελία takeaway',
    seeMenu: 'Δες το μενού',
    openNow: 'Ανοιχτά τώρα',
    closedNow: 'Κλειστά τώρα',
    opensAtPrefix: 'Ανοίγει',
    heroTitle: 'Hellas Aalborg — Αυθεντική ελληνική κουζίνα',
    heroSubtitle: 'Όλο το κατάστημά μας στο Ved Stranden 21, 9000 Aalborg — πιο συμφέρουσα τιμή στο takeaway από το site.',
    addressText: 'Ved Stranden 21, 9000 Aalborg',
    whyTitle: 'Γιατί να παραγγείλετε από το site μας;',
    whySub: 'Η σελίδα αφορά όλο το κατάστημα, αλλά το takeaway μέσα από εδώ μας συμφέρει πολύ περισσότερο.',
    whyPoints: [
      {
        badge: 'Καλύτερη τιμή',
        title: 'Χαμηλότερες τιμές από Wolt',
        desc: 'Χωρίς προμήθειες πλατφόρμας στο takeaway — απευθείας από την κουζίνα μας.',
      },
      {
        badge: 'Προνόμια',
        title: 'Πόντοι, υπόλοιπο & λογαριασμός',
        desc: 'Κερδίζετε σε παραγγελίες και διαχειρίζεστε εύκολα το προφίλ σας.',
      },
      {
        badge: 'Άμεση εξυπηρέτηση',
        title: 'Live μενού & chat με το μαγαζί',
        desc: 'Ενημερωμένη διαθεσιμότητα, ώρα παραλαβής και άμεση επικοινωνία.',
      },
      {
        badge: 'Όλο το κατάστημα',
        title: 'Όχι μόνο takeaway',
        desc: 'Ωράριο, κριτικές Google, προσφορές catering και σύνδεσμος Wolt συγκεντρωμένα.',
      },
    ],
    featuredTitle: 'Δημοφιλή πιάτα',
    featuredSub: 'Συγχρονίζεται live με την κουζίνα.',
    nightTitle: 'Ωράριο & βραδινό',
    nightSub: 'Παρ–Σάβ έως 05:00 · Υπόλοιπες έως 22:00.',
    holidayBanner: 'Γιορτές: Κλειστά 23–24 Δεκ και 1–7 Ιαν.',
    findUs: 'Άνοιγμα Χάρτη',
    menuTitle: 'Μενού',
    menuDesc: 'Εναλλαγή Takeaway / Wolt — η τιμή Takeaway φαίνεται πάντα.',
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
    storyDesc: 'Ο Σπύρος και ο Νικόλαος λειτουργούν το Hellas με έμφαση στην ποιότητα και τη φιλοξενία.',
    moreAboutFood: 'Δες το μενού',
    faqTitle: 'Χρήσιμα',
    faqs: [
      { q: 'Πού παραλαμβάνω;', a: 'Ved Stranden 21, 9000 Aalborg.' },
      { q: 'Γιατί συμφέρει το takeaway από το site;', a: 'Αποφεύγονται οι προμήθειες τρίτων πλατφορμών.' },
      { q: 'Υπάρχει χορτοφαγικό;', a: 'Ναι, με χαλούμι και φυτικές επιλογές.' },
      { q: 'Ωράριο;', a: 'Δευ–Πεμ 16–22, Παρ–Σαβ 17–05, Κυρ 17–22.' },
    ],
    openHeading: 'Ωράριο',
    days: ['Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο', 'Κυριακή'],
    closedDay: 'ΚΛΕΙΣΤΑ',
    foodHeading: 'Σελίδες',
    menuLink: 'Μενού',
    privacyLink: 'Πολιτική Απορρήτου & Όροι',
    cookieSettings: 'Ρυθμίσεις cookies',
    drawerTitle: 'Πλοήγηση',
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
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [isTopDrawerOpen, setIsTopDrawerOpen] = useState(false);

  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, CategoryTranslationRow>>({});
  const [storeHours, setStoreHours] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [googleRating, setGoogleRating] = useState<number | null>(null);
  const [googleReviewCount, setGoogleReviewCount] = useState<number | null>(null);
  const [googleReviews, setGoogleReviews] = useState<GoogleReviewItem[]>([]);

  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [brokenSlides, setBrokenSlides] = useState<Record<string, boolean>>({});
  const [selectedItem, setSelectedItem] = useState<any>(null);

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

  const validHeroSlides = useMemo(
    () => HERO_SLIDES.filter((src) => !brokenSlides[src]),
    [brokenSlides]
  );

  useEffect(() => {
    validHeroSlides.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, [validHeroSlides]);

  useEffect(() => {
    if (validHeroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % validHeroSlides.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [validHeroSlides.length]);

  useEffect(() => {
    document.body.style.overflow = selectedItem ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedItem]);

  useEffect(() => {
    if (!isTopDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsTopDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTopDrawerOpen]);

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
      const y = el.getBoundingClientRect().top + window.scrollY - 124;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  };

  const renderPriceComparison = (priceTakeaway: number, priceDelivery: number) => {
    const showWoltStrike = Number(priceDelivery) > Number(priceTakeaway);

    return (
      <div className="text-right">
        <div className="font-black text-sm text-[#0C2D48]">DKK {priceTakeaway}</div>
        <div className="text-[10px] font-bold uppercase text-[#0E7490]">
          {t.takeawayLabel}
        </div>
        {showWoltStrike && (
          <div className="text-[11px] font-semibold text-[#0C2D48]/55 line-through mt-0.5">
            {t.deliveryLabel}: {priceDelivery} DKK
          </div>
        )}
      </div>
    );
  };

  const activeSlideIndex =
    validHeroSlides.length > 0 ? heroSlideIdx % validHeroSlides.length : 0;
  const currentActiveKey = activeCategory || groupedCategories[0]?.key || '';

  return (
    <div className="min-h-screen bg-[#E6F6FC] text-[#0C2D48] font-sans pb-24 md:pb-12">
      {/* TOP BAR WITH LARGER LOGO, FLAGS & 3-LINE TRIGGER */}
      <nav className="sticky top-0 z-50 bg-[#E6F6FC]/95 backdrop-blur-md border-b border-[#BAE6FD]">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-18 flex items-center justify-between gap-3">
          <a href="#" className="flex items-center gap-3 shrink-0">
            <Image
              src="/logo.png"
              alt="Hellas Aalborg"
              width={54}
              height={54}
              priority
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-contain bg-white p-0.5 border border-[#BAE6FD] shadow-sm"
            />
            <span className="font-black tracking-tight text-[#0C2D48] text-base sm:text-lg whitespace-nowrap">
              Hellas Aalborg
            </span>
          </a>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="flex items-center gap-1 text-base bg-white p-1 rounded-full border border-[#BAE6FD]">
              {(['da', 'en', 'el'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  aria-label={code.toUpperCase()}
                  className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${
                    lang === code ? 'bg-[#0284C7] text-white shadow-sm' : 'opacity-65 hover:opacity-100'
                  }`}
                >
                  {code === 'da' ? '🇩🇰' : code === 'en' ? '🇬🇧' : '🇬🇷'}
                </button>
              ))}
            </div>

            <Link
              href="/order"
              className="hidden sm:inline-flex min-h-[40px] items-center bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold text-xs sm:text-sm px-4 py-2 rounded-full whitespace-nowrap"
            >
              {t.orderTakeaway}
            </Link>

            <button
              type="button"
              onClick={() => setIsTopDrawerOpen((prev) => !prev)}
              aria-expanded={isTopDrawerOpen}
              aria-label="Open navigation"
              className="w-10 h-10 rounded-full bg-white hover:bg-[#F4FAFF] border border-[#BAE6FD] flex flex-col items-center justify-center gap-1 text-[#0C2D48] transition-colors"
            >
              <span className="w-4 h-0.5 bg-current rounded-full" />
              <span className="w-4 h-0.5 bg-current rounded-full" />
              <span className="w-4 h-0.5 bg-current rounded-full" />
            </button>
          </div>
        </div>
      </nav>

      {/* TOP SLIDE-DOWN SHEET / DROPDOWN */}
      {isTopDrawerOpen && (
        <div className="fixed inset-0 z-[70]">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setIsTopDrawerOpen(false)}
            className="fixed inset-0 bg-[#0C2D48]/40 backdrop-blur-[2px]"
          />
          <div className="relative z-10 bg-white border-b border-[#BAE6FD] shadow-2xl rounded-b-3xl">
            <div className="max-w-4xl mx-auto px-4 md:px-6 py-5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-black uppercase tracking-wider text-[#0E7490]">
                  {t.drawerTitle}
                </span>
                <button
                  type="button"
                  onClick={() => setIsTopDrawerOpen(false)}
                  className="w-8 h-8 rounded-full bg-[#F4FAFF] border border-[#BAE6FD] text-[#0C2D48] font-black text-sm flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Link
                  href="/order"
                  onClick={() => setIsTopDrawerOpen(false)}
                  className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold text-sm"
                >
                  <span>{t.orderTakeaway}</span>
                  <span>→</span>
                </Link>
                <a
                  href="#menu"
                  onClick={() => setIsTopDrawerOpen(false)}
                  className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#F4FAFF] hover:bg-[#E6F6FC] text-[#0C2D48] border border-[#BAE6FD] font-extrabold text-sm"
                >
                  <span>{t.menuLink}</span>
                  <span>→</span>
                </a>
                <a
                  href="#why-direct"
                  onClick={() => setIsTopDrawerOpen(false)}
                  className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#F4FAFF] hover:bg-[#E6F6FC] text-[#0C2D48] border border-[#BAE6FD] font-extrabold text-sm"
                >
                  <span>{t.whyTitle}</span>
                  <span>→</span>
                </a>
                <a
                  href="#reviews"
                  onClick={() => setIsTopDrawerOpen(false)}
                  className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#F4FAFF] hover:bg-[#E6F6FC] text-[#0C2D48] border border-[#BAE6FD] font-extrabold text-sm"
                >
                  <span>{t.reviewsNav}</span>
                  <span>→</span>
                </a>
                <a
                  href={MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsTopDrawerOpen(false)}
                  className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#F4FAFF] hover:bg-[#E6F6FC] text-[#0C2D48] border border-[#BAE6FD] font-extrabold text-sm"
                >
                  <span>{t.location}</span>
                  <span>↗</span>
                </a>
                <a
                  href={WOLT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsTopDrawerOpen(false)}
                  className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#F4FAFF] hover:bg-[#E6F6FC] text-[#0E7490] border border-[#BAE6FD] font-extrabold text-sm"
                >
                  <span>{t.orderWolt}</span>
                  <span>↗</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CENTERED HERO + SINGLE ROTATING PHOTO FRAME (EVERY 3s) */}
      <header className="max-w-4xl mx-auto px-4 md:px-6 pt-8 pb-10 text-center">
        <div className="inline-flex items-center gap-2 bg-white border border-[#BAE6FD] px-3.5 py-1 rounded-full text-xs font-extrabold mb-4 shadow-sm">
          <span className={`w-2 h-2 rounded-full ${scheduleStatus.isOpen ? 'bg-emerald-500' : 'bg-rose-600'}`} />
          <span>{statusText}</span>
          {typeof googleRating === 'number' && (
            <>
              <span className="text-[#0C2D48]/30">·</span>
              <span className="inline-flex items-center gap-1.5 text-[#0E7490]">
                <StarRating rating={googleRating} sizeClass="text-xs" />
                <span>{googleRating.toFixed(1)}</span>
              </span>
            </>
          )}
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#0C2D48] leading-[1.08] mb-3">
          {t.heroTitle}
        </h1>
        <p className="text-sm sm:text-base text-[#0C2D48]/75 max-w-2xl mx-auto mb-6">
          {t.heroSubtitle}
        </p>

        <div className="relative w-full max-w-xl mx-auto aspect-[16/10] rounded-3xl overflow-hidden bg-white border border-[#BAE6FD] shadow-md mb-6">
          {validHeroSlides.map((src, idx) => (
            <img
              key={src}
              src={src}
              alt="Hellas Aalborg"
              onError={() => setBrokenSlides((prev) => ({ ...prev, [src]: true }))}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
                idx === activeSlideIndex ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}
          {validHeroSlides.length > 1 && (
            <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5 z-10">
              {validHeroSlides.map((src, idx) => (
                <button
                  key={src}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setHeroSlideIdx(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeSlideIndex ? 'w-6 bg-white' : 'w-2 bg-white/60'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-2.5">
          <Link
            href="/order"
            className="min-h-[44px] inline-flex items-center justify-center bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold text-sm px-7 py-2.5 rounded-full shadow-sm"
          >
            {t.orderTakeaway}
          </Link>
          <a
            href="#menu"
            className="min-h-[44px] inline-flex items-center justify-center bg-white hover:bg-[#F4FAFF] text-[#0C2D48] border border-[#0284C7]/35 font-extrabold text-sm px-6 py-2.5 rounded-full"
          >
            {t.seeMenu}
          </a>
        </div>
      </header>

      {/* WHY ORDER DIRECTLY FROM OUR SITE (STORE-WIDE + TAKEAWAY ADVANTAGE) */}
      <section id="why-direct" className="max-w-6xl mx-auto px-4 md:px-6 pb-10">
        <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#BAE6FD] shadow-sm">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0C2D48]">{t.whyTitle}</h2>
              <p className="text-xs sm:text-sm text-[#0C2D48]/75 mt-1">{t.whySub}</p>
            </div>
            <Link
              href="/order"
              className="self-start md:self-auto bg-[#E6F6FC] hover:bg-[#BAE6FD]/60 text-[#0369A1] border border-[#0284C7]/25 font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-full whitespace-nowrap"
            >
              {t.orderTakeaway} →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {t.whyPoints.map((point) => (
              <div
                key={point.title}
                className="bg-[#F4FAFF] border border-[#BAE6FD] rounded-2xl p-4 flex flex-col"
              >
                <span className="self-start text-[10px] font-black uppercase tracking-wider bg-white text-[#0E7490] border border-[#BAE6FD] px-2.5 py-0.5 rounded-full mb-2.5">
                  {point.badge}
                </span>
                <h3 className="font-black text-sm sm:text-base text-[#0C2D48] mb-1">
                  {point.title}
                </h3>
                <p className="text-xs text-[#0C2D48]/75 leading-relaxed">{point.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* POPULAR DISHES */}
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
              const showWoltStrike = Number(item.priceDelivery) > Number(item.priceTakeaway);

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
                  <div className="pt-1.5 mt-auto">
                    <span className="font-black text-xs sm:text-sm text-[#0369A1] block">
                      DKK {item.priceTakeaway}
                    </span>
                    {showWoltStrike && (
                      <span className="text-[11px] font-semibold text-[#0C2D48]/55 line-through block">
                        {t.deliveryLabel} {item.priceDelivery} DKK
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* LIVE MENU (ALWAYS SHOWS TAKEAWAY PRICE + STRIKETHROUGH WOLT PRICE) */}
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
          <div className="sticky top-18 z-30 bg-[#E6F6FC]/95 backdrop-blur-md py-2.5 mb-6 border-b border-[#BAE6FD]">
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

                        <div className="shrink-0">
                          {renderPriceComparison(item.priceTakeaway, item.priceDelivery)}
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
              <div className="text-xs sm:text-sm text-[#0C2D48]/70 flex items-center flex-wrap gap-2 mt-1">
                {typeof googleRating === 'number' ? (
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-[#0C2D48]">
                    <StarRating rating={googleRating} sizeClass="text-sm" />
                    <span>{googleRating.toFixed(1)}</span>
                  </span>
                ) : (
                  <span className="font-bold">Google</span>
                )}
                {typeof googleReviewCount === 'number' && <span>({googleReviewCount})</span>}
                <span>— {t.reviewsSub}</span>
              </div>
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
                    {typeof rev.rating === 'number' && <StarRating rating={rev.rating} sizeClass="text-xs" />}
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
            <Image src="/logo.png" alt="Hellas Aalborg" width={54} height={54} className="rounded-full bg-white p-0.5 mb-2" />
            <p className="text-xs sm:text-sm font-bold">{t.addressText}</p>
            <a href="tel:+4542177754" className="underline text-xs sm:text-sm text-[#7DD3FC] block mt-1">
              42 17 77 54
            </a>
          </div>
          <div>
            <h3 className="font-black text-xs uppercase tracking-wider mb-2">{t.foodHeading}</h3>
            <ul className="space-y-1 text-xs sm:text-sm text-white/85">
              <li><Link href="/order" className="underline">{t.orderTakeaway}</Link></li>
              <li><a href="#menu" className="underline">{t.menuLink}</a></li>
              <li><a href="#reviews" className="underline">{t.reviewsNav}</a></li>
              <li><a href={WOLT_URL} target="_blank" rel="noopener noreferrer" className="underline">{t.orderWolt}</a></li>
              <li><Link href="/privacy" className="underline">{t.privacyLink}</Link></li>
              <li>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event('hellas_cookie_banner_open'))}
                  className="underline text-left"
                >
                  {t.cookieSettings}
                </button>
              </li>
            </ul>
          </div>
          <div className="flex md:justify-end items-end text-[11px] text-white/65">
            <span>© {new Date().getFullYear()} Nordic-mythos 1 ApS · CVR: 46414373</span>
          </div>
        </div>
      </footer>

      {/* MOBILE STICKY BAR */}
      <div className="md:hidden fixed bottom-3 left-3 right-3 z-40 bg-[#0284C7] rounded-full p-1.5 shadow-xl flex items-center gap-2">
        <Link
          href="/order"
          className="min-h-[44px] flex-1 bg-white text-[#0C2D48] font-black text-sm px-4 rounded-full flex items-center justify-center"
        >
          {t.orderTakeaway}
        </Link>
        <a href="tel:+4542177754" aria-label="Call" className="w-11 h-11 rounded-full bg-white text-[#0284C7] flex items-center justify-center font-black shrink-0">
          ☎
        </a>
      </div>

      {/* ITEM MODAL */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-[100] bg-[#0C2D48]/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bg-white text-[#0C2D48] rounded-3xl max-w-lg w-full max-h-[86dvh] overflow-y-auto shadow-2xl border border-[#BAE6FD]"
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
                    DKK {selectedItem.priceTakeaway}
                  </div>
                  {Number(selectedItem.priceDelivery) > Number(selectedItem.priceTakeaway) && (
                    <div className="text-xs font-semibold text-[#0C2D48]/55 line-through">
                      {t.deliveryLabel}: {selectedItem.priceDelivery} DKK
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/order"
                    className="min-h-[44px] inline-flex items-center bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold px-5 rounded-full text-xs sm:text-sm"
                  >
                    {t.orderTakeaway}
                  </Link>
                  <a
                    href={WOLT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center border border-[#0284C7] text-[#0C2D48] font-extrabold px-4 rounded-full text-xs sm:text-sm"
                  >
                    {t.orderWolt}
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
