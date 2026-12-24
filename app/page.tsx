'use client';
import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { supabase } from './supabase';
import { translateCategory, CategoryTranslationRow } from './utils/orderTranslations';

const translations = {
  da: {
    menu: 'Menu',
    location: 'Find Os',
    orderWolt: 'Bestil via Wolt',
    tag: 'Smagen af Grækenland',
    title1: 'Ægte Græsk Gyros',
    title2: 'i hjertet af Aalborg',
    desc: 'Oplev den autentiske græske stemning. Vi bringer opskrifterne direkte fra Grækenland til dig. Velkommen!',
    btnTakeaway: 'Se Vores Menu',
    menuTitle: 'Vores Menu',
    menuDesc:
      'Vælg mellem vores fordelagtige Takeaway-priser for afhentning, eller få det leveret via Wolt.',
    categoryLabel: 'Kategori',
    popular: 'Vores Favorit',
    takeawayLabel: 'Takeaway',
    deliveryLabel: 'Wolt Pris',
    tabTakeaway: 'Takeaway Menu',
    tabDelivery: 'Wolt Menu',
    aboutTitle: 'Græsk Hjerte, Dansk Hygge',
    aboutDesc:
      'Hos Hellas Aalborg forener vi den varme græske gæstfrihed med nordisk kvalitet. Vores gyros laves efter originale familieopskrifter med kød af højeste kvalitet og håndlavet tzatziki.',
    hoursTitle: 'Åbningstider',
    footerDesc: 'Dit lille stykke Grækenland i Nordjylland. Vi glæder os til at se dig.',
    footerDelivery: 'Bestil Delivery',
    privacyLink: 'Privatlivspolitik & Vilkår',
    cookieSettings: 'Cookie indstillinger',
    allergies: 'Allergier eller særlige behov? Spørg vores personale!',
    veg: 'Vegetarisk',
    smiley: 'Se Fødevarestyrelsens smiley-rapport',
    followUs: 'Følg os på Instagram',
    callNow: 'Ring nu',
    orderTakeaway: 'Bestil Takeaway',
    cateringTitle: 'Græsk Catering & Events',
    cateringDesc:
      'Vi bringer den autentiske græske smag til dit arrangement. Vi håndterer store ordrer med særlige priser og gratis levering til din dør.',
    cateringBtn: 'Ring for Tilbud',
    days: ['Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag', 'Søndag'],
    badgeLine1: 'LAVERE PRISER END WOLT',
    badgeLine2: 'DIREKTE TAKEAWAY',
    orderTakeawayHero: 'Bestil Takeaway',
    orderWoltHero: 'Delivery via Wolt',
  },
  en: {
    menu: 'Menu',
    location: 'Find Us',
    orderWolt: 'Order Wolt',
    tag: 'Taste of Greece',
    title1: 'Authentic Greek Gyros',
    title2: 'in the heart of Aalborg',
    desc: 'Experience the true Greek vibe. We bring original recipes straight from Greece to you. Welcome!',
    btnTakeaway: 'See Our Menu',
    menuTitle: 'Our Menu',
    menuDesc: 'Choose our great Takeaway prices for pick-up, or get it delivered via Wolt.',
    categoryLabel: 'Category',
    popular: 'Our Favorite',
    takeawayLabel: 'Takeaway',
    deliveryLabel: 'Wolt Price',
    tabTakeaway: 'Takeaway Menu',
    tabDelivery: 'Wolt Menu',
    aboutTitle: 'Greek Heart, Danish Hygge',
    aboutDesc:
      'At Hellas Aalborg, we combine warm Greek hospitality with Nordic quality. Our gyros are made using original family recipes, premium meat, and handmade tzatziki.',
    hoursTitle: 'Opening Hours',
    footerDesc: 'Your little piece of Greece in North Jutland. We look forward to seeing you.',
    footerDelivery: 'Order Delivery',
    privacyLink: 'Privacy Policy & Terms',
    cookieSettings: 'Cookie settings',
    allergies: 'Allergies or dietary needs? Please ask our staff!',
    veg: 'Vegetarian',
    smiley: 'Food safety inspection report',
    followUs: 'Follow us on Instagram',
    callNow: 'Call Now',
    orderTakeaway: 'Order Takeaway',
    cateringTitle: 'Greek Catering & Events',
    cateringDesc:
      'Bring authentic Greek flavors to your event. We accommodate large orders with special pricing and complimentary delivery to your venue.',
    cateringBtn: 'Call for a Quote',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    badgeLine1: 'LOWER PRICES THAN WOLT',
    badgeLine2: 'DIRECT TAKEAWAY',
    orderTakeawayHero: 'Order Takeaway',
    orderWoltHero: 'Delivery via Wolt',
  },
  el: {
    menu: 'Μενού',
    location: 'Βρείτε μας',
    orderWolt: 'Μέσω Wolt',
    tag: 'Η Γεύση της Ελλάδας',
    title1: 'Αυθεντικός Ελληνικός Γύρος',
    title2: 'στην καρδιά του Aalborg',
    desc: 'Ζήστε την πραγματική ελληνική ατμόσφαιρα. Φέραμε τις αυθεντικές συνταγές απευθείας στο Aalborg. Καλώς ήρθατε!',
    btnTakeaway: 'Δείτε το Μενού',
    menuTitle: 'Το Μενού μας',
    menuDesc:
      'Επιλέξτε τις χαμηλότερες τιμές μας για παραλαβή από το κατάστημα, ή παραγγείλετε μέσω Wolt.',
    categoryLabel: 'Κατηγορία',
    popular: 'Αγαπημένο',
    takeawayLabel: 'Takeaway',
    deliveryLabel: 'Τιμή Wolt',
    tabTakeaway: 'Μενού Takeaway',
    tabDelivery: 'Μενού Wolt',
    aboutTitle: 'Ελληνική Ψυχή, Δανέζικη Ποιότητα',
    aboutDesc:
      'Στο Hellas Aalborg ενώνουμε τη ζεστή ελληνική φιλοξενία με την ποιότητα του Βορρά. Ο γύρος μας φτιάχνεται με αυθεντικές οικογενειακές συνταγές, εκλεκτά κρέατα και χειροποίητο τζατζίκι.',
    hoursTitle: 'Ωράριο Λειτουργίας',
    footerDesc: 'Το δικό σας κομμάτι Ελλάδας στη Βόρεια Γιουτλάνδη. Σας περιμένουμε.',
    footerDelivery: 'Παραγγελία Delivery',
    privacyLink: 'Πολιτική Απορρήτου & Όροι',
    cookieSettings: 'Ρυθμίσεις cookies',
    allergies: 'Έχετε αλλεργίες; Ρωτήστε το προσωπικό μας!',
    veg: 'Χορτοφαγικό',
    smiley: 'Αναφορά υγειονομικού ελέγχου',
    followUs: 'Ακολουθήστε μας στο Instagram',
    callNow: 'Κλήση',
    orderTakeaway: 'Παραγγελία Takeaway',
    cateringTitle: 'Ελληνικό Catering & Εκδηλώσεις',
    cateringDesc:
      'Φέρνουμε την αυθεντική ελληνική γεύση στην εκδήλωσή σας. Αναλαμβάνουμε μεγάλες παραγγελίες με ειδικές προνομιακές τιμές και δωρεάν διανομή.',
    cateringBtn: 'Καλέστε μας',
    days: ['Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο', 'Κυριακή'],
    badgeLine1: 'ΦΘΗΝΟΤΕΡΑ ΑΠΟ WOLT',
    badgeLine2: 'ΑΠΕΥΘΕΙΑΣ TAKEAWAY',
    orderTakeawayHero: 'Παραγγελία Takeaway',
    orderWoltHero: 'Delivery μέσω Wolt',
  },
};

