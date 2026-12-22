'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import * as Sentry from '@sentry/nextjs';
import { supabase } from '../supabase';
import { logCheckoutErrorAdmin } from '../actions/storeActions';
import { trackCheckoutEvent } from '@/lib/analytics';
import ProductModal from './ProductModal';
import CheckoutSidebar from '../../components/order/CheckoutSidebar';
import RestaurantInfoModal from '../../components/order/RestaurantInfoModal';
import { dict } from '../utils/dict';
import {
  getLocalOrderUi,
  translateCategory,
  CategoryTranslationRow,
} from '../utils/orderTranslations';
import { useCart } from '../hooks/useCart';
import { useStore } from '../hooks/useStore';
import { useAuth } from '../hooks/useAuth';
import { Icons } from '../../components/Icons';

const MAX_ORDERS = 50;
const LOCKOUT_MS = 5 * 60 * 1000;
const supabaseImageUrl = "https://keolpijcsvwsrzkjqtkc.supabase.co/storage/v1/object/public/menu-images/";

// --- ΧΡΙΣΤΟΥΓΕΝΝΙΑΤΙΚΟ ΕΦΕ & ΠΡΟΓΡΑΜΜΑ ΔΙΑΚΟΠΩΝ ---
const CHRISTMAS_EFFECT_ENABLED = true;

// Κλειστά: 23–24 Δεκεμβρίου 2026 και 1–7 Ιανουαρίου 2027
const HOLIDAY_CLOSED_RANGES: Array<{ start: string; end: string }> = [
  { start: '2026-12-23', end: '2026-12-24' },
  { start: '2027-01-01', end: '2027-01-07' },
];

const HOLIDAY_SHUTDOWN_CONFIG = {
  enabled: true,
  banner: {
    da: '🎄 Juleferie: Lukket 22–24 dec og 1–7 jan.',
    en: '🎄 Holiday hours: Closed Dec 22–24 and Jan 1–7.',
    el: '🎄 Πρόγραμμα διακοπών: Κλειστά 22–24 Δεκεμβρίου και 1–7 Ιανουαρίου.',
  },
  blockAlert: {
    da: 'Vi holder juleferie (22.–24. dec og 1.–7. jan) og modtager ikke onlinebestillinger i dag.',
    en: 'We are closed for holidays (Dec 22–24 and Jan 1–7) and do not accept online orders today.',
    el: 'Το κατάστημα είναι κλειστό για διακοπές (22–24 Δεκ & 1–7 Ιαν) και δεν δέχεται online παραγγελίες σήμερα.',
  },
};

const SNOWFLAKES = [
  { left: '4%', size: 9, duration: '11s', delay: '0s', opacity: 0.55 },
  { left: '11%', size: 7, duration: '14s', delay: '-3s', opacity: 0.42 },
  { left: '18%', size: 11, duration: '12s', delay: '-6s', opacity: 0.6 },
  { left: '25%', size: 6, duration: '15s', delay: '-2s', opacity: 0.38 },
  { left: '32%', size: 9, duration: '13s', delay: '-9s', opacity: 0.5 },
  { left: '39%', size: 10, duration: '14s', delay: '-5s', opacity: 0.48 },
  { left: '47%', size: 7, duration: '12s', delay: '-11s', opacity: 0.42 },
  { left: '54%', size: 9, duration: '13s', delay: '-1s', opacity: 0.55 },
  { left: '62%', size: 8, duration: '16s', delay: '-7s', opacity: 0.45 },
  { left: '69%', size: 11, duration: '12s', delay: '-4s', opacity: 0.58 },
  { left: '76%', size: 6, duration: '15s', delay: '-10s', opacity: 0.38 },
  { left: '83%', size: 9, duration: '11s', delay: '-8s', opacity: 0.52 },
  { left: '90%', size: 8, duration: '15s', delay: '-3s', opacity: 0.44 },
  { left: '96%', size: 8, duration: '13s', delay: '-12s', opacity: 0.5 },
];

const isWithinHolidayShutdown = (now: Date = new Date()) => {
  if (!HOLIDAY_SHUTDOWN_CONFIG.enabled) return false;
  const pad = (n: number) => n.toString().padStart(2, '0');
  const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return HOLIDAY_CLOSED_RANGES.some(
    (range) => todayStr >= range.start && todayStr <= range.end
  );
};

const normalizeCategoryKey = (cat?: string) => (cat || '').toUpperCase().trim();

const ALLERGY_TEXT: Record<'da' | 'en' | 'el', string> = {
  da: 'Allergier eller særlige behov? Spørg vores personale!',
  en: 'Allergies or dietary needs? Please ask our staff!',
  el: 'Έχετε αλλεργίες; Ρωτήστε το προσωπικό μας!',
};

