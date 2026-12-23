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

const HERO_SLIDES = ['/foto1.jpg', '/foto2.jpg', '/foto3.jpg', '/foto4.jpg'];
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
    seeMenu: 'Se menuen',
    openNow: 'Åben nu',
    closedNow: 'Lukket nu',
    opensAtPrefix: 'Åbner kl.',
    heroTitle: 'Ægte græsk gyros i Aalborg',
    heroSubtitle: 'Varm pita med gyros, tomat, løg, tzatziki og pommes frites. Afhent på',
    addressText: 'Ved Stranden 21, 9000 Aalborg',
    featuredTitle: 'Populære favoritter',
    featuredSub: 'Frisklavet til afhentning — lavere priser end Wolt.',
    quizTitle: 'Find din gyros',
    quizMoodLabel: 'Hvad er du i humør til?',
    quizHungerLabel: 'Hvor sulten er du?',
    moods: [
      { id: 'pork', label: 'Svinekød' },
      { id: 'chicken', label: 'Kylling' },
      { id: 'bacon', label: 'Med bacon' },
      { id: 'veg', label: 'Vegetarisk' },
    ],
    hungers: [
      { id: 'one', label: 'Én pita' },
      { id: 'sides', label: 'Med alt tilbehør' },
      { id: 'hungry', label: 'Meget sulten' },
      { id: 'two', label: 'Til to' },
    ],
    compareNote:
      'Tilføj retter direkte fra menuen herunder — så tager vi din kurv med til /order.',
    yourSum: 'Dit overblik',
    addToSum: '+ Overblik',
    resetSum: 'Ryd kurv',
    emptySum: 'Brug "+ Overblik" på menuen herunder for at bygge din kurv.',
    atHellas: 'Hos Hellas (Takeaway)',
    sameOnWolt: 'Samme retter på Wolt',
    savePrefix: 'Du sparer',
    saveSuffix: 'ved afhentning',
    goToOrder: 'Gå til bestilling',
    pickOnOrder: 'Din kurv gemmes og åbnes klar på /order.',
    nightTitle: 'Gyros til kl. 05 om natten',
    nightSub: 'Fredag og lørdag holder vi åbent hele natten. Resten af ugen til kl. 22.',
    holidayBanner: 'Juleferie: Lukket 23–24 december og 1–7 januar.',
    findUs: 'Find os',
    opaTagline: 'Sulten?',
    menuTitle: 'Vores menu',
    menuDesc: 'Opdateres live fra admin — skift mellem Takeaway og Wolt.',
    tabTakeaway: 'Takeaway menu',
    tabDelivery: 'Wolt menu',
    categoryLabel: 'Kategori',
    popular: 'Favorit',
    takeawayLabel: 'Takeaway',
    deliveryLabel: 'Wolt pris',
    veg: 'Vegetarisk',
    allergies: 'Allergier eller særlige behov? Spørg vores personale!',
    reviewsTitle: 'Google anmeldelser',
    reviewsSub: 'Se hvad gæster i Aalborg siger om os.',
    writeReview: 'Skriv en anmeldelse',
    cateringTitle: 'Skal du bespise mange?',
    cateringDesc:
      'Store bestillinger får særlige priser, og vi hjælper gerne med events i Aalborg.',
    getQuote: 'Få et tilbud',
    callStore: 'Ring 42 17 77 54',
    storyTitle: 'Fra Lesbos til Aalborg',
    storyDesc:
      'Hellas drives af Spyros og Nikolaos. Spyros har boet i Danmark i mange år og savnede ægte kvalitet. Nikolaos kommer fra Lesbos og driver også restauranter i Grækenland.',
    moreAboutFood: 'Læs mere om maden',
    faqTitle: 'Godt at vide',
    faqs: [
      {
        q: 'Hvor afhenter jeg min mad?',
        a: 'På Ved Stranden 21, 9000 Aalborg. Det er takeaway, så tag maden med hjem eller ned til havnefronten.',
      },
      {
        q: 'Kan jeg få leveret?',
        a: 'Vi fokuserer på hurtig afhentning til lavere pris på hellasaalborg.dk/order, og du kan også bestille via Wolt.',
      },
      {
        q: 'Har I noget uden kød?',
        a: 'Ja, vi har bl.a. halloumi-pita og vegetariske muligheder.',
      },
      {
        q: 'Hvor længe har I åbent?',
        a: 'Man–tors 16:00–22:00, fre–lør 17:00–05:00 og søn 17:00–22:00.',
      },
      {
        q: 'Hvad med allergener?',
        a: 'Spørg personalet ved disken, så hjælper vi dig med præcis information.',
      },
    ],
    openHeading: 'Åbningstider',
    days: ['Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag', 'Søndag'],
    closedDay: 'LUKKET',
    showOnMap: 'Vis på kort',
    foodHeading: 'Mad',
    menuLink: 'Menu',
    greekTakeaway: 'Græsk takeaway',
    cateringLink: 'Catering',
    badgeLine1: 'BILLIGERE END WOLT',
  },
  en: {
    menu: 'Menu',
    location: 'Find us',
    reviewsNav: 'Reviews',
    orderWolt: 'Wolt',
    orderTakeaway: 'Order takeaway',
    seeMenu: 'See the menu',
    openNow: 'Open now',
    closedNow: 'Closed now',
    opensAtPrefix: 'Opens at',
    heroTitle: 'Real Greek gyros in Aalborg',
    heroSubtitle: 'Warm pita with gyros, tomato, onion, tzatziki and fries. Pick up at',
    addressText: 'Ved Stranden 21, 9000 Aalborg',
    featuredTitle: 'Crowd favorites',
    featuredSub: 'Made fresh for pickup — lower prices than Wolt.',
    quizTitle: 'Find your gyros',
    quizMoodLabel: 'What are you in the mood for?',
    quizHungerLabel: 'How hungry are you?',
    moods: [
      { id: 'pork', label: 'Pork' },
      { id: 'chicken', label: 'Chicken' },
      { id: 'bacon', label: 'With bacon' },
      { id: 'veg', label: 'Vegetarian' },
    ],
    hungers: [
      { id: 'one', label: 'One pita' },
      { id: 'sides', label: 'With all the sides' },
      { id: 'hungry', label: 'Very hungry' },
      { id: 'two', label: 'Two of us' },
    ],
    compareNote:
      'Add dishes directly from the menu below — your basket carries straight over to /order.',
    yourSum: 'Your sum',
    addToSum: '+ Sum',
    resetSum: 'Clear',
    emptySum: 'Tap "+ Sum" on any menu item below to build your basket.',
    atHellas: 'At Hellas (Takeaway)',
    sameOnWolt: 'Same dishes on Wolt',
    savePrefix: 'You save',
    saveSuffix: 'by picking up',
    goToOrder: 'Go to ordering',
    pickOnOrder: 'Your basket is saved and ready on /order.',
    nightTitle: 'Gyros until five in the morning',
    nightSub: 'On Friday and Saturday we stay open through the night. The rest of the week until 10 pm.',
    holidayBanner: 'Holiday: closed 23–24 December and 1–7 January.',
    findUs: 'Find us',
    opaTagline: 'Hungry?',
    menuTitle: 'Our menu',
    menuDesc: 'Live-synced from admin — switch between Takeaway and Wolt.',
    tabTakeaway: 'Takeaway menu',
    tabDelivery: 'Wolt menu',
    categoryLabel: 'Category',
    popular: 'Favorite',
    takeawayLabel: 'Takeaway',
    deliveryLabel: 'Wolt price',
    veg: 'Vegetarian',
    allergies: 'Allergies or dietary needs? Please ask our staff!',
    reviewsTitle: 'Google reviews',
    reviewsSub: 'What guests in Aalborg say about us.',
    writeReview: 'Leave a review',
    cateringTitle: 'Feeding a crowd?',
    cateringDesc: 'Large orders get special prices, and we can help with events in Aalborg.',
    getQuote: 'Get a quote',
    callStore: 'Call 42 17 77 54',
    storyTitle: 'From Lesbos to Aalborg',
    storyDesc:
      'Hellas is run by Spyros and Nikolaos. Spyros has lived in Denmark for many years and was tired of poor-quality fast food. Nikolaos comes from Lesbos and also has restaurants in Greece.',
    moreAboutFood: 'More about the food',
    faqTitle: 'Good to know',
    faqs: [
      {
        q: 'Where do I pick up my food?',
        a: 'At Ved Stranden 21, 9000 Aalborg. It is a takeaway, so bring your food home or down to the harbour front.',
      },
      {
        q: 'Can I get my food delivered?',
        a: 'Direct pickup is always our best price at hellasaalborg.dk/order, and delivery is also available via Wolt.',
      },
      {
        q: 'Do you have anything without meat?',
        a: 'Yes — look for halloumi pita and vegetarian options on the menu.',
      },
      {
        q: 'How late are you open?',
        a: 'Mon–Thu 16:00–22:00, Fri–Sat 17:00–05:00, and Sun 17:00–22:00.',
      },
      {
        q: 'What about allergies?',
        a: 'Ask our team at the counter and we will gladly help check ingredients.',
      },
    ],
    openHeading: 'Open',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    closedDay: 'CLOSED',
    showOnMap: 'Show on map',
    foodHeading: 'Food',
    menuLink: 'Menu',
    greekTakeaway: 'Greek takeaway',
    cateringLink: 'Catering',
    badgeLine1: 'LOWER THAN WOLT',
  },
  el: {
    menu: 'Μενού',
    location: 'Βρείτε μας',
    reviewsNav: 'Αξιολογήσεις',
    orderWolt: 'Wolt',
    orderTakeaway: 'Παραγγελία takeaway',
    seeMenu: 'Δείτε το μενού',
    openNow: 'Ανοιχτά τώρα',
    closedNow: 'Κλειστά τώρα',
    opensAtPrefix: 'Ανοίγει',
    heroTitle: 'Αυθεντικός ελληνικός γύρος στο Aalborg',
    heroSubtitle: 'Ζεστή πίτα με γύρο, ντομάτα, κρεμμύδι, τζατζίκι και πατάτες. Παραλαβή στη διεύθυνση',
    addressText: 'Ved Stranden 21, 9000 Aalborg',
    featuredTitle: 'Αγαπημένα πιάτα',
    featuredSub: 'Φρεσκοκομμένα για παραλαβή — χαμηλότερες τιμές από τη Wolt.',
    quizTitle: 'Βρες τον γύρο σου',
    quizMoodLabel: 'Τι τραβάει η όρεξή σου;',
    quizHungerLabel: 'Πόσο πεινάς;',
    moods: [
      { id: 'pork', label: 'Χοιρινό' },
      { id: 'chicken', label: 'Κοτόπουλο' },
      { id: 'bacon', label: 'Με μπέικον' },
      { id: 'veg', label: 'Χορτοφαγικό' },
    ],
    hungers: [
      { id: 'one', label: 'Μία πίτα' },
      { id: 'sides', label: 'Με όλα τα συνοδευτικά' },
      { id: 'hungry', label: 'Πολύ πεινασμένος' },
      { id: 'two', label: 'Για δύο άτομα' },
    ],
    compareNote:
      'Πρόσθεσε πιάτα απευθείας από το μενού παρακάτω — το καλάθι σου μεταφέρεται έτοιμο στο /order.',
    yourSum: 'Η παραγγελία σου',
    addToSum: '+ Προσθήκη',
    resetSum: 'Καθαρισμός',
    emptySum: 'Πάτησε "+ Προσθήκη" σε πιάτα του μενού παρακάτω για να ετοιμάσεις το καλάθι σου..',
    atHellas: 'Στο Hellas (Takeaway)',
    sameOnWolt: 'Ίδια πιάτα στη Wolt',
    savePrefix: 'Κερδίζεις',
    saveSuffix: 'με παραλαβή',
    goToOrder: 'Μετάβαση στην παραγγελία',
    pickOnOrder: 'Η επιλογή σου μεταφέρεται έτοιμη στο /order.',
    nightTitle: 'Γύρος μέχρι τις 5 το πρωί',
    nightSub: 'Παρασκευή και Σάββατο μένουμε ανοιχτά όλη τη νύχτα. Τις υπόλοιπες μέρες έως τις 22:00.',
    holidayBanner: 'Γιορτές: Κλειστά 23–24 Δεκεμβρίου και 1–7 Ιανουαρίου.',
    findUs: 'Βρείτε μας',
    opaTagline: 'Πεινάς;',
    menuTitle: 'Το μενού μας',
    menuDesc: 'Συγχρονίζεται live με το admin — εναλλαγή Takeaway και Wolt.',
    tabTakeaway: 'Μενού Takeaway',
    tabDelivery: 'Μενού Wolt',
    categoryLabel: 'Κατηγορία',
    popular: 'Αγαπημένο',
    takeawayLabel: 'Takeaway',
    deliveryLabel: 'Τιμή Wolt',
    veg: 'Χορτοφαγικό',
    allergies: 'Έχετε αλλεργίες; Ρωτήστε το προσωπικό μας!',
    reviewsTitle: 'Αξιολογήσεις Google',
    reviewsSub: 'Τι λένε οι επισκέπτες στο Aalborg.',
    writeReview: 'Άφησε αξιολόγηση',
    cateringTitle: 'Εκδήλωση ή παρέα;',
    cateringDesc: 'Μεγάλες παραγγελίες με ειδικές τιμές και εξυπηρέτηση για events στο Aalborg.',
    getQuote: 'Ζητήστε προσφορά',
    callStore: 'Κλήση 42 17 77 54',
    storyTitle: 'Από τη Λέσβο στο Aalborg',
    storyDesc:
      'Το Hellas λειτουργεί από τον Σπύρο και τον Νικόλαο, μεταφέροντας την αυθεντική γεύση της Λέσβου στο Aalborg.',
    moreAboutFood: 'Περισσότερα για το φαγητό',
    faqTitle: 'Χρήσιμες πληροφορίες',
    faqs: [
      {
        q: 'Πού παραλαμβάνω την παραγγελία μου;',
        a: 'Στο Ved Stranden 21, 9000 Aalborg.',
      },
      {
        q: 'Υπάρχει delivery;',
        a: 'Η παραλαβή στο hellasaalborg.dk/order έχει τις καλύτερες τιμές, ενώ υπάρχει και η Wolt.',
      },
      {
        q: 'Έχετε επιλογές χωρίς κρέας;',
        a: 'Ναι, όπως πίτα με χαλούμι και χορτοφαγικές επιλογές.',
      },
      {
        q: 'Μέχρι τι ώρα είστε ανοιχτά;',
        a: 'Δευ–Πεμ 16:00–22:00, Παρ–Σαβ 17:00–05:00 και Κυρ 17:00–22:00.',
      },
      {
        q: 'Τι ισχύει για αλλεργιογόνα;',
        a: 'Ρωτήστε το προσωπικό μας στον πάγκο για αναλυτική ενημέρωση.',
      },
    ],
    openHeading: 'Ωράριο',
    days: ['Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο', 'Κυριακή'],
    closedDay: 'ΚΛΕΙΣΤΑ',
    showOnMap: 'Χάρτης',
    foodHeading: 'Φαγητό',
    menuLink: 'Μενού',
    greekTakeaway: 'Ελληνικό takeaway',
    cateringLink: 'Catering',
    badgeLine1: 'ΦΘΗΝΟΤΕΡΑ ΑΠΟ WOLT',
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [brokenSlides, setBrokenSlides] = useState<Record<string, boolean>>({});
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
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items' }, () => {
        fetchLiveData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_hours' }, () => {
        fetchLiveData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'category_translations' }, () => {
        fetchLiveData();
      })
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
    HERO_SLIDES.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, []);

  const validHeroSlides = useMemo(
    () => HERO_SLIDES.filter((src) => !brokenSlides[src]),
    [brokenSlides]
  );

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
    return `${t.closedNow}. ${t.opensAtPrefix} ${scheduleStatus.nextOpenLabel}`;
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
        findByTerms([
          'μενού για 2',
          'menu for 2',
          'til 2',
          'for 2',
          '2 personer',
          '2 persons',
          'duo',
          'couple',
        ]) ||
        menuItems.find((item) => {
          const text = hay(item);
          return text.includes('2') && !text.includes('combo') && !text.includes('kombo');
        }) ||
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
      const y = el.getBoundingClientRect().top + window.scrollY - 110;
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

  const activeSlideIndex =
    validHeroSlides.length > 0 ? heroSlideIdx % validHeroSlides.length : 0;
  const currentActiveKey = activeCategory || groupedCategories[0]?.key || '';

  return (
    <div className="min-h-screen bg-[#E6F6FC] text-[#0C2D48] font-sans pb-28 md:pb-12">
      <nav className="sticky top-0 z-50 bg-[#E6F6FC]/95 backdrop-blur-md border-b border-[#BAE6FD]">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-20 flex items-center justify-between gap-4">
          <a href="#" className="flex items-center gap-3 shrink-0 min-w-0">
            <Image
              src="/logo.png"
              alt="Hellas Aalborg"
              width={52}
              height={52}
              priority
              className="rounded-full object-contain bg-white p-0.5 shadow-sm border border-[#BAE6FD]"
            />
            <span className="hidden sm:inline font-black tracking-tight text-[#0C2D48] text-lg whitespace-nowrap">
              Hellas Aalborg
            </span>
          </a>

          <div className="hidden md:flex items-center gap-7 font-bold text-sm text-[#0C2D48]">
            <a href="#menu" className="hover:text-[#0284C7] transition-colors whitespace-nowrap">
              {t.menu}
            </a>
            <a href="#reviews" className="hover:text-[#0284C7] transition-colors whitespace-nowrap">
              {t.reviewsNav}
            </a>
            <a href="#compare" className="hover:text-[#0284C7] transition-colors whitespace-nowrap">
              {t.yourSum}
            </a>
            <a
              href={MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#0284C7] transition-colors whitespace-nowrap"
            >
              {t.location}
            </a>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center bg-white rounded-full p-1 border border-[#BAE6FD] shrink-0">
              {(['da', 'en', 'el'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2.5 py-1 rounded-full text-xs font-black uppercase transition-colors whitespace-nowrap ${
                    lang === code
                      ? 'bg-[#0284C7] text-white'
                      : 'text-[#0C2D48]/70 hover:text-[#0C2D48]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <a
              href="/order"
              onClick={handleProceedToOrder}
              className="hidden md:inline-flex bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold text-sm px-5 py-2.5 rounded-full transition-colors whitespace-nowrap shrink-0"
            >
              {t.orderTakeaway}
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menu"
              className="md:hidden w-10 h-10 rounded-full bg-white border border-[#BAE6FD] flex items-center justify-center font-black text-[#0C2D48] shrink-0"
            >
              {mobileMenuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-[#F4FAFF] border-t border-[#BAE6FD] px-4 py-4 flex flex-col gap-3 font-bold text-sm">
            <a href="#menu" onClick={() => setMobileMenuOpen(false)}>
              {t.menu}
            </a>
            <a href="#reviews" onClick={() => setMobileMenuOpen(false)}>
              {t.reviewsNav}
            </a>
            <a href="#compare" onClick={() => setMobileMenuOpen(false)}>
              {t.yourSum}
            </a>
            <a
              href={MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t.addressText}
            </a>
          </div>
        )}
      </nav>

      <header className="max-w-6xl mx-auto px-4 md:px-6 pt-8 pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 min-w-0">
            <h1 className="text-5xl sm:text-6xl font-black tracking-tight leading-[1.02] text-[#0C2D48] mb-5">
              {t.heroTitle}
            </h1>
            <p className="text-base sm:text-lg text-[#0C2D48]/80 leading-relaxed mb-7 max-w-xl">
              {t.heroSubtitle}{' '}
              <a
                href={MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-extrabold text-[#0E7490] hover:text-[#0369A1]"
              >
                {t.addressText}
              </a>
              .
            </p>

            <div className="flex flex-wrap gap-3 mb-5">
              <a
                href="/order"
                onClick={handleProceedToOrder}
                className="inline-flex items-center justify-center whitespace-nowrap shrink-0 bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold px-7 py-3.5 rounded-full shadow-md transition-colors"
              >
                {t.orderTakeaway}
              </a>
              <a
                href="#menu"
                className="inline-flex items-center justify-center whitespace-nowrap shrink-0 bg-white hover:bg-[#F4FAFF] text-[#0C2D48] border-2 border-[#0284C7] font-extrabold px-7 py-3.5 rounded-full transition-colors"
              >
                {t.seeMenu}
              </a>
            </div>

            <div className="inline-flex items-center gap-2 text-sm font-bold text-[#0C2D48]">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  scheduleStatus.isOpen ? 'bg-emerald-500' : 'bg-rose-600'
                }`}
              />
              <span>{statusText}</span>
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center min-w-0">
            <div className="relative w-72 h-72 sm:w-96 sm:h-96 max-w-full shrink-0 rounded-full bg-[#38BDF8]/30 p-4 shadow-xl border-4 border-[#BAE6FD] flex items-center justify-center">
              <div className="w-full h-full rounded-full overflow-hidden border-8 border-white bg-[#0284C7] relative">
                {validHeroSlides.map((src, idx) => (
                  <img
                    key={src}
                    src={src}
                    alt="Hellas Aalborg"
                    onError={() =>
                      setBrokenSlides((prev) => ({ ...prev, [src]: true }))
                    }
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                      idx === activeSlideIndex ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                ))}
              </div>
              <div className="hidden sm:flex flex-col items-center justify-center w-24 h-24 rounded-full bg-white border-2 border-[#0284C7] shadow-lg absolute -bottom-2 -left-2 text-center p-2">
                <span className="text-[10px] font-black uppercase text-[#0E7490]">Tzatziki</span>
                <span className="text-xs font-black text-[#0C2D48]">Fresh</span>
              </div>
              <div className="hidden sm:flex flex-col items-center justify-center w-24 h-24 rounded-full bg-white border-2 border-[#0284C7] shadow-lg absolute -top-2 -right-2 text-center p-2">
                <span className="text-[10px] font-black uppercase text-[#0E7490]">Fries</span>
                <span className="text-xs font-black text-[#0C2D48]">Crispy</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="bg-white/75 border-y border-[#BAE6FD] py-14">
        <div className="max-w-6xl mx-auto px-4 md:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
            <div>
              <h2 className="text-3xl font-black text-[#0C2D48]">{t.featuredTitle}</h2>
              <p className="text-sm text-[#0C2D48]/75">{t.featuredSub}</p>
            </div>
            <a href="#menu" className="text-sm font-black underline text-[#0E7490]">
              {t.seeMenu} →
            </a>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredItems.map((item) => {
              const title = item.title?.[lang] || item.title?.da || 'Hellas Dish';
              const desc = item.desc?.[lang] || item.desc?.da || '';
              const mainPrice = menuType === 'takeaway' ? item.priceTakeaway : item.priceDelivery;
              const altPrice = menuType === 'takeaway' ? item.priceDelivery : item.priceTakeaway;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="text-left group flex flex-col items-center bg-white rounded-3xl p-5 border border-[#BAE6FD] shadow-sm hover:shadow-md transition-all"
                >
                  <div className="w-32 h-32 rounded-full p-1.5 bg-[#E6F6FC] border border-[#BAE6FD] mb-4 overflow-hidden">
                    <div className="w-full h-full rounded-full overflow-hidden bg-[#0284C7]">
                      {item.imagePath && (
                        <img
                          src={`${SUPABASE_IMAGE_URL}${item.imagePath}`}
                          alt={title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      )}
                    </div>
                  </div>
                  <h3 className="font-black text-base text-[#0C2D48] text-center">{title}</h3>
                  <p className="font-black text-sm text-[#0E7490] mt-1">DKK {mainPrice}</p>
                  {item.priceTakeaway !== item.priceDelivery && (
                    <p className="text-[11px] font-bold mt-0.5 text-[#0C2D48]/70">
                      {menuType === 'takeaway' ? (
                        <span className="line-through text-rose-600/80">Wolt: {altPrice} DKK</span>
                      ) : (
                        <span className="text-emerald-700">Takeaway: {altPrice} DKK</span>
                      )}
                    </p>
                  )}
                  {desc && (
                    <p className="text-xs text-[#0C2D48]/70 text-center line-clamp-2 mt-1.5">
                      {desc}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section id="quiz" className="py-16 bg-[#F4FAFF] border-b border-[#BAE6FD] text-[#0C2D48]">
        <div className="max-w-5xl mx-auto px-4 md:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <h2 className="text-4xl font-black mb-6">{t.quizTitle}</h2>
            <p className="text-xs font-black uppercase tracking-wider text-[#0E7490] mb-2.5">
              {t.quizMoodLabel}
            </p>
            <div className="grid grid-cols-2 gap-3 mb-6">
              {t.moods.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMood(m.id)}
                  className={`py-3 px-4 rounded-full font-extrabold text-sm border-2 transition-all ${
                    mood === m.id
                      ? 'bg-[#0284C7] text-white border-[#0284C7]'
                      : 'bg-white text-[#0C2D48] border-[#BAE6FD] hover:bg-[#E6F6FC]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="text-xs font-black uppercase tracking-wider text-[#0E7490] mb-2.5">
              {t.quizHungerLabel}
            </p>
            <div className="grid grid-cols-2 gap-3">
              {t.hungers.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setHunger(h.id)}
                  className={`py-3 px-4 rounded-full font-extrabold text-sm border-2 transition-all ${
                    hunger === h.id
                      ? 'bg-[#0284C7] text-white border-[#0284C7]'
                      : 'bg-white text-[#0C2D48] border-[#BAE6FD] hover:bg-[#E6F6FC]'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white rounded-3xl p-6 shadow-md border border-[#BAE6FD]">
              {quizMatch && (
                <>
                  <div className="w-44 h-44 mx-auto rounded-full overflow-hidden border-4 border-[#E6F6FC] mb-4 bg-[#0284C7]">
                    {quizMatch.imagePath && (
                      <img
                        src={`${SUPABASE_IMAGE_URL}${quizMatch.imagePath}`}
                        alt={quizMatch.title?.[lang] || quizMatch.title?.da}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <h3 className="text-2xl font-black text-center text-[#0C2D48]">
                    {quizMatch.title?.[lang] || quizMatch.title?.da}
                  </h3>
                  <p className="text-sm text-center text-[#0C2D48]/75 mt-1 mb-4">
                    {quizMatch.desc?.[lang] || quizMatch.desc?.da}
                  </p>
                  <div className="flex items-center justify-between bg-[#F4FAFF] border border-[#BAE6FD] rounded-2xl px-4 py-3 mb-4">
                    <span className="text-xs font-black uppercase text-[#0E7490]">
                      {t.takeawayLabel}
                    </span>
                    <div className="text-right">
                      <span className="text-xl font-black text-[#0C2D48]">
                        DKK {quizMatch.priceTakeaway}
                      </span>
                      {quizMatch.priceDelivery !== quizMatch.priceTakeaway && (
                        <span className="block text-[11px] font-bold text-rose-600/80 line-through">
                          Wolt: {quizMatch.priceDelivery} DKK
                        </span>
                      )}
                    </div>
                  </div>
                </>
              )}
              <div className="flex gap-2">
                {quizMatch && (
                  <button
                    type="button"
                    onClick={(e) => adjustSumQty(quizMatch.id, 1, e)}
                    className="px-4 py-3.5 rounded-full border-2 border-[#0284C7] text-[#0C2D48] font-extrabold text-sm hover:bg-[#E6F6FC] transition-colors shrink-0"
                  >
                    {t.addToSum}
                  </button>
                )}
                <a
                  href="/order"
                  onClick={handleProceedToOrder}
                  className="flex-1 text-center bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold py-3.5 rounded-full transition-colors"
                >
                  {t.orderTakeaway}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="compare" className="py-14 bg-[#E6F6FC]">
        <div className="max-w-2xl mx-auto px-4 md:px-6">
          <p className="text-sm text-[#0C2D48]/80 text-center mb-6">{t.compareNote}</p>
          <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#BAE6FD] shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-3">
                <Image
                  src="/logo.png"
                  alt="Hellas"
                  width={44}
                  height={44}
                  className="rounded-full bg-[#F4FAFF] p-0.5 border border-[#BAE6FD]"
                />
                <h3 className="text-2xl font-black text-[#0C2D48]">{t.yourSum}</h3>
              </div>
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

            <div className="space-y-3 border-b border-dashed border-[#BAE6FD] pb-5 mb-5">
              {selectedSumRows.length === 0 ? (
                <p className="text-sm font-medium text-[#0C2D48]/70 py-3">{t.emptySum}</p>
              ) : (
                selectedSumRows.map(({ item, qty }) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#F4FAFF] border border-[#BAE6FD] rounded-2xl px-3.5 py-3"
                  >
                    <span className="font-bold text-sm sm:text-base text-[#0C2D48]">
                      {item.title?.[lang] || item.title?.da}
                    </span>
                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="inline-flex items-center bg-white rounded-full border border-[#BAE6FD]">
                        <button
                          type="button"
                          onClick={() => adjustSumQty(item.id, -1)}
                          className="w-8 h-8 font-black text-[#0C2D48]"
                        >
                          −
                        </button>
                        <span className="px-2.5 text-sm font-black">{qty}</span>
                        <button
                          type="button"
                          onClick={() => adjustSumQty(item.id, 1)}
                          className="w-8 h-8 font-black text-[#0C2D48]"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-black text-sm sm:text-base min-w-[76px] text-right">
                        DKK {item.priceTakeaway * qty}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-baseline justify-between mb-1">
              <span className="font-black text-sm text-[#0C2D48]">{t.atHellas}</span>
              <span className="text-3xl font-black text-[#0C2D48]">DKK {hellasSum}</span>
            </div>
            <div className="flex justify-between text-sm text-[#0C2D48]/70 mb-4">
              <span>{t.sameOnWolt}</span>
              <span className="line-through">DKK {woltSum}</span>
            </div>

            {savingsDkk > 0 && (
              <div className="bg-emerald-600 text-white rounded-2xl px-4 py-3 mb-4 flex items-center justify-between">
                <span className="text-sm font-black">
                  {t.savePrefix} DKK {savingsDkk} {t.saveSuffix}
                </span>
                {savingsPct > 0 && (
                  <span className="text-xs font-black bg-white/20 px-2.5 py-1 rounded-full">
                    -{savingsPct}%
                  </span>
                )}
              </div>
            )}

            <a
              href="/order"
              onClick={handleProceedToOrder}
              className="block w-full text-center bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold py-4 rounded-2xl transition-colors"
            >
              {t.goToOrder}
            </a>
            <p className="text-xs text-center text-[#0C2D48]/70 mt-2.5">{t.pickOnOrder}</p>
          </div>
        </div>
      </section>

      <section className="py-14 bg-[#F4FAFF] border-y border-[#BAE6FD]">
        <div className="max-w-4xl mx-auto px-4 md:px-6">
          <h2 className="text-4xl font-black text-[#0C2D48] mb-3">{t.nightTitle}</h2>
          <p className="text-base text-[#0C2D48]/80 mb-5">{t.nightSub}</p>

          <div className="bg-white rounded-2xl px-5 py-4 font-bold text-sm text-[#0C2D48] mb-6 border border-[#BAE6FD]">
            {t.holidayBanner}
          </div>

          <a
            href={MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold px-6 py-3 rounded-full mb-8 transition-colors"
          >
            {t.findUs}
          </a>

          <div className="space-y-3">
            {Array.from({ length: 7 }, (_, idx) => idx + 1).map((dayNum) => {
              const row = storeHours.find((d) => Number(d.day_of_week) === dayNum);
              const isClosed = row ? Boolean(row.is_closed) : false;
              const hoursLabel = isClosed
                ? t.closedDay
                : row
                ? `${String(row.open_time).slice(0, 5)}–${String(row.close_time).slice(0, 5)}`
                : dayNum === 5 || dayNum === 6
                ? '17:00–05:00'
                : dayNum === 7
                ? '17:00–22:00'
                : '16:00–22:00';
              const isLate = dayNum === 5 || dayNum === 6;

              return (
                <div
                  key={dayNum}
                  className="grid grid-cols-12 items-center gap-3 text-sm font-bold"
                >
                  <span className="col-span-4 sm:col-span-3 text-[#0C2D48]">
                    {t.days[dayNum - 1]}
                  </span>
                  <div className="col-span-4 sm:col-span-6 h-3 rounded-full bg-white border border-[#BAE6FD] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isClosed ? 'w-0' : isLate ? 'w-full bg-[#0284C7]' : 'w-3/5 bg-[#0E7490]'
                      }`}
                    />
                  </div>
                  <span className="col-span-4 sm:col-span-3 text-right text-[#0C2D48]">
                    {hoursLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-12 bg-[#0284C7] text-white">
        <div className="max-w-5xl mx-auto px-4 md:px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <div className="text-7xl sm:text-8xl font-black tracking-tight text-white leading-none">
              Opa
            </div>
            <p className="text-lg font-bold text-white/95 mt-2">
              {t.opaTagline} {statusText}
            </p>
          </div>
          <a
            href="/order"
            onClick={handleProceedToOrder}
            className="bg-white hover:bg-[#F4FAFF] text-[#0C2D48] font-extrabold px-8 py-4 rounded-full shadow-lg transition-colors"
          >
            {t.orderTakeaway}
          </a>
        </div>
      </section>

      <section id="menu" className="py-16 max-w-6xl mx-auto px-4 md:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-4xl font-black text-[#0C2D48]">{t.menuTitle}</h2>
            <p className="text-sm text-[#0C2D48]/75 mt-1">{t.menuDesc}</p>
          </div>

          <div className="inline-flex bg-white p-1 rounded-full border border-[#BAE6FD] self-start">
            <button
              type="button"
              onClick={() => setMenuType('takeaway')}
              className={`px-5 py-2 rounded-full text-sm font-extrabold transition-colors ${
                menuType === 'takeaway' ? 'bg-[#0284C7] text-white' : 'text-[#0C2D48]'
              }`}
            >
              {t.tabTakeaway}
            </button>
            <button
              type="button"
              onClick={() => setMenuType('wolt')}
              className={`px-5 py-2 rounded-full text-sm font-extrabold transition-colors ${
                menuType === 'wolt' ? 'bg-[#0E7490] text-white' : 'text-[#0C2D48]'
              }`}
            >
              {t.tabDelivery}
            </button>
          </div>
        </div>

        {!isLoading && groupedCategories.length > 0 && (
          <div className="sticky top-20 z-30 bg-[#E6F6FC]/95 backdrop-blur-md py-3 mb-8 border-b border-[#BAE6FD]">
            <div className="relative max-w-xs">
              <button
                type="button"
                onClick={() => setIsCategoryDropdownOpen((p) => !p)}
                className="w-full bg-white border border-[#BAE6FD] rounded-xl px-4 py-2.5 text-sm font-extrabold text-[#0C2D48] flex items-center justify-between"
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
                      className="w-full px-4 py-2 text-left text-sm font-bold text-[#0C2D48] hover:bg-[#F4FAFF] flex justify-between"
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
          <div className="py-16 text-center font-extrabold text-[#0C2D48]">Loading menu...</div>
        ) : (
          <div className="space-y-10">
            {groupedCategories.map((group) => (
              <div key={group.key} id={`landing-cat-${group.key}`} className="scroll-mt-32">
                <h3 className="text-2xl font-black text-[#0C2D48] border-b border-[#BAE6FD] pb-2 mb-4">
                  {group.label}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                        className={`text-left bg-white rounded-2xl p-4 border border-[#BAE6FD] flex items-start justify-between gap-4 transition-colors ${
                          item.isAvailable
                            ? 'cursor-pointer hover:bg-[#F4FAFF]'
                            : 'opacity-60 grayscale'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          {item.imagePath && (
                            <img
                              src={`${SUPABASE_IMAGE_URL}${item.imagePath}`}
                              alt={title}
                              className="w-16 h-16 rounded-full object-cover border-2 border-[#BAE6FD] shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap gap-1.5 mb-1">
                              {!item.isAvailable && (
                                <span className="text-[10px] font-black uppercase bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full">
                                  SOLD OUT
                                </span>
                              )}
                              {item.popular && (
                                <span className="text-[10px] font-black uppercase bg-[#E6F6FC] text-[#0E7490] px-2 py-0.5 rounded-full">
                                  {t.popular}
                                </span>
                              )}
                              {item.vegetarian && (
                                <span className="text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                                  {t.veg}
                                </span>
                              )}
                            </div>
                            <h4 className="font-black text-base text-[#0C2D48]">{title}</h4>
                            {desc && (
                              <p className="text-xs text-[#0C2D48]/70 line-clamp-2 mt-0.5">
                                {desc}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <div className="text-right">
                            <div className="font-black text-base text-[#0C2D48]">DKK {price}</div>
                            <div className="text-[10px] font-bold uppercase text-[#0E7490]">
                              {menuType === 'takeaway' ? t.takeawayLabel : t.deliveryLabel}
                            </div>
                            {item.priceTakeaway !== item.priceDelivery && (
                              <div className="text-[10px] font-bold mt-0.5">
                                {menuType === 'takeaway' ? (
                                  <span className="line-through text-rose-600/80">
                                    Wolt: {altPrice} DKK
                                  </span>
                                ) : (
                                  <span className="text-emerald-700">
                                    Takeaway: {altPrice} DKK
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {item.isAvailable &&
                            (qty === 0 ? (
                              <button
                                type="button"
                                onClick={(e) => adjustSumQty(item.id, 1, e)}
                                className="bg-[#E6F6FC] hover:bg-[#BAE6FD]/60 text-[#0C2D48] border border-[#BAE6FD] text-[11px] font-black px-3 py-1 rounded-full"
                              >
                                {t.addToSum}
                              </button>
                            ) : (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center bg-[#0284C7] text-white rounded-full text-xs font-black"
                              >
                                <button
                                  type="button"
                                  onClick={(e) => adjustSumQty(item.id, -1, e)}
                                  className="w-7 h-7"
                                >
                                  −
                                </button>
                                <span className="px-2">{qty}</span>
                                <button
                                  type="button"
                                  onClick={(e) => adjustSumQty(item.id, 1, e)}
                                  className="w-7 h-7"
                                >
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

        <p className="text-xs text-center text-[#0C2D48]/70 mt-10">{t.allergies}</p>
      </section>

      <section id="reviews" className="py-14 bg-white border-y border-[#BAE6FD]">
        <div className="max-w-6xl mx-auto px-4 md:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-3xl font-black text-[#0C2D48]">{t.reviewsTitle}</h2>
              <p className="text-sm text-[#0C2D48]/75 mt-1">
                {googleRating ? `★ ${googleRating.toFixed(1)}` : '★ Google'}
                {googleReviewCount ? ` (${googleReviewCount})` : ''} — {t.reviewsSub}
              </p>
            </div>
            <a
              href={GOOGLE_REVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold text-sm px-5 py-3 rounded-full self-start sm:self-auto"
            >
              {t.writeReview}
            </a>
          </div>

          {googleReviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {googleReviews.map((rev, i) => (
                <div
                  key={`${rev.author}-${i}`}
                  className="bg-[#F4FAFF] border border-[#BAE6FD] rounded-3xl p-5"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-black text-sm text-[#0C2D48]">{rev.author}</span>
                    <span className="text-amber-500 font-black text-sm">
                      {'★'.repeat(Math.max(1, Math.min(5, Math.round(rev.rating || 5))))}
                    </span>
                  </div>
                  <p className="text-sm text-[#0C2D48]/85 leading-relaxed">{rev.text}</p>
                  {rev.relativeTime && (
                    <p className="text-xs text-[#0C2D48]/60 mt-3">{rev.relativeTime}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#F4FAFF] border border-[#BAE6FD] rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm font-bold text-[#0C2D48]/85">{t.reviewsSub}</p>
              <a
                href={MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-extrabold text-sm text-[#0E7490]"
              >
                Google Maps →
              </a>
            </div>
          )}
        </div>
      </section>

      {/* STORY & CATERING */}
      <section className="py-14 bg-[#E6F6FC] text-[#0C2D48]">
        <div className="max-w-4xl mx-auto px-4 md:px-6 space-y-6">
          <div className="bg-white rounded-3xl p-7 border border-[#BAE6FD] shadow-sm">
            <h2 className="text-3xl font-black text-[#0C2D48] mb-3">{t.storyTitle}</h2>
            <p className="text-base text-[#0C2D48]/80 leading-relaxed mb-5">{t.storyDesc}</p>
            <a
              href="#menu"
              className="inline-flex bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold px-6 py-3 rounded-full text-sm transition-colors"
            >
              {t.moreAboutFood}
            </a>
          </div>

          <div className="bg-[#0284C7] rounded-3xl p-7 text-white shadow-md">
            <h2 className="text-3xl font-black mb-3">{t.cateringTitle}</h2>
            <p className="text-sm text-white/90 mb-6">{t.cateringDesc}</p>
            <div className="flex flex-wrap gap-3">
              <a
                href="tel:+4542177754"
                className="bg-white hover:bg-[#F4FAFF] text-[#0C2D48] font-extrabold px-6 py-3 rounded-full text-sm transition-colors"
              >
                {t.getQuote}
              </a>
              <a
                href="tel:+4542177754"
                className="border-2 border-white/70 hover:bg-white/15 text-white font-extrabold px-6 py-3 rounded-full text-sm transition-colors"
              >
                {t.callStore}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 bg-white border-t border-[#BAE6FD]">
        <div className="max-w-4xl mx-auto px-4 md:px-6">
          <h2 className="text-3xl font-black text-[#0C2D48] mb-6">{t.faqTitle}</h2>
          <div className="divide-y divide-[#BAE6FD] border-y border-[#BAE6FD]">
            {t.faqs.map((faq, idx) => {
              const open = openFaqIdx === idx;
              return (
                <div key={faq.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(open ? null : idx)}
                    className="w-full flex items-center justify-between text-left font-black text-lg text-[#0C2D48]"
                  >
                    <span>{faq.q}</span>
                    <span className="text-2xl leading-none">{open ? '−' : '+'}</span>
                  </button>
                  {open && (
                    <p className="text-sm text-[#0C2D48]/80 mt-2 pr-8 leading-relaxed">{faq.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer id="location" className="bg-[#0C2D48] text-white pt-14 pb-28 md:pb-12">
        <div className="max-w-6xl mx-auto px-4 md:px-6 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <Image
              src="/logo.png"
              alt="Hellas Aalborg"
              width={72}
              height={72}
              className="rounded-full bg-white p-1 mb-4"
            />
            <h3 className="font-black text-lg mb-2">{t.findUs}</h3>
            <a
              href={MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-sm text-white/90 hover:text-[#7DD3FC] block mb-3"
            >
              {t.addressText}
            </a>
            <a
              href={MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-sm font-bold text-[#7DD3FC] block mb-3"
            >
              {t.showOnMap}
            </a>
            <a href="tel:+4542177754" className="underline text-sm block mb-2">
              42 17 77 54
            </a>
            <div className="flex gap-4 text-sm underline text-white/80">
              <a
                href="https://www.instagram.com/hellas.aalborg"
                target="_blank"
                rel="noopener noreferrer"
              >
                Instagram
              </a>
              <a
                href="https://www.facebook.com/share/1DavUyGFrp/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Facebook
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-black text-lg mb-3">{t.openHeading}</h3>
            <ul className="space-y-2 text-sm text-white/85">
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
                  <li key={dayNum} className="flex justify-between gap-4">
                    <span>{t.days[dayNum - 1]}</span>
                    <span className={isClosed ? 'text-rose-300 font-bold' : 'font-bold'}>
                      {label}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h3 className="font-black text-lg mb-3">{t.foodHeading}</h3>
            <ul className="space-y-2 text-sm text-white/85">
              <li>
                <a href="/order" onClick={handleProceedToOrder} className="underline">
                  {t.orderTakeaway}
                </a>
              </li>
              <li>
                <a href="#menu" className="underline">
                  {t.menuLink}
                </a>
              </li>
              <li>
                <a href="#reviews" className="underline">
                  {t.reviewsNav}
                </a>
              </li>
              <li>
                <a href="#compare" className="underline">
                  {t.yourSum}
                </a>
              </li>
              <li>
                <a href={WOLT_URL} target="_blank" rel="noopener noreferrer" className="underline">
                  {t.orderWolt}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 md:px-6 mt-10 pt-6 border-t border-white/15 flex flex-col sm:flex-row justify-between gap-2 text-xs text-white/60">
          <span>© {new Date().getFullYear()} Nordic-mythos 1 ApS · CVR: 46414373</span>
          <span>Hellas Aalborg</span>
        </div>
      </footer>

      <div className="md:hidden fixed bottom-3 left-3 right-3 z-40 bg-[#0284C7] rounded-full p-2 shadow-2xl flex items-center gap-2 border border-white/25">
        <a
          href="/order"
          onClick={handleProceedToOrder}
          className="relative flex-1 bg-white text-[#0C2D48] font-black text-sm py-3 px-4 rounded-full text-center whitespace-nowrap"
        >
          <span className="hidden xs:inline mr-1">[{t.badgeLine1}]</span>
          {t.orderTakeaway}
          {selectedSumRows.length > 0 && (
            <span className="ml-2 inline-flex items-center justify-center bg-[#0284C7] text-white text-[11px] px-2 py-0.5 rounded-full">
              {selectedSumRows.reduce((s, r) => s + r.qty, 0)}
            </span>
          )}
        </a>
        <a
          href="tel:+4542177754"
          aria-label="Call store"
          className="w-11 h-11 rounded-full bg-white text-[#0284C7] flex items-center justify-center font-black shrink-0"
        >
          ☎
        </a>
        <a
          href={MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Map"
          className="w-11 h-11 rounded-full bg-white text-[#0284C7] flex items-center justify-center font-black shrink-0"
        >
          ⌖
        </a>
      </div>

      {selectedItem && (
        <div
          className="fixed inset-0 z-[100] bg-[#0C2D48]/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bg-white text-[#0C2D48] rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#BAE6FD]"
            onClick={(e) => e.stopPropagation()}
          >
            {selectedItem.imagePath && (
              <div className="h-56 bg-[#E6F6FC] relative">
                <img
                  src={`${SUPABASE_IMAGE_URL}${selectedItem.imagePath}`}
                  alt={selectedItem.title?.[lang] || selectedItem.title?.da}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 text-[#0C2D48] font-black shadow"
                >
                  ✕
                </button>
              </div>
            )}
            <div className="p-6">
              <div className="text-xs font-black uppercase text-[#0E7490] mb-1">
                {translateCategory(selectedItem.category, lang, categoryMap)}
              </div>
              <h3 className="text-2xl font-black mb-2">
                {selectedItem.title?.[lang] || selectedItem.title?.da}
              </h3>
              <p className="text-sm text-[#0C2D48]/80 mb-5">
                {selectedItem.desc?.[lang] || selectedItem.desc?.da}
              </p>
              <div className="flex items-center justify-between border-t border-[#BAE6FD] pt-4 gap-3">
                <div>
                  <div className="text-[11px] font-black uppercase text-[#0C2D48]/60">
                    {menuType === 'takeaway' ? t.takeawayLabel : t.deliveryLabel}
                  </div>
                  <div className="text-2xl font-black text-[#0C2D48]">
                    DKK{' '}
                    {menuType === 'takeaway'
                      ? selectedItem.priceTakeaway
                      : selectedItem.priceDelivery}
                  </div>
                  {selectedItem.priceTakeaway !== selectedItem.priceDelivery && (
                    <div className="text-xs font-bold mt-0.5">
                      {menuType === 'takeaway' ? (
                        <span className="line-through text-rose-600/80">
                          Wolt: {selectedItem.priceDelivery} DKK
                        </span>
                      ) : (
                        <span className="text-emerald-700">
                          Takeaway: {selectedItem.priceTakeaway} DKK
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => adjustSumQty(selectedItem.id, 1, e)}
                    className="border-2 border-[#0284C7] text-[#0C2D48] font-extrabold px-4 py-3 rounded-full text-sm"
                  >
                    {t.addToSum}
                  </button>
                  <a
                    href={menuType === 'wolt' ? WOLT_URL : '/order'}
                    target={menuType === 'wolt' ? '_blank' : undefined}
                    rel={menuType === 'wolt' ? 'noopener noreferrer' : undefined}
                    onClick={menuType === 'wolt' ? undefined : handleProceedToOrder}
                    className="bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold px-5 py-3 rounded-full text-sm transition-colors"
                  >
                    {menuType === 'wolt' ? t.orderWolt : t.orderTakeaway}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