const heroImages = [
  { src: '/foto1.jpg', focus: 'object-center' },
  { src: '/foto2.jpg', focus: 'object-center' },
  { src: '/foto3.jpg', focus: 'object-center' },
  { src: '/foto4.jpg', focus: 'object-center' },
];

const normalizeCategoryKey = (cat?: string) => (cat || 'OTHER').toString().toUpperCase().trim();

export default function Home() {
  const [lang, setLang] = useState<'da' | 'en' | 'el'>('da');
  const [menuType, setMenuType] = useState<'takeaway' | 'wolt'>('takeaway');
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState<boolean>(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);

  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, CategoryTranslationRow>>({});
  const [storeHours, setStoreHours] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedItem, setSelectedItem] = useState<any>(null);

  const supabaseImageUrl =
    'https://keolpijcsvwsrzkjqtkc.supabase.co/storage/v1/object/public/menu-images/';

  useEffect(() => {
    const fetchData = async () => {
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
        const formattedData = menuData.map((item) => ({
          id: item.id,
          category: (item.category || 'OTHER').toString().trim(),
          title: { da: item.title_da, en: item.title_en, el: item.title_el },
          desc: { da: item.desc_da, en: item.desc_en, el: item.desc_el },
          priceTakeaway: item.price_takeaway,
          priceDelivery: item.price_delivery,
          popular: item.popular,
          vegetarian: item.vegetarian,
          featured: item.featured,
          imagePath: item.image_path,
        }));
        setMenuItems(formattedData);
      }

      if (hoursData) setStoreHours(hoursData);

      setIsLoading(false);
    };

    fetchData();

    const timer = setInterval(
      () => setCurrentSlide((prev) => (prev + 1) % heroImages.length),
      6000
    );
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);

    if (selectedItem) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';

    return () => {
      clearInterval(timer);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [selectedItem]);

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
      .map((catKey) => ({
        key: catKey,
        label: translateCategory(catKey, lang, categoryMap),
        items: menuItems.filter(
          (item) => normalizeCategoryKey(item.category) === catKey
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [menuItems, categoryMap, lang]);

  useEffect(() => {
    if (groupedCategories.length > 0 && !activeCategory) {
      setActiveCategory(groupedCategories[0].key);
    }
  }, [groupedCategories, activeCategory]);

  useEffect(() => {
    if (isLoading || groupedCategories.length === 0) return;

    const handleScroll = () => {
      const headerOffset = 200;
      let currentCat = groupedCategories[0].key;

      for (const group of groupedCategories) {
        const el = document.getElementById(`landing-cat-${group.key}`);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= headerOffset) {
          currentCat = group.key;
        } else {
          break;
        }
      }

      setActiveCategory(currentCat);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isLoading, groupedCategories]);

  const scrollToCategory = (catKey: string) => {
    const normalized = normalizeCategoryKey(catKey);
    setActiveCategory(normalized);
    setIsCategoryDropdownOpen(false);
    const el = document.getElementById(`landing-cat-${normalized}`);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 175;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  };

  const t = translations[lang];
  const currentActiveKey = activeCategory || groupedCategories[0]?.key || '';

  const openCookieSettings = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('hellas_cookie_banner_open'));
    }
  };

  const renderMenuItemCard = (item: any) => {
    const itemTitle = item.title[lang] || item.title.da;
    const itemDesc = item.desc[lang] || item.desc.da;

    return (
      <div
        key={item.id}
        onClick={() => setSelectedItem(item)}
        className="flex flex-col sm:flex-row justify-between items-start gap-4 bg-[#0F172A]/75 border border-white/10 p-4 md:p-5 rounded-2xl group cursor-pointer hover:bg-slate-800/70 hover:border-[#38BDF8]/35 transition-all duration-300"
      >
        <div className="flex-1 flex items-start gap-4 w-full min-w-0">
          {item.imagePath && (
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-xl overflow-hidden border border-white/10 shadow-md bg-slate-900">
              <img
                src={`${supabaseImageUrl}${item.imagePath}`}
                alt={itemTitle}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {item.vegetarian && (
                <span className="text-[10px] text-emerald-400 font-bold border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 rounded-full">
                  (V) {t.veg}
                </span>
              )}
              {item.popular && (
                <span className="text-[10px] text-amber-400 font-bold border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 rounded-full">
                  ★ {t.popular}
                </span>
              )}
            </div>

            <h4 className="text-lg md:text-xl font-bold text-white mb-1.5 tracking-wide group-hover:text-[#38BDF8] transition-colors duration-300">
              {itemTitle}
            </h4>

            {itemDesc && (
              <p className="text-gray-400 text-sm font-light leading-relaxed">
                {itemDesc}
              </p>
            )}
          </div>
        </div>

        <div className="w-full sm:w-auto flex sm:flex-col justify-between sm:justify-start items-center sm:items-end border-t sm:border-t-0 border-white/10 pt-3 sm:pt-1 min-w-[125px] shrink-0">
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-extrabold text-white group-hover:text-[#38BDF8] transition-colors">
              {menuType === 'takeaway' ? item.priceTakeaway : item.priceDelivery}
            </span>
            <span className="text-xs font-semibold text-gray-400">DKK</span>
          </div>

          <span className="text-[10px] text-[#38BDF8] font-bold uppercase tracking-widest mt-1">
            {menuType === 'takeaway' ? t.takeawayLabel : t.deliveryLabel}
          </span>

          {item.priceTakeaway !== item.priceDelivery && (
            <span className="text-[10px] font-bold uppercase tracking-wider mt-1.5 text-gray-400">
              {menuType === 'takeaway' ? (
                <>
                  WOLT:{' '}
                  <span className="line-through decoration-red-500/80 text-gray-500 ml-0.5">
                    {item.priceDelivery} DKK
                  </span>
                </>
              ) : (
                <>
                  TAKEAWAY:{' '}
                  <span className="text-emerald-400 ml-0.5">{item.priceTakeaway} DKK</span>
                </>
              )}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen font-sans bg-[#0B1120] text-gray-200 flex flex-col selection:bg-[#38BDF8] selection:text-[#0B1120] pb-28 md:pb-0">
      <nav
        className={`flex items-center justify-between px-6 py-4 sticky top-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'bg-[#0B1120]/85 backdrop-blur-xl border-b border-white/10 shadow-lg'
            : 'bg-transparent'
        }`}
      >
        <div className="flex items-center gap-2">
          <Image
            src="/logo.png"
            alt="Hellas Aalborg Logo"
            width={70}
            height={70}
            priority
            className="object-contain"
          />
        </div>

        <div className="hidden md:flex gap-8 font-semibold text-gray-300">
          <a href="#menu" className="hover:text-[#38BDF8] transition-colors">
            {t.menu}
          </a>
          <a href="#location" className="hover:text-[#38BDF8] transition-colors">
            {t.location}
          </a>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as 'da' | 'en' | 'el')}
            className="bg-[#1E293B]/80 backdrop-blur-md border border-white/10 text-white rounded-full px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-[#38BDF8] cursor-pointer font-medium transition"
          >
            <option value="da">🇩🇰 DA</option>
            <option value="en">🇬🇧 EN</option>
            <option value="el">🇬🇷 EL</option>
          </select>
          <div className="hidden md:flex gap-2">
            <Link
              href="/order"
              className="bg-[#38BDF8] text-[#0B1120] px-5 py-2.5 rounded-full font-bold shadow-[0_0_15px_rgba(56,189,248,0.3)] hover:shadow-[0_0_20px_rgba(56,189,248,0.5)] transition-all hover:-translate-y-0.5"
            >
              {t.orderTakeaway}
            </Link>
            <a
              href="https://wolt.com/da/dnk/aalborg/restaurant/hellas-food1"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gradient-to-r from-[#009de0] to-[#007fb5] text-white px-5 py-2.5 rounded-full font-bold shadow-[0_0_15px_rgba(0,157,224,0.3)] hover:shadow-[0_0_20px_rgba(0,157,224,0.5)] transition-all hover:-translate-y-0.5"
            >
              {t.orderWolt}
            </a>
          </div>
        </div>
      </nav>

      <header className="relative min-h-[75vh] md:min-h-screen flex items-center justify-center text-center overflow-hidden border-b border-white/5 -mt-[98px] pt-[98px] pb-16">
        {heroImages.map((img, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              index === currentSlide ? 'opacity-100 z-0' : 'opacity-0 -z-10'
            }`}
          >
            <Image
              src={img.src}
              alt="Hellas Aalborg Vibe"
              fill
              priority={index === 0}
              className={`object-cover ${img.focus} transition-transform duration-[7000ms] ease-out ${
                index === currentSlide ? 'scale-[1.03] md:scale-105' : 'scale-100'
              }`}
            />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B1120]/80 via-[#0B1120]/50 to-[#0B1120] z-0"></div>

        <div className="relative z-10 px-4 flex flex-col items-center justify-center w-full h-full mt-10 md:mt-0">
          <span className="text-[#38BDF8] font-bold tracking-[0.25em] uppercase mb-6 md:mb-8 text-[10px] md:text-xs bg-[#0F172A]/50 backdrop-blur-md px-4 py-1.5 md:px-5 md:py-1.5 rounded-full border border-[#38BDF8]/20 shadow-lg">
            {t.tag}
          </span>
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-extrabold text-white mb-4 md:mb-6 drop-shadow-2xl leading-tight tracking-tight">
            {t.title1} <br className="hidden md:block" />{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-gray-200 to-gray-500 font-light italic">
              {t.title2}
            </span>
          </h1>
          <p className="text-lg md:text-xl text-gray-300 mb-10 max-w-2xl font-light drop-shadow-md px-4">
            {t.desc}
          </p>
          <a
            href="#menu"
            className="bg-white hover:bg-gray-100 text-[#0B1120] font-bold py-3.5 px-8 md:py-4 md:px-10 rounded-full shadow-[0_0_30px_rgba(255,255,255,0.2)] transition-all transform hover:-translate-y-1 text-sm md:text-base"
          >
            {t.btnTakeaway}
          </a>
        </div>

        <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-3 z-20">
          {heroImages.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`h-1.5 md:h-2 rounded-full transition-all duration-500 ${
                index === currentSlide
                  ? 'bg-[#38BDF8] w-6 md:w-8 shadow-[0_0_10px_rgba(56,189,248,0.8)]'
                  : 'bg-white/30 w-1.5 md:w-2 hover:bg-white/60'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      </header>

      <section className="py-20 relative">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="flex justify-center gap-2 mb-8 opacity-60">
            <span className="w-16 h-1 bg-gradient-to-r from-transparent to-white rounded-full"></span>
            <span className="w-4 h-1 bg-[#38BDF8] rounded-full shadow-[0_0_8px_#38BDF8]"></span>
            <span className="w-16 h-1 bg-gradient-to-l from-transparent to-white rounded-full"></span>
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-6 tracking-tight">
            {t.aboutTitle}
          </h2>
          <p className="text-gray-400 text-lg md:text-xl leading-relaxed font-light">
            {t.aboutDesc}
          </p>
        </div>
      </section>

      <section id="menu" className="py-16 px-4 md:px-8 max-w-7xl mx-auto flex-grow relative z-10">
        <div className="text-center mb-8">
          <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-4 tracking-tight">
            {t.menuTitle}
          </h2>
          <p className="text-gray-400 text-base md:text-lg max-w-2xl mx-auto mb-8">
            {t.menuDesc}
          </p>

          <div className="inline-flex items-center bg-[#1E293B]/70 backdrop-blur-md p-1.5 rounded-full border border-white/10 shadow-inner">
            <button
              onClick={() => setMenuType('takeaway')}
              className={`px-7 py-2.5 rounded-full font-bold transition-all duration-300 text-sm md:text-base ${
                menuType === 'takeaway'
                  ? 'bg-white text-[#0B1120] shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {t.tabTakeaway}
            </button>
            <button
              onClick={() => setMenuType('wolt')}
              className={`px-7 py-2.5 rounded-full font-bold transition-all duration-300 text-sm md:text-base ${
                menuType === 'wolt'
                  ? 'bg-gradient-to-r from-[#009de0] to-[#007fb5] text-white shadow-[0_0_15px_rgba(0,157,224,0.4)]'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {t.tabDelivery}
            </button>
          </div>
        </div>

        {/* STICKY CATEGORY DROPDOWN */}
        {!isLoading && groupedCategories.length > 0 && (
          <div className="sticky top-[96px] md:top-[102px] z-30 bg-[#0B1120]/95 backdrop-blur-xl border-b border-white/10 py-2.5 mb-10 max-w-5xl mx-auto shadow-md">
            <div className="relative max-w-sm mx-auto sm:mx-0">
              <button
                type="button"
                onClick={() => setIsCategoryDropdownOpen((prev) => !prev)}
                className="w-full bg-slate-800 hover:bg-slate-700/90 border border-[#38BDF8]/30 text-white rounded-xl px-4 py-2.5 text-sm font-bold flex items-center justify-between gap-3 transition-all"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#38BDF8] shrink-0" />
                  <span className="text-[11px] uppercase tracking-wider text-gray-400 shrink-0">
                    {t.categoryLabel}:
                  </span>
                  <span className="text-[#38BDF8] truncate">
                    {translateCategory(currentActiveKey, lang, categoryMap)}
                  </span>
                </span>
                <span
                  className={`text-xs text-gray-300 transition-transform duration-200 ${
                    isCategoryDropdownOpen ? 'rotate-180' : ''
                  }`}
                >
                  ▼
                </span>
              </button>

              {isCategoryDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setIsCategoryDropdownOpen(false)}
                  />
                  <div className="absolute left-0 mt-2 w-full max-h-72 overflow-y-auto rounded-xl bg-[#0F172A] border border-white/15 shadow-2xl py-1.5 z-40">
                    {groupedCategories.map((group) => {
                      const isCurrent = currentActiveKey === group.key;
                      return (
                        <button
                          key={group.key}
                          type="button"
                          onClick={() => scrollToCategory(group.key)}
                          className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                            isCurrent
                              ? 'bg-[#38BDF8]/15 text-[#38BDF8] font-extrabold'
                              : 'text-gray-200 hover:bg-slate-800 font-semibold'
                          }`}
                        >
                          <span className="truncate">{group.label}</span>
                          <span className="text-xs text-gray-400 shrink-0">
                            {group.items.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-20 text-[#38BDF8] text-xl font-bold animate-pulse">
            Indlæser menu... / Loading Menu...
          </div>
        ) : (
          <div className="space-y-12 max-w-6xl mx-auto">
            {groupedCategories.map((group) => {
              const regularItems = group.items.filter((it) => !it.featured);
              const featuredItems = group.items.filter((it) => Boolean(it.featured));

              return (
                <div
                  key={group.key}
                  id={`landing-cat-${group.key}`}
                  className="scroll-mt-44"
                >
                  <div className="flex items-center justify-between gap-4 pb-3 mb-5 border-b border-[#38BDF8]/25">
                    <div className="flex items-center gap-3">
                      <span className="w-2 h-6 rounded-full bg-[#38BDF8]"></span>
                      <h3 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                        {group.label}
                      </h3>
                    </div>
                    <span className="text-xs font-bold text-gray-400 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
                      {group.items.length}
                    </span>
                  </div>

                  {featuredItems.length > 0 && (
                    <div className="grid grid-cols-1 gap-4 mb-4">
                      {featuredItems.map((item) => renderMenuItemCard(item))}
                    </div>
                  )}

                  {regularItems.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {regularItems.map((item) => renderMenuItemCard(item))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="text-center mt-16">
          <p className="text-gray-400 text-sm font-medium inline-flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2 rounded-full">
            <span className="text-[#38BDF8]">ℹ️</span> {t.allergies}
          </p>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-[#0F172A]/50 relative border-t border-white/5">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#38BDF8]/5 via-transparent to-transparent opacity-50 pointer-events-none"></div>
        <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
          <span className="text-[#38BDF8] text-3xl mb-4 block">🎉</span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-6 tracking-tight">
            {t.cateringTitle}
          </h2>
          <p className="text-gray-400 text-lg leading-relaxed font-light mb-10 max-w-2xl mx-auto">
            {t.cateringDesc}
          </p>
          <a
            href="tel:+4542177754"
            className="inline-flex items-center gap-3 bg-white hover:bg-gray-100 text-[#0B1120] font-bold py-3.5 px-8 rounded-full shadow-[0_0_20px_rgba(255,255,255,0.1)] transition-transform transform hover:-translate-y-1"
          >
            📞 {t.cateringBtn}
          </a>
        </div>
      </section>

      <section id="instagram" className="py-16 bg-[#0B1120] relative border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 md:px-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-10 flex items-center justify-center gap-3 tracking-tight">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500 text-3xl">
              📸
            </span>{' '}
            {t.followUs}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <a
                key={i}
                href="#"
                target="_blank"
                rel="noopener noreferrer"
                className="relative aspect-square bg-slate-800/30 rounded-2xl overflow-hidden group border border-white/5 flex items-center justify-center hover:border-[#38BDF8]/50 transition-all duration-300"
              >
                <span className="text-gray-600 group-hover:text-[#38BDF8] text-sm font-medium transition-colors">
                  Instagram Post {i}
                </span>
                <div className="absolute inset-0 bg-[#0B1120]/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center backdrop-blur-sm">
                  <span className="text-white font-bold tracking-wide">View Post</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      <footer
        id="location"
        className="bg-[#040812] text-gray-400 pt-20 pb-28 md:pb-16 border-t border-white/5"
      >
        <div className="max-w-7xl mx-auto px-6 md:px-8 grid grid-cols-1 md:grid-cols-3 gap-16">
          <div>
            <Image
              src="/logo.png"
              alt="Hellas Aalborg Logo"
              width={100}
              height={100}
              className="object-contain mb-6 opacity-90 hover:opacity-100 transition-opacity"
            />
            <p className="mb-8 text-sm leading-relaxed text-gray-500">{t.footerDesc}</p>
            <div className="space-y-4 text-sm font-medium text-gray-300 mb-8">
              <p className="flex items-center gap-4">
                <span className="text-[#38BDF8] text-xl bg-[#38BDF8]/10 p-2 rounded-full">
                  📍
                </span>
                Ved Stranden 21, 9000 Aalborg
              </p>
              <p className="flex items-center gap-4">
                <span className="text-[#38BDF8] text-xl bg-[#38BDF8]/10 p-2 rounded-full">
                  📞
                </span>
                +45 42 17 77 54
              </p>
            </div>

            <div className="flex flex-col gap-5">
              <a
                href="https://www.findsmiley.dk/app/1579068"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-3 bg-white/5 hover:bg-white/10 px-5 py-3 rounded-xl border border-white/10 transition-colors w-fit"
              >
                <span className="text-2xl">😃</span>
                <span className="text-sm font-medium text-gray-300">{t.smiley}</span>
              </a>

              <div className="flex items-center gap-4">
                <a
                  href="https://www.instagram.com/hellas.aalborg?igsi=MmswOXlqYXk4aG96"
                  target="_blank"
                  rel="noreferrer"
                  className="bg-white/5 hover:bg-gradient-to-tr hover:from-yellow-400 hover:via-pink-500 hover:to-purple-600 hover:text-white hover:border-transparent text-gray-400 p-3 rounded-full transition-all border border-white/10 shadow-sm"
                  aria-label="Instagram"
                >
                  <svg fill="currentColor" viewBox="0 0 24 24" className="w-5 h-5">
                    <path
                      fillRule="evenodd"
                      d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-4.043-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.45 2.525c.636-.247 1.363-.416 2.427-.465C8.901 2.013 9.256 2 11.685 2h.63zm-.081 1.802h-.468c-2.456 0-2.784.011-3.807.058-.975.045-1.504.207-1.857.344-.467.182-.8.398-1.15.748-.35.35-.566.683-.748 1.15-.137.353-.3.882-.344 1.857-.047 1.023-.058 1.351-.058 3.807v.468c0 2.456.011 2.784.058 3.807.045.975.207 1.504.344 1.857.182.466.399.8.748 1.15.35.35.683.566 1.15.748.353.137.882.3 1.857.344 1.054.048 1.37.058 4.041.058h.08c2.597 0 2.917-.01 3.96-.058.976-.045 1.505-.207 1.858-.344.466-.182.8-.398 1.15-.748.35-.35.566-.683.748-1.15.137-.353.3-.882.344-1.857.048-1.055.058-1.37.058-4.041v-.08c0-2.597-.01-2.917-.058-3.96-.045-.976-.207-1.505-.344-1.858a3.097 3.097 0 00-.748-1.15 3.098 3.098 0 00-1.15-.748c-.353-.137-.882-.3-1.857-.344-1.023-.047-1.351-.058-3.807-.058zM12 6.865a5.135 5.135 0 110 10.27 5.135 5.135 0 010-10.27zm0 1.802a3.333 3.333 0 100 6.666 3.333 3.333 0 000-6.666zm5.338-3.205a1.2 1.2 0 110 2.4 1.2 1.2 0 010-2.4z"
                      clipRule="evenodd"
                    />
                  </svg>
                </a>
                <a
                  href="https://www.facebook.com/share/1DavUyGFrp/"
                  target="_blank"
                  rel="noreferrer"
                  className="bg-white/5 hover:bg-[#1877F2] hover:text-white hover:border-transparent text-gray-400 p-3 rounded-full transition-all border border-white/10 shadow-sm"
                  aria-label="Facebook"
                >
                  <svg fill="currentColor" viewBox="0 0 24 24" className="w-5 h-5">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
          <div>
            <h4 className="text-lg font-bold text-white mb-8 tracking-wide">{t.hoursTitle}</h4>
            <ul className="space-y-4 text-sm">
              {storeHours.length > 0 ? (
                storeHours.map((day) => (
                  <li
                    key={day.day_of_week}
                    className="flex justify-between border-b border-white/5 pb-3"
                  >
                    <span className="text-gray-400">{t.days[day.day_of_week - 1]}</span>
                    <span
                      className={`font-bold ${day.is_closed ? 'text-red-400' : 'text-white'}`}
                    >
                      {day.is_closed
                        ? lang === 'da'
                          ? 'LUKKET'
                          : lang === 'en'
                          ? 'CLOSED'
                          : 'ΚΛΕΙΣΤΑ'
                        : `${day.open_time.slice(0, 5)} - ${day.close_time.slice(0, 5)}`}
                    </span>
                  </li>
                ))
              ) : (
                <li className="text-gray-500 animate-pulse">Loading...</li>
              )}
            </ul>
          </div>
          <div className="h-72 w-full rounded-3xl overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.5)] opacity-80 hover:opacity-100 transition-opacity border border-white/10 relative">
            <iframe
              title="Hellas Aalborg Map"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2170.198305602497!2d9.919427015949516!3d57.04944898092288!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x464932b144fc894f%3A0xc3c940b3c5a6c38b!2sVed%20Stranden%2021%2C%209000%20Aalborg%2C%20Denmark!5e0!3m2!1sen!2sgr!4v1680000000000!5m2!1sen!2sgr"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="absolute inset-0"
            ></iframe>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 md:px-8 mt-20 pt-8 border-t border-white/5 text-center flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-xs text-gray-500 flex flex-wrap justify-center md:justify-start items-center gap-2 md:gap-4">
            <p>© {new Date().getFullYear()} Nordic-mythos 1 ApS. All rights reserved.</p>
            <span className="hidden md:block text-gray-700">•</span>
            <p>CVR: 46414373</p>
            <span className="text-gray-700">•</span>
            <Link href="/privacy" className="hover:text-[#38BDF8] underline transition-colors">
              {t.privacyLink}
            </Link>
            <span className="text-gray-700">•</span>
            <button
              type="button"
              onClick={openCookieSettings}
              className="hover:text-[#38BDF8] underline transition-colors"
            >
              {t.cookieSettings}
            </button>
          </div>

          <div className="text-xs text-gray-500 flex flex-col md:flex-row items-center gap-2 md:gap-6">
            <p className="max-w-xs text-center md:text-right">
              Orders and payments are securely processed by Wolt.
            </p>
            <a
              href="https://wolt.com/da/dnk/aalborg/restaurant/hellas-food1"
              target="_blank"
              rel="noreferrer"
              className="text-[#38BDF8] hover:text-white transition font-bold tracking-widest uppercase mt-2 md:mt-0"
            >
              {t.footerDelivery}
            </a>
          </div>
        </div>
      </footer>

      {/* ΝΕΟ MOBILE ΣΤΑΘΕΡΟ ΜΕΝΟΥ */}
      <div className="md:hidden fixed bottom-0 left-0 w-full bg-[#0B1120]/95 backdrop-blur-xl border-t border-white/10 px-4 pt-6 pb-3 z-40 flex flex-col gap-2 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
        <div className="relative w-full">
          <span className="absolute -top-6 -right-2 bg-emerald-500 text-white text-[9px] font-black uppercase px-2 py-1 rounded-full shadow-lg rotate-3 border border-[#0B1120] z-10 animate-pulse text-center leading-tight">
            {t.badgeLine1}
            <br />
            {t.badgeLine2}
          </span>
          <Link
            href="/order"
            className="w-full bg-[#38BDF8] text-[#0B1120] text-center font-black py-3.5 rounded-2xl flex justify-center items-center gap-2 active:scale-95 transition-transform text-sm uppercase tracking-wide"
          >
            🛍️ {t.orderTakeawayHero}
          </Link>
        </div>
        <a
          href="https://wolt.com/da/dnk/aalborg/restaurant/hellas-food1"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full bg-slate-800/60 text-[#00c2e8] border border-[#00c2e8]/30 text-center font-bold py-2.5 rounded-2xl flex justify-center items-center gap-2 active:scale-95 transition-transform text-xs"
        >
          🛵 {t.orderWoltHero}
        </a>
      </div>

      {/* ΑΝΑΔΥΟΜΕΝΟ ΠΑΡΑΘΥΡΟ ΠΙΑΤΟΥ (MODAL) */}
      {selectedItem && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4 md:p-6 opacity-100 transition-opacity"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bg-[#0F172A] border border-white/10 rounded-3xl w-full max-w-xl overflow-hidden relative shadow-2xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedItem(null)}
              className="absolute top-4 right-4 bg-black/50 text-white w-10 h-10 rounded-full flex items-center justify-center hover:bg-black/80 z-10 backdrop-blur-md border border-white/10 transition-colors"
            >
              <span className="text-xl leading-none">&times;</span>
            </button>

            {selectedItem.imagePath && (
              <div className="relative w-full h-56 md:h-72 bg-slate-800 shrink-0">
                <img
                  src={`${supabaseImageUrl}${selectedItem.imagePath}`}
                  alt={selectedItem.title[lang] || selectedItem.title.da}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-6 md:p-8 flex-1 overflow-y-auto">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-xs text-[#38BDF8] uppercase tracking-[0.2em] font-bold bg-[#38BDF8]/10 px-3 py-1 rounded-full">
                  {translateCategory(selectedItem.category, lang, categoryMap)}
                </span>
                {selectedItem.vegetarian && (
                  <span className="text-[10px] text-emerald-400 font-bold border border-emerald-400/30 px-2 py-1 rounded-full">
                    (V) {t.veg}
                  </span>
                )}
              </div>

              <h3 className="text-2xl md:text-3xl font-extrabold text-white mb-4">
                {selectedItem.title[lang] || selectedItem.title.da}
              </h3>

              <p className="text-gray-300 text-base md:text-lg leading-relaxed mb-6">
                {selectedItem.desc[lang] || selectedItem.desc.da}
              </p>

              <div className="flex justify-between items-center border-t border-white/10 pt-6 mt-4">
                <div className="flex flex-col">
                  <span className="text-xs text-gray-500 font-semibold uppercase mb-1">
                    {menuType === 'takeaway' ? t.takeawayLabel : t.deliveryLabel}
                  </span>
                  <span className="text-2xl font-bold text-[#38BDF8]">
                    {menuType === 'takeaway'
                      ? selectedItem.priceTakeaway
                      : selectedItem.priceDelivery}{' '}
                    <span className="text-lg text-white">DKK</span>
                  </span>

                  {selectedItem.priceTakeaway !== selectedItem.priceDelivery && (
                    <span className="text-[10px] font-bold uppercase tracking-widest mt-1.5 text-gray-400">
                      {menuType === 'takeaway' ? (
                        <>
                          WOLT:{' '}
                          <span className="line-through decoration-red-500/70 ml-1">
                            {selectedItem.priceDelivery} DKK
                          </span>
                        </>
                      ) : (
                        <>
                          TAKEAWAY:{' '}
                          <span className="text-emerald-400 ml-1">
                            {selectedItem.priceTakeaway} DKK
                          </span>
                        </>
                      )}
                    </span>
                  )}
                </div>

                {menuType === 'wolt' ? (
                  <a
                    href="https://wolt.com/da/dnk/aalborg/restaurant/hellas-food1"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-gradient-to-r from-[#009de0] to-[#007fb5] text-white px-6 py-3 rounded-full font-bold hover:scale-105 transition-transform shadow-lg"
                  >
                    {t.orderWolt}
                  </a>
                ) : (
                  <Link
                    href="/order"
                    className="bg-white text-[#0B1120] px-6 py-3 rounded-full font-bold hover:scale-105 transition-transform shadow-lg"
                  >
                    {t.orderTakeaway}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