export default function OrderPage() {
  const [lang, setLang] = useState<'da' | 'en' | 'el'>('da');
  const ui = dict[lang];

  // --- HOOKS ---
  const { storeOpen, isMidnightTakeawayClosed, generateTimeSlots, getTimeBounds, isValidScheduledTime } = useStore(ui);
  const auth = useAuth();
  const [loyaltyDiscount, setLoyaltyDiscount] = useState(0);

  const {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    editCartItem,
    clearCart,
    subtotal,
    finalTotal,
    vatMoms,
    getItemPrice,
  } = useCart(loyaltyDiscount);

  // --- LOCAL STATE ---
  const [storeSettings, setStoreSettings] = useState({ loyalty_max_percentage: 50, loyalty_earn_percentage: 5 });
  const [storeSchedule, setStoreSchedule] = useState<any[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, CategoryTranslationRow>>({});
  const [isLoading, setIsLoading] = useState(true);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<any>(null);
  const [editingCartItem, setEditingCartItem] = useState<any>(null);

  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'auth' | 'checkout' | 'success' | 'review' | 'profile'>('cart');

  const [paymentMethod, setPaymentMethod] = useState('card');
  const [requestedTime, setRequestedTime] = useState('ASAP');
  const [orderNote, setOrderNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [ordersPlaced, setOrdersPlaced] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<any>(null);

  // UI States
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);

  // Ωράριο & προσωρινή παύση
  const [nextOpenTimeStr, setNextOpenTimeStr] = useState<string>('17:00');
  const [isScheduledOpen, setIsScheduledOpen] = useState<boolean>(false);

  // Alert έτοιμης παραγγελίας
  const [showReadyAlert, setShowReadyAlert] = useState(false);

  const isHolidayClosed = isWithinHolidayShutdown();
  const effectiveStoreOpen = storeOpen && !isHolidayClosed;

  const openCartDrawer = (step?: 'cart' | 'auth' | 'checkout' | 'success' | 'review' | 'profile') => {
    const nextStep = step ?? checkoutStep;
    if (step) setCheckoutStep(step);
    setIsCartOpen(true);

    if (nextStep === 'cart' || nextStep === 'checkout') {
      trackCheckoutEvent('checkout_opened', {
        lang,
        step: nextStep,
        items_count: cart.reduce((sum, item) => sum + item.quantity, 0),
        total_dkk: Number(finalTotal.toFixed(2)),
      });
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      const [menuRes, settingsRes, hoursRes, catTransRes] = await Promise.all([
        supabase.from('menu_items').select('*').order('sort_order', { ascending: true }),
        supabase.from('store_settings').select('*').eq('id', 1).single(),
        supabase.from('store_hours').select('*').order('day_of_week', { ascending: true }),
        supabase.from('category_translations').select('*').order('sort_order', { ascending: true }),
      ]);

      if (menuRes.data) setMenuItems(menuRes.data);
      if (settingsRes.data) setStoreSettings(settingsRes.data);

      if (catTransRes.data) {
        const map: Record<string, CategoryTranslationRow> = {};
        catTransRes.data.forEach((row: CategoryTranslationRow) => {
          map[normalizeCategoryKey(row.category_key)] = row;
        });
        setCategoryMap(map);
      }

      if (hoursRes.data && hoursRes.data.length > 0) {
        setStoreSchedule(hoursRes.data);
        const mapDayOfWeek = (jsDay: number) => (jsDay === 0 ? 7 : jsDay);
        const now = new Date();
        const currentJS = now.getDay();
        const currentDBDay = mapDayOfWeek(currentJS);
        const todaySchedule = hoursRes.data.find((d: any) => d.day_of_week === currentDBDay);

        let currentlyOpenBasedOnSchedule = false;

        if (todaySchedule && !todaySchedule.is_closed) {
          const [openH, openM] = todaySchedule.open_time.split(':').map(Number);
          const [closeH, closeM] = todaySchedule.close_time.split(':').map(Number);

          const openDate = new Date();
          openDate.setHours(openH, openM, 0, 0);

          const closeDate = new Date();
          closeDate.setHours(closeH, closeM, 0, 0);

          if (now >= openDate && now <= closeDate) {
            currentlyOpenBasedOnSchedule = true;
          }

          if (now < openDate) {
            setNextOpenTimeStr(todaySchedule.open_time.slice(0, 5));
          } else if (!currentlyOpenBasedOnSchedule) {
            const nextDay = currentDBDay + 1 > 7 ? 1 : currentDBDay + 1;
            const tomorrowSchedule = hoursRes.data.find((d: any) => d.day_of_week === nextDay);
            if (tomorrowSchedule && !tomorrowSchedule.is_closed) {
              setNextOpenTimeStr(tomorrowSchedule.open_time.slice(0, 5));
            }
          }
        } else {
          let nextDay = currentDBDay + 1 > 7 ? 1 : currentDBDay + 1;
          let nextDaySchedule = hoursRes.data.find((d: any) => d.day_of_week === nextDay);
          let counter = 0;
          while (nextDaySchedule && nextDaySchedule.is_closed && counter < 7) {
            nextDay = nextDay + 1 > 7 ? 1 : nextDay + 1;
            nextDaySchedule = hoursRes.data.find((d: any) => d.day_of_week === nextDay);
            counter++;
          }
          if (nextDaySchedule && !nextDaySchedule.is_closed) {
            setNextOpenTimeStr(nextDaySchedule.open_time.slice(0, 5));
          }
        }

        setIsScheduledOpen(currentlyOpenBasedOnSchedule);
      }
      setIsLoading(false);
    };
    fetchData();

    const storedOrders = parseInt(localStorage.getItem('servato_orders') || '0', 10);
    const lastTime = parseInt(localStorage.getItem('servato_time') || '0', 10);
    if (Date.now() - lastTime > LOCKOUT_MS) localStorage.setItem('servato_orders', '0');
    else {
      setOrdersPlaced(storedOrders);
      if (storedOrders >= MAX_ORDERS) setIsLocked(true);
    }

    const checkSavedOrder = async () => {
      const savedOrderId = localStorage.getItem('hellas_active_order');
      if (savedOrderId) {
        const { data } = await supabase.from('orders').select('*').eq('id', savedOrderId).single();
        if (data && data.is_delivered !== true) {
          clearCart();
          setPlacedOrder(data);
          setCheckoutStep('success');
          setIsCartOpen(true);
        } else {
          localStorage.removeItem('hellas_active_order');
          clearCart();
          setCheckoutStep('cart');
        }
      }
    };
    checkSavedOrder();
  }, []);

  useEffect(() => {
    if (!placedOrder?.id) return;
    const channel = supabase
      .channel(`public:orders:id=eq.${placedOrder.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${placedOrder.id}` },
        async (payload) => {
          setPlacedOrder((prev: any) => ({ ...prev, ...payload.new }));
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [placedOrder?.id]);

  useEffect(() => {
    if (placedOrder && placedOrder.status === 'completed' && !placedOrder.is_delivered) {
      const audio = new Audio('/notification.mp3.wav');
      audio.play().catch((e) => console.log('Ο browser μπλόκαρε τον ήχο: ', e));
      setShowReadyAlert(true);
      setCheckoutStep('success');
      setIsCartOpen(true);
    }
  }, [placedOrder?.status, placedOrder?.is_delivered]);

  const t = getLocalOrderUi(lang, nextOpenTimeStr);

  const getLocaleDateString = (dateStr: string, currentLang: string) => {
    const locales: Record<string, string> = { da: 'da-DK', en: 'en-GB', el: 'el-GR' };
    return new Date(dateStr).toLocaleDateString(locales[currentLang] || 'da-DK');
  };

  const openProfile = async () => {
    setCheckoutStep('profile');
    setIsCartOpen(true);
    auth.fetchOrderHistory();
  };

  const handleRepeatOrder = (pastOrder: any) => {
    if (!pastOrder.items || pastOrder.items.length === 0) return;
    if (cart.length > 0) {
      const confirmClear = window.confirm(
        lang === 'da'
          ? 'Vil du rydde din nuværende kurv for at gentage denne ordre?'
          : lang === 'en'
          ? 'Clear your current cart to repeat this order?'
          : 'Θέλετε να αδειάσετε το τωρινό καλάθι για να επαναλάβετε την παραγγελία;'
      );
      if (!confirmClear) return;
      clearCart();
    }
    pastOrder.items.forEach((pastItem: any) => {
      const originalProduct = menuItems.find((m) => m.id === pastItem.id) || {};
      const itemToReAdd = {
        ...originalProduct,
        id: pastItem.id,
        title_da: pastItem.title_da || originalProduct.title_da,
        title_en: pastItem.title_en || originalProduct.title_en,
        title_el: pastItem.title_el || originalProduct.title_el,
        final_price: pastItem.unit_price_dkk,
        price_takeaway: pastItem.unit_price_dkk,
        selectedOptions: pastItem.selectedOptions || [],
        note: pastItem.note || '',
      };
      addToCart(itemToReAdd, pastItem.quantity);
    });
    setCheckoutStep('cart');
  };

  const handleProductClick = (item: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const category = normalizeCategoryKey(item.category);
    if (
      category === 'DRINKS' ||
      category === 'BEERS' ||
      category === 'SODAVAND' ||
      category === 'ØL' ||
      category === 'DIPS'
    ) {
      const cartItem = { ...item, final_price: getItemPrice(item), selectedOptions: [], note: '' };
      addToCart(cartItem, 1);
    } else {
      setActiveProduct(item);
    }
  };

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isHolidayClosed) {
      return alert(HOLIDAY_SHUTDOWN_CONFIG.blockAlert[lang]);
    }
    if (isMidnightTakeawayClosed) {
      return alert(
        lang === 'da'
          ? 'Butikken er åben! Efter kl. 00:00 (fre/lør nat) tager vi kun imod bestillinger direkte ved disken på Ved Stranden 21.'
          : lang === 'en'
          ? 'The restaurant is open! After midnight (Fri/Sat night) we only take orders directly at the counter at Ved Stranden 21.'
          : 'Το κατάστημα είναι ανοιχτό! Μετά τις 00:00 (Παρ/Σαβ βράδυ) δεχόμαστε παραγγελίες μόνο απευθείας στο κατάστημα (Ved Stranden 21).'
      );
    }
    if (requestedTime === 'ASAP' && !storeOpen) return alert(ui.closedStore);
    if (requestedTime !== 'ASAP' && isValidScheduledTime && !isValidScheduledTime(requestedTime)) {
      return alert(
        lang === 'da'
          ? 'Den valgte tid er uden for åbningstiden. Vælg venligst et gyldigt tidspunkt.'
          : lang === 'en'
          ? 'The selected time is outside opening hours. Please choose a valid time.'
          : 'Η επιλεγμένη ώρα είναι εκτός ωραρίου λειτουργίας. Παρακαλώ επιλέξτε έγκυρη ώρα.'
      );
    }
    if (isLocked) return alert('Limit reached.');
    if (!auth.customerName || !auth.customerPhone) return alert('Missing details.');

    const itemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    trackCheckoutEvent('submit_order_clicked', {
      lang,
      payment_method: paymentMethod,
      requested_time: requestedTime,
      items_count: itemsCount,
      total_dkk: Number(finalTotal.toFixed(2)),
    });

    setIsSubmitting(true);
    try {
      const payload = {
        user_id: auth.user?.id || null,
        order_type: 'takeaway',
        customer_name: auth.customerName,
        customer_phone: auth.customerPhone.replace(/\s+/g, ''),
        requested_time: requestedTime,
        notes: orderNote,
        items: cart.map((c) => ({
          id: c.item.id,
          title_da: c.item.title_da,
          title_el: c.item.title_el,
          quantity: c.quantity,
          unit_price_dkk: getItemPrice(c.item),
          selectedOptions: c.item.selectedOptions || [],
          note: c.item.note || '',
        })),
        subtotal_dkk: subtotal,
        discount_dkk: loyaltyDiscount,
        vat_moms_dkk: vatMoms,
        total_price: finalTotal,
        payment_method: paymentMethod === 'card' ? 'ΚΑΡΤΑ' : 'ΜΕΤΡΗΤΑ',
        status: 'pending',
      };
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert([payload])
        .select()
        .single();
      if (orderError) throw orderError;

      trackCheckoutEvent('order_created', {
        order_id: orderData.id,
        lang,
        payment_method: paymentMethod,
        requested_time: requestedTime,
        items_count: itemsCount,
        total_dkk: Number(finalTotal.toFixed(2)),
      });

      setPlacedOrder(orderData);
      localStorage.setItem('hellas_active_order', orderData.id);
      await supabase.from('action_logs').insert([
        {
          action_type: 'TAKEAWAY_ORDER_CREATED',
          order_id: orderData.id,
          details: {
            company: 'Nordic-mythos 1 ApS',
            user: auth.user?.email || 'Guest',
            total_dkk: finalTotal,
          },
        },
      ]);
      if (auth.user?.id) {
        const { data: settings } = await supabase
          .from('store_settings')
          .select('loyalty_earn_percentage')
          .eq('id', 1)
          .single();
        const earnPct = settings ? settings.loyalty_earn_percentage : 5;
        const earnedCashback = Number((finalTotal * (earnPct / 100)).toFixed(2));
        const { data: loyaltyData } = await supabase
          .from('customers_loyalty')
          .select('*')
          .eq('user_id', auth.user.id)
          .single();
        const currentBalance = loyaltyData?.wallet_balance ? Number(loyaltyData.wallet_balance) : 0;
        await supabase.from('customers_loyalty').upsert({
          user_id: auth.user.id,
          wallet_balance: currentBalance - loyaltyDiscount + earnedCashback,
          total_orders: (loyaltyData?.total_orders || 0) + 1,
          total_spent_dkk: Number(loyaltyData?.total_spent_dkk || 0) + finalTotal,
        });
      }
      const newTotal = ordersPlaced + 1;
      setOrdersPlaced(newTotal);
      localStorage.setItem('servato_orders', newTotal.toString());
      localStorage.setItem('servato_time', Date.now().toString());
      clearCart();
      setCheckoutStep('success');
      setOrderNote('');
    } catch (error: any) {
      const errorMessage = error?.message || 'Unknown checkout error';
      const errorCode = error?.code || null;

      trackCheckoutEvent('order_insert_failed', {
        error_code: errorCode || 'unknown',
        lang,
        payment_method: paymentMethod,
        requested_time: requestedTime,
        items_count: itemsCount,
        total_dkk: Number(finalTotal.toFixed(2)),
      });

      Sentry.captureException(error instanceof Error ? error : new Error(errorMessage), {
        tags: {
          area: 'checkout',
          step: 'orders_insert',
          payment_method: paymentMethod,
          lang,
        },
        extra: {
          errorCode,
          orderType: 'takeaway',
          requestedTime,
          itemsCount,
          totalPrice: finalTotal,
          hasUser: Boolean(auth.user?.id),
        },
      });

      try {
        await logCheckoutErrorAdmin({
          step: 'orders_insert',
          errorMessage,
          errorCode,
          orderType: 'takeaway',
          itemsCount,
          totalPrice: finalTotal,
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
        });
      } catch (logErr) {
        console.error('Failed to invoke logCheckoutErrorAdmin:', logErr);
      }

      alert('Σφάλμα: ' + errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCustomerPickup = async () => {
    if (!placedOrder) return;
    const { error } = await supabase.from('orders').update({ is_delivered: true }).eq('id', placedOrder.id);
    if (error) alert('⚠️ Η βάση δεδομένων απέρριψε την ενημέρωση!');
    localStorage.removeItem('hellas_active_order');
    setPlacedOrder(null);
    clearCart();
    setCheckoutStep('review');
  };

  const getItemsForCategory = (cat: string) => {
    if (cat === 'POPULAR') return menuItems.filter((i) => i.popular);
    const target = normalizeCategoryKey(cat);
    return menuItems.filter((i) => normalizeCategoryKey(i.category) === target);
  };

  const getItemsForDisplay = () => {
    if (!searchQuery) return menuItems;
    const q = searchQuery.toLowerCase();
    return menuItems.filter(
      (item) =>
        (item.title_da && item.title_da.toLowerCase().includes(q)) ||
        (item.title_en && item.title_en.toLowerCase().includes(q)) ||
        (item.title_el && item.title_el.toLowerCase().includes(q)) ||
        (item.desc_da && item.desc_da.toLowerCase().includes(q))
    );
  };

  const hasRecommended = menuItems.some((p) => p.popular);
  const rawCategories = [
    ...new Set(menuItems.map((p) => normalizeCategoryKey(p.category)).filter(Boolean)),
  ];

  const uniqueCategories = rawCategories.sort((a, b) => {
    const orderA = categoryMap[a]?.sort_order ?? 999;
    const orderB = categoryMap[b]?.sort_order ?? 999;
    if (orderA !== orderB) return orderA - orderB;
    return a.localeCompare(b);
  });

  const displayCategories = hasRecommended ? ['POPULAR', ...uniqueCategories] : uniqueCategories;
  const displayedItems = getItemsForDisplay();

  useEffect(() => {
    if (displayCategories.length > 0 && !activeCategory) {
      setActiveCategory(displayCategories[0]);
    }
  }, [displayCategories, activeCategory]);

  useEffect(() => {
    if (searchQuery || isLoading || displayCategories.length === 0) return;

    const handleScroll = () => {
      const headerOffset = 220;
      let currentCat = displayCategories[0];

      for (const cat of displayCategories) {
        const el = document.getElementById(`category-${cat}`);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= headerOffset) {
          currentCat = cat;
        } else {
          break;
        }
      }

      setActiveCategory(currentCat);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [searchQuery, isLoading, displayCategories]);

  const scrollToCategory = (cat: string) => {
    setActiveCategory(cat);
    setIsCategoryDropdownOpen(false);
    const element = document.getElementById(`category-${normalizeCategoryKey(cat)}`);
    if (element) {
      const y = element.getBoundingClientRect().top + window.scrollY - 205;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  };

  const categoryLabelText =
    lang === 'da' ? 'Kategori' : lang === 'en' ? 'Category' : 'Κατηγορία';

  return (
    <div className="min-h-screen font-sans bg-[#0B1120] text-gray-200 selection:bg-[#38BDF8] selection:text-[#0B1120] pb-28 md:pb-12 relative overflow-x-clip">
      {/* Απαλό χριστουγεννιάτικο background & χιόνι (συμβατό με mobile browsers) */}
      {CHRISTMAS_EFFECT_ENABLED && (
        <>
          <style>{`
            @keyframes hellasSnowFall {
              0% {
                transform: translate3d(0, -12vh, 0);
              }
              50% {
                transform: translate3d(12px, 50vh, 0);
              }
              100% {
                transform: translate3d(-10px, 110vh, 0);
              }
            }
            .hellas-snowflake {
              position: fixed;
              top: -12vh;
              border-radius: 9999px;
              background: radial-gradient(circle, rgba(255, 255, 255, 0.98) 0%, rgba(186, 230, 253, 0.55) 100%);
              box-shadow: 0 0 8px rgba(255, 255, 255, 0.4);
              animation-name: hellasSnowFall;
              animation-timing-function: linear;
              animation-iteration-count: infinite;
              will-change: transform;
            }
          `}</style>

          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
          >
            <div className="absolute -top-28 -left-24 w-96 h-96 rounded-full bg-rose-500/10 blur-3xl" />
            <div className="absolute top-1/4 -right-24 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="absolute bottom-0 left-1/3 w-[32rem] h-72 rounded-full bg-amber-300/5 blur-3xl" />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
          >
            {SNOWFLAKES.map((flake, idx) => (
              <span
                key={idx}
                className="hellas-snowflake"
                style={{
                  left: flake.left,
                  width: `${flake.size}px`,
                  height: `${flake.size}px`,
                  opacity: flake.opacity,
                  animationDuration: flake.duration,
                  animationDelay: flake.delay,
                }}
              />
            ))}
          </div>
        </>
      )}

      {/* 1. ΣΤΑΘΕΡΟ HEADER */}
      <header className="bg-[#0B1120]/85 backdrop-blur-xl p-4 flex justify-between items-center z-50 sticky top-0 border-b border-rose-400/15 shadow-sm transition-all duration-300">
        <div className="flex items-center gap-3">
          <Link href="/">
            <Image
              src="/logo.png"
              alt="Logo"
              width={38}
              height={38}
              className="object-contain cursor-pointer hover:scale-105 transition-transform"
            />
          </Link>
          {CHRISTMAS_EFFECT_ENABLED && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-200 border border-rose-400/30">
              🎄 {lang === 'da' ? 'Glædelig jul' : lang === 'en' ? 'Merry Christmas' : 'Καλές γιορτές'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 md:gap-5">
          <div className="flex gap-1 text-lg bg-slate-800/50 p-1 rounded-full border border-white/5">
            <button
              onClick={() => setLang('da')}
              className={`w-8 h-8 flex items-center justify-center rounded-full transition-all duration-300 ${
                lang === 'da'
                  ? 'bg-[#38BDF8] shadow-md'
                  : 'opacity-50 hover:opacity-100 hover:bg-slate-700/50'
              }`}
            >
              🇩🇰
            </button>
            <button
              onClick={() => setLang('en')}
              className={`w-8 h-8 flex items-center justify-center rounded-full transition-all duration-300 ${
                lang === 'en'
                  ? 'bg-[#38BDF8] shadow-md'
                  : 'opacity-50 hover:opacity-100 hover:bg-slate-700/50'
              }`}
            >
              🇬🇧
            </button>
            <button
              onClick={() => setLang('el')}
              className={`w-8 h-8 flex items-center justify-center rounded-full transition-all duration-300 ${
                lang === 'el'
                  ? 'bg-[#38BDF8] shadow-md'
                  : 'opacity-50 hover:opacity-100 hover:bg-slate-700/50'
              }`}
            >
              🇬🇷
            </button>
          </div>

          <button
            onClick={() => {
              auth.user ? openProfile() : openCartDrawer('auth');
            }}
            className="w-10 h-10 bg-slate-800/50 rounded-full flex items-center justify-center text-gray-300 border border-white/5 hover:bg-slate-700 hover:text-white transition-all duration-300"
          >
            <Icons.User />
          </button>

          <button
            onClick={() => openCartDrawer()}
            className="hidden md:flex bg-[#38BDF8] text-[#0B1120] px-5 py-2.5 rounded-full font-bold items-center gap-2 transition-all duration-300 hover:bg-sky-400 active:scale-95"
          >
            <Icons.Cart />{' '}
            <span className="text-sm border-l border-[#0B1120]/20 pl-2 ml-1">
              {cart.reduce((sum, item) => sum + item.quantity, 0)}
            </span>
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 md:px-6 pt-8 relative z-10">
        {/* 2. ΠΛΗΡΟΦΟΡΙΕΣ ΚΑΤΑΣΤΗΜΑΤΟΣ */}
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-extrabold mb-3 text-white tracking-tight pt-2">
            <span className="relative inline-block">
              {CHRISTMAS_EFFECT_ENABLED && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 64 48"
                  className="pointer-events-none absolute -top-5 -left-3.5 w-10 h-8 md:w-12 md:h-9 -rotate-12 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
                >
                  <path
                    d="M10 34 C14 14, 34 6, 52 18 C56 21, 59 25, 61 29 L55 31 C52 25, 45 20, 36 20 C25 20, 19 27, 17 35 Z"
                    fill="#dc2626"
                  />
                  <rect x="7" y="32" width="44" height="10" rx="5" fill="#f8fafc" />
                  <circle cx="58" cy="30" r="5.5" fill="#f8fafc" />
                </svg>
              )}
              H
            </span>
            ellas Aalborg
          </h1>

          <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-gray-400 mb-5">
            {effectiveStoreOpen ? (
              <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>Open
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-red-400 font-bold">
                <span className="w-2 h-2 rounded-full bg-red-400"></span>
                {isHolidayClosed
                  ? lang === 'da'
                    ? 'Juleferie (Lukket)'
                    : lang === 'en'
                    ? 'Holiday Closed'
                    : 'Διακοπές (Κλειστό)'
                  : isScheduledOpen
                  ? t.paused
                  : t.closed}
              </span>
            )}

            {!effectiveStoreOpen && !isScheduledOpen && !isHolidayClosed && <span className="text-gray-600">•</span>}
            {!effectiveStoreOpen && !isScheduledOpen && !isHolidayClosed && <span>{t.opensAt}</span>}
          </div>

          {HOLIDAY_SHUTDOWN_CONFIG.enabled && (
            <div className="mb-5 bg-rose-950/50 border border-rose-400/35 text-rose-100 px-4 py-3 rounded-xl text-xs sm:text-sm font-bold leading-relaxed shadow-sm">
              {HOLIDAY_SHUTDOWN_CONFIG.banner[lang]}
            </div>
          )}

          {effectiveStoreOpen && isMidnightTakeawayClosed && (
            <div className="mb-5 bg-amber-500/10 border border-amber-500/30 text-amber-200 px-4 py-3 rounded-xl text-xs font-bold leading-relaxed">
              {lang === 'da'
                ? '🟢 Butikken er åben! Efter kl. 00:00 (fre/lør nat) tager vi kun imod bestillinger direkte ved disken på Ved Stranden 21.'
                : lang === 'en'
                ? '🟢 We are open! After midnight (Fri/Sat night) we only take orders directly at the counter at Ved Stranden 21.'
                : '🟢 Το κατάστημα είναι ανοιχτό! Μετά τις 00:00 (Παρ/Σαβ βράδυ) δεχόμαστε παραγγελίες μόνο απευθείας στο κατάστημα (Ved Stranden 21).'}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-gray-300">
            <a
              href="https://www.findsmiley.dk/app/1579343"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 bg-slate-800/50 px-4 py-2 rounded-lg border border-white/5 hover:bg-slate-700 transition-colors"
            >
              <Icons.Check /> {t.smiley}
            </a>

            <button
              onClick={() => setIsDetailsModalOpen(true)}
              className="flex items-center gap-1.5 bg-slate-800/50 px-4 py-2 rounded-lg border border-white/5 hover:bg-slate-700 transition-colors"
            >
              <Icons.Info /> {t.details}
            </button>

            {!auth.user && (
              <button
                onClick={() => {
                  openCartDrawer('auth');
                }}
                className="flex items-center gap-1.5 bg-[#38BDF8]/10 text-[#38BDF8] px-4 py-2 rounded-lg border border-[#38BDF8]/20 hover:bg-[#38BDF8]/20 transition-colors"
              >
                <Icons.Gift /> {t.promoBadge}
              </button>
            )}
          </div>
        </div>

        {/* 3. ΜΠΑΡΑ ΑΝΑΖΗΤΗΣΗΣ + COMPACT STICKY CATEGORY DROPDOWN */}
        <div className="mb-6 sticky top-[70px] md:top-[74px] z-40 bg-[#0B1120]/95 backdrop-blur-xl py-2.5 -mx-4 px-4 md:mx-0 md:px-0 border-b border-white/10 shadow-md transition-all">
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
            <div className="relative group flex-1">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-[#38BDF8] transition-colors">
                <Icons.Search />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.search}
                className="w-full bg-slate-800/70 border border-white/10 text-white rounded-xl py-2.5 pl-12 pr-4 font-medium text-sm outline-none focus:border-[#38BDF8]/60 focus:bg-slate-800 transition-all placeholder:text-gray-500"
              />
            </div>

            {!searchQuery && !isLoading && displayCategories.length > 0 && (
              <div className="relative shrink-0 sm:min-w-[230px]">
                <button
                  type="button"
                  onClick={() => setIsCategoryDropdownOpen((prev) => !prev)}
                  className="w-full bg-slate-800 hover:bg-slate-700/90 border border-[#38BDF8]/30 text-white rounded-xl px-4 py-2.5 text-sm font-bold flex items-center justify-between gap-3 transition-all"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-[#38BDF8] shrink-0" />
                    <span className="text-[11px] uppercase tracking-wider text-gray-400 shrink-0">
                      {categoryLabelText}:
                    </span>
                    <span className="text-[#38BDF8] truncate">
                      {translateCategory(activeCategory || displayCategories[0], lang, categoryMap)}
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
                      className="fixed inset-0 z-30"
                      onClick={() => setIsCategoryDropdownOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-full sm:w-64 max-h-72 overflow-y-auto rounded-xl bg-[#0F172A] border border-white/15 shadow-2xl py-1.5 z-50">
                      {displayCategories.map((cat) => {
                        const isCurrent = (activeCategory || displayCategories[0]) === cat;
                        const count = getItemsForCategory(cat).length;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => scrollToCategory(cat)}
                            className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                              isCurrent
                                ? 'bg-[#38BDF8]/15 text-[#38BDF8] font-extrabold'
                                : 'text-gray-200 hover:bg-slate-800 font-semibold'
                            }`}
                          >
                            <span className="truncate">
                              {translateCategory(cat, lang, categoryMap)}
                            </span>
                            <span className="text-xs text-gray-400 shrink-0">
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 4. ΛΙΣΤΑ ΠΡΟΪΟΝΤΩΝ */}
        <div>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center my-24 opacity-60">
              <div className="w-10 h-10 border-2 border-[#38BDF8] border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="font-bold text-gray-400 text-sm tracking-wide">Loading Menu...</p>
            </div>
          ) : searchQuery ? (
            <div className="flex flex-col gap-4">
              <h3 className="font-bold text-lg text-white mb-2">Search Results</h3>
              {displayedItems.length === 0 ? (
                <p className="text-gray-500 text-sm">No items found.</p>
              ) : null}
              {displayedItems.map((item) => {
                const isAvailable = item.is_available !== false;

                return (
                  <div
                    key={item.id}
                    onClick={() => isAvailable && handleProductClick(item)}
                    className={`group backdrop-blur-md p-4 rounded-2xl flex justify-between gap-4 border border-white/5 transition-all relative ${
                      !isAvailable
                        ? 'opacity-60 grayscale pointer-events-none bg-slate-900/50'
                        : 'bg-slate-800/30 hover:bg-slate-800/50 hover:border-white/10 cursor-pointer'
                    }`}
                  >
                    {!isAvailable && (
                      <div className="absolute top-3 right-3 bg-red-600 text-white text-[10px] font-black uppercase px-3 py-1.5 rounded-md z-10 shadow-lg transform rotate-3 border border-red-800">
                        SOLD OUT
                      </div>
                    )}

                    <div className="flex-1 flex flex-col justify-center py-1">
                      <h3 className="font-bold text-base text-white mb-1.5 leading-tight">
                        {item[`title_${lang}`] || item.name}
                      </h3>
                      <p className="text-sm text-gray-400 line-clamp-2 mb-3 leading-relaxed">
                        {item[`desc_${lang}`] || ''}
                      </p>
                      <span className="font-bold text-[#38BDF8] text-[15px]">
                        {getItemPrice(item)} DKK
                      </span>
                    </div>

                    <div className="relative w-28 h-28 shrink-0 rounded-xl bg-slate-800/50">
                      {item.image_path ? (
                        <img
                          src={`${supabaseImageUrl}${item.image_path}`}
                          alt="Food"
                          className="w-full h-full object-cover rounded-xl"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-600">
                          <Icons.Search />
                        </div>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isAvailable) handleProductClick(item, e);
                        }}
                        className={`absolute -bottom-2 -right-2 w-10 h-10 rounded-full flex items-center justify-center shadow-lg border-4 border-[#0F172A] transition-transform ${
                          !isAvailable
                            ? 'bg-gray-700 text-gray-500'
                            : 'bg-[#38BDF8] text-[#0B1120] active:scale-95 hover:bg-sky-400'
                        }`}
                      >
                        <Icons.Plus />
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="text-center mt-8">
                <p className="text-gray-400 text-sm font-medium inline-flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2 rounded-full">
                  <span className="text-[#38BDF8]">ℹ️</span> {ALLERGY_TEXT[lang]}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-10">
              {displayCategories.map((cat) => {
                const items = getItemsForCategory(cat);
                if (items.length === 0) return null;

                return (
                  <div key={cat} id={`category-${cat}`} className="scroll-mt-44">
                    <h3 className="text-2xl font-bold text-white mb-5 tracking-tight">
                      {translateCategory(cat, lang, categoryMap)}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {items.map((item) => {
                        const isAvailable = item.is_available !== false;

                        return (
                          <div
                            key={item.id}
                            onClick={() => isAvailable && handleProductClick(item)}
                            className={`group backdrop-blur-md p-4 rounded-2xl flex justify-between gap-4 border border-white/5 transition-all relative ${
                              !isAvailable
                                ? 'opacity-60 grayscale pointer-events-none bg-slate-900/50'
                                : 'bg-slate-800/30 hover:bg-slate-800/50 hover:border-white/10 cursor-pointer'
                            }`}
                          >
                            {!isAvailable && (
                              <div className="absolute top-3 right-3 bg-red-600 text-white text-[10px] font-black uppercase px-3 py-1.5 rounded-md z-10 shadow-lg transform rotate-3 border border-red-800">
                                SOLD OUT
                              </div>
                            )}

                            <div className="flex-1 flex flex-col justify-center py-1">
                              <h3 className="font-bold text-base text-white mb-1.5 leading-tight">
                                {item[`title_${lang}`] || item.name}
                              </h3>
                              <p className="text-sm text-gray-400 line-clamp-2 mb-3 leading-relaxed">
                                {item[`desc_${lang}`] || ''}
                              </p>
                              <span className="font-bold text-[#38BDF8] text-[15px]">
                                {getItemPrice(item)} DKK
                              </span>
                            </div>

                            <div className="relative w-28 h-28 shrink-0 rounded-xl bg-slate-800/50">
                              {item.image_path ? (
                                <img
                                  src={`${supabaseImageUrl}${item.image_path}`}
                                  alt="Food"
                                  className="w-full h-full object-cover rounded-xl"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-600">
                                  <Icons.Search />
                                </div>
                              )}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isAvailable) handleProductClick(item, e);
                                }}
                                className={`absolute -bottom-2 -right-2 w-10 h-10 rounded-full flex items-center justify-center shadow-lg border-4 border-[#0F172A] transition-transform ${
                                  !isAvailable
                                    ? 'bg-gray-700 text-gray-500'
                                    : 'bg-[#38BDF8] text-[#0B1120] active:scale-95 hover:bg-sky-400'
                                }`}
                              >
                                <Icons.Plus />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <div className="text-center mt-4">
                <p className="text-gray-400 text-sm font-medium inline-flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2 rounded-full">
                  <span className="text-[#38BDF8]">ℹ️</span> {ALLERGY_TEXT[lang]}
                </p>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* 5. FLOATING PILL CART (ΚΙΝΗΤΑ) */}
      {cart.length > 0 && !isCartOpen && (
        <div className="fixed bottom-6 left-4 right-4 z-40 md:hidden animate-fade-in-up">
          <button
            onClick={() => openCartDrawer()}
            className="w-full bg-[#38BDF8] text-[#0B1120] py-4 rounded-2xl font-bold uppercase tracking-wide shadow-xl flex justify-between items-center px-5 transition-transform active:scale-95"
          >
            <span className="bg-[#0B1120] text-white w-7 h-7 rounded-full flex items-center justify-center text-sm">
              {cart.reduce((sum, item) => sum + item.quantity, 0)}
            </span>
            <span className="text-sm">{t.viewOrder}</span>
            <span className="text-sm">{finalTotal.toFixed(2)} kr.</span>
          </button>
        </div>
      )}

      <RestaurantInfoModal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        lang={lang}
        t={t}
        storeSchedule={storeSchedule}
      />

      {activeProduct && (
        <ProductModal
          activeProduct={activeProduct}
          lang={lang}
          closeModal={() => {
            setActiveProduct(null);
            setEditingCartItem(null);
          }}
          addToCart={addToCart}
          editCartItem={editCartItem}
          editingCartItem={editingCartItem}
          supabaseImageUrl={supabaseImageUrl}
        />
      )}

      <CheckoutSidebar
        isCartOpen={isCartOpen}
        setIsCartOpen={setIsCartOpen}
        checkoutStep={checkoutStep}
        setCheckoutStep={setCheckoutStep}
        lang={lang}
        ui={ui}
        t={t}
        auth={auth}
        cart={cart}
        updateQuantity={updateQuantity}
        removeFromCart={removeFromCart}
        addToCart={addToCart}
        setActiveProduct={setActiveProduct}
        getItemPrice={getItemPrice}
        subtotal={subtotal}
        finalTotal={finalTotal}
        loyaltyDiscount={loyaltyDiscount}
        setLoyaltyDiscount={setLoyaltyDiscount}
        storeSettings={storeSettings}
        storeOpen={effectiveStoreOpen}
        isMidnightTakeawayClosed={isMidnightTakeawayClosed}
        generateTimeSlots={generateTimeSlots}
        getTimeBounds={getTimeBounds}
        isValidScheduledTime={isValidScheduledTime}
        requestedTime={requestedTime}
        setRequestedTime={setRequestedTime}
        orderNote={orderNote}
        setOrderNote={setOrderNote}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        submitOrder={submitOrder}
        isSubmitting={isSubmitting}
        placedOrder={placedOrder}
        handleCustomerPickup={handleCustomerPickup}
        handleRepeatOrder={handleRepeatOrder}
        getLocaleDateString={getLocaleDateString}
        menuItems={menuItems}
        onEditItem={(cartItem: any) => {
          setEditingCartItem(cartItem);
          setActiveProduct(cartItem.item);
          setIsCartOpen(false);
        }}
        onAddNewItem={(item: any) => {
          setEditingCartItem(null);
          setActiveProduct(item);
          setIsCartOpen(false);
        }}
      />

      {showReadyAlert && placedOrder && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[9999] flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-emerald-600 text-white p-8 rounded-[2.5rem] shadow-[0_20px_50px_rgba(16,185,129,0.5)] w-full max-w-sm text-center border-4 border-emerald-400 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white/20 via-transparent to-transparent pointer-events-none"></div>
            <span className="text-6xl mb-4 block drop-shadow-lg animate-bounce">🛍️</span>
            <h2 className="text-3xl font-black uppercase tracking-widest mb-2 drop-shadow-md">
              {lang === 'da' ? 'Mad Er Klar!' : lang === 'en' ? 'Order Ready!' : 'ΕΤΟΙΜΟ!'}
            </h2>
            <p className="text-emerald-100 font-bold text-lg mb-8 drop-shadow-sm">
              {lang === 'da'
                ? 'Din ordre er klar til afhentning.'
                : lang === 'en'
                ? 'Your order is ready for pickup.'
                : 'Η παραγγελία σας είναι έτοιμη για παραλαβή.'}
            </p>
            <button
              onClick={() => {
                setShowReadyAlert(false);
                setCheckoutStep('success');
                setIsCartOpen(true);
              }}
              className="bg-white text-emerald-700 w-full py-4 rounded-2xl font-black uppercase tracking-widest shadow-lg active:scale-95 transition-transform"
            >
              {lang === 'da' ? 'Jeg er på vej' : lang === 'en' ? 'I am on my way' : 'ΕΡΧΟΜΑΙ'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
