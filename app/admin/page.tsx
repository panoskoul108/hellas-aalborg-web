'use client';
import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabase';
import { PrintTicket } from './PrintTicket';
import OrderTimer from '@/components/admin/OrderTimer';
import { OrderCard } from '../../components/admin/OrderCard';
import HistoryPanel from '../../components/admin/HistoryPanel';
import SettingsPanel from '../../components/admin/SettingsPanel';
import PinLockScreen from '@/components/admin/PinLockScreen';
import AdminChatDrawer from '@/components/admin/AdminChatDrawer';
import OrderDetailsModal from '@/components/admin/OrderDetailsModal';
import { useAdminPush } from '@/app/hooks/useAdminPush';
import Link from 'next/link';

import {
  updateStoreSettings,
  deleteSupportChat,
  updateOrderAdmin,
  rollbackOrderLoyaltyAdmin,
  insertSupportChatAdmin,
} from '@/app/actions/storeActions';

const NOTIFICATION_SOUND = "notification.mp3.wav";
const CHAT_SOUND = "chat-alert.mp3.wav";

const isPreorderOrder = (order: any) => {
  if (!order) return false;
  if (order.is_preorder === true || order.order_type === 'preorder') return true;
  if (order.is_asap_order === true || order.order_type === 'asap') return false;

  const reqTime = order.requested_time;
  if (!reqTime || typeof reqTime !== 'string') return false;

  const normalized = reqTime.trim().toLowerCase();
  if (normalized === 'asap' || normalized.includes('hurtigst')) return false;

  return /^\d{1,2}:\d{2}(:\d{2})?$/.test(reqTime.trim());
};

export default function AdminDashboard() {
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // -- PIN, ΗΧΟΣ ΚΑΙ ΥΠΕΝΘΥΜΙΣΕΙΣ --
  const prevCountRef = useRef(0);
  const remindedOrdersRef = useRef<Set<number>>(new Set());

  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [expectedPin, setExpectedPin] = useState('1234');
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState(false);

  const [reminderAlert, setReminderAlert] = useState({ show: false, orderId: '', time: '' });

  // -- PUSH ΚΙΝΗΤΟΥ --
  const { pushStatus, pushLoading, handleTogglePushNotifications } = useAdminPush();

  // -- UI STATES --
  const [isPrinting, setIsPrinting] = useState(false);
  const [activePrintOrder, setActivePrintOrder] = useState<any>(null);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'live' | 'history' | 'settings'>('live');
  const [mobileColumn, setMobileColumn] = useState<'pending' | 'preparing' | 'completed'>('pending');
  const [isStoreOpen, setIsStoreOpen] = useState(true);

  // -- SUPPORT CHAT --
  const [supportMessages, setSupportMessages] = useState<any[]>([]);
  const [isChatPanelOpen, setIsChatPanelOpen] = useState(false);
  const [activeChatOrderId, setActiveChatOrderId] = useState<number | null>(null);
  const [chatInput, setChatInput] = useState('');
  const chatMessagesEndRef = useRef<HTMLDivElement>(null);
  const prevChatCountRef = useRef(0);

  const requestWakeLock = async () => {
    try {
      if ('wakeLock' in navigator) {
        await (navigator as any).wakeLock.request('screen');
      }
    } catch (err) {
      console.log('Το Wake Lock απορρίφθηκε ή δεν υποστηρίζεται:', err);
    }
  };

  useEffect(() => {
    const initDash = async () => {
      const { data: pinData } = await supabase.from('pos_settings').select('pin_code').eq('id', 1).single();
      if (pinData) setExpectedPin(pinData.pin_code.trim());

      const { data: storeSettings } = await supabase.from('store_settings').select('accepting_orders').eq('id', 1).single();
      if (storeSettings) setIsStoreOpen(storeSettings.accepting_orders);

      await fetchOrders();
      await fetchChats();
    };
    initDash();
  }, []);

  const fetchOrders = async () => {
    const { data } = await supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(50);
    if (data) setOrders(data);
    setIsLoading(false);
  };

  const fetchChats = async () => {
    const threeDaysAgo = new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString();
    const { data } = await supabase.from('support_chats').select('*').gte('created_at', threeDaysAgo).order('created_at', { ascending: true });
    if (data) setSupportMessages(data);
  };

  useEffect(() => {
    const orderChannel = supabase.channel('admin-orders-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
        if (payload.eventType === 'INSERT') setOrders(prev => [payload.new, ...prev]);
        else if (payload.eventType === 'UPDATE') setOrders(prev => prev.map(o => o.id === payload.new.id ? payload.new : o));
        else if (payload.eventType === 'DELETE') setOrders(prev => prev.filter(o => o.id !== payload.old.id));
      })
      .subscribe();

    const chatChannel = supabase.channel('admin-chats-channel')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_chats' }, (payload) => {
        setSupportMessages(prev => [...prev, payload.new]);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(orderChannel);
      supabase.removeChannel(chatChannel);
    };
  }, []);

  useEffect(() => {
    if (!audioUnlocked) return;
    const interval = setInterval(() => { fetchOrders(); fetchChats(); }, 60000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') { fetchOrders(); fetchChats(); requestWakeLock(); }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => { clearInterval(interval); document.removeEventListener("visibilitychange", handleVisibilityChange); };
  }, [audioUnlocked]);

  const playSound = () => {
    const audio = document.getElementById('order-alert-sound') as HTMLAudioElement;
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(e => console.log("Audio Blocked:", e));
    }
  };

  const playChatSound = () => {
    const audio = document.getElementById('chat-alert-sound') as HTMLAudioElement;
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(e => console.log("Audio Blocked:", e));
    }
  };

  useEffect(() => {
    const pendingCount = orders.filter(o => o.status === 'pending').length;
    if (pendingCount > prevCountRef.current && audioUnlocked) playSound();
    prevCountRef.current = pendingCount;
  }, [orders, audioUnlocked]);

  useEffect(() => {
    const unreadCount = supportMessages.filter(m => !m.is_store).length;
    if (unreadCount > prevChatCountRef.current && audioUnlocked) playChatSound();
    prevChatCountRef.current = unreadCount;
  }, [supportMessages, audioUnlocked]);

  useEffect(() => {
    if (!audioUnlocked) return;
    const pendingCount = orders.filter(o => o.status === 'pending').length;
    let interval: NodeJS.Timeout;
    if (pendingCount > 0) interval = setInterval(() => playSound(), 5000);
    return () => { if (interval) clearInterval(interval); };
  }, [orders, audioUnlocked]);

  useEffect(() => {
    if (!audioUnlocked) return;
    const interval = setInterval(() => {
      const now = new Date();
      const currentTotalMinutes = now.getHours() * 60 + now.getMinutes();

      orders.forEach(order => {
        if (order.status === 'preparing' && isPreorderOrder(order) && order.requested_time) {
          const [reqH, reqM] = order.requested_time.split(':').map(Number);
          let diff = (reqH * 60 + reqM) - currentTotalMinutes;
          if (diff < -720) diff += 1440;

          if (diff > 0 && diff <= 10 && !remindedOrdersRef.current.has(order.id)) {
            playSound();
            setTimeout(() => playSound(), 1000);
            setReminderAlert({ show: true, orderId: order.order_number || order.id.toString().slice(-4), time: order.requested_time.slice(0, 5) });
            remindedOrdersRef.current.add(order.id);
            setTimeout(() => setReminderAlert(prev => ({ ...prev, show: false })), 12000);
          }
        }
      });
    }, 30000);
    return () => clearInterval(interval);
  }, [orders, audioUnlocked]);

  useEffect(() => {
    if (isChatPanelOpen && activeChatOrderId) {
      chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [supportMessages, isChatPanelOpen, activeChatOrderId]);

  useEffect(() => {
    if (sessionStorage.getItem('admin_unlocked') === 'true') {
      setAudioUnlocked(true);
    }
  }, []);

  const handlePinSubmit = () => {
    if (enteredPin === expectedPin) {
      sessionStorage.setItem('admin_unlocked', 'true');
      const audio = document.getElementById('order-alert-sound') as HTMLAudioElement;
      if (audio) {
        audio.muted = true;
        audio.play().then(() => { audio.muted = false; setAudioUnlocked(true); requestWakeLock(); }).catch(() => { setAudioUnlocked(true); requestWakeLock(); });
      } else { setAudioUnlocked(true); requestWakeLock(); }
    } else {
      setPinError(true); setEnteredPin(''); setTimeout(() => setPinError(false), 800);
    }
  };

  const toggleStoreStatus = async () => {
    const newStatus = !isStoreOpen;
    setIsStoreOpen(newStatus);
    try {
      await updateStoreSettings({ accepting_orders: newStatus });
    } catch (error) {
      console.error(error);
      alert("Σφάλμα κατά την αλλαγή κατάστασης. Παρακαλώ ανανεώστε τη σελίδα.");
      setIsStoreOpen(!newStatus);
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    const orderToCancel = orders.find(o => o.id === orderId);
    try {
      await updateOrderAdmin(orderId, { status: 'cancelled' });
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'cancelled' } : o));

      if (orderToCancel?.user_id) {
        const { data: settings } = await supabase.from('store_settings').select('loyalty_earn_percentage').eq('id', 1).single();
        const earnPct = settings ? settings.loyalty_earn_percentage : 5;
        const earnedCashback = Number((orderToCancel.total_price * (earnPct / 100)).toFixed(2));
        const usedDiscount = orderToCancel.discount_dkk || 0;

        await rollbackOrderLoyaltyAdmin({
          p_user_id: orderToCancel.user_id,
          p_used_discount: usedDiscount,
          p_earned_cashback: earnedCashback,
          p_order_total: orderToCancel.total_price
        });
      }
    } catch (error: any) {
      alert("Σφάλμα κατά την ακύρωση (Action): " + error.message);
    }
  };

  const handleAcceptOrder = async (
    order: any,
    exactTime: string | null,
    addedMins: number = 0,
    shouldPrint: boolean = true
  ) => {
    let confirmedTime = exactTime;
    const acceptedAsASAP = !exactTime;

    if (!confirmedTime) {
      const targetDate = new Date();
      targetDate.setMinutes(targetDate.getMinutes() + addedMins);
      const hh = targetDate.getHours().toString().padStart(2, '0');
      const mm = targetDate.getMinutes().toString().padStart(2, '0');
      const ss = targetDate.getSeconds().toString().padStart(2, '0');
      confirmedTime = `${hh}:${mm}:${ss}`;
    }
    const updatedOrder = {
      ...order,
      status: 'preparing',
      requested_time: confirmedTime,
      ...(acceptedAsASAP ? { is_asap_order: true, is_preorder: false } : {}),
    };
    setOrders(prev => prev.map(o => o.id === order.id ? updatedOrder : o));

    try {
      await updateOrderAdmin(order.id, { status: 'preparing', requested_time: confirmedTime });
      if (shouldPrint) {
        setActivePrintOrder(updatedOrder);
        setIsPrinting(true);
      }
      setSelectedOrder(null);
    } catch (error: any) {
      alert("Σφάλμα (Action): " + error.message);
      fetchOrders();
    }
  };

  const handleCompleteOrder = async (order: any) => {
    const completedAt = new Date().toISOString();
    const updatedOrder = { ...order, status: 'completed', completed_at: completedAt };
    setOrders(prev => prev.map(o => o.id === order.id ? updatedOrder : o));
    try {
      await updateOrderAdmin(order.id, { status: 'completed', completed_at: completedAt });
      setSelectedOrder(null);
    } catch (error) {
      console.error(error);
    }
  };

  const handleDismissOrder = async (orderId: number) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, is_delivered: true } : o));
    try {
      await updateOrderAdmin(orderId, { is_delivered: true });
    } catch (error) {
      console.error(error);
    }
  };

  const sendAdminMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeChatOrderId) return;
    const msg = chatInput.trim();
    setChatInput('');
    try {
      await insertSupportChatAdmin({
        order_id: activeChatOrderId,
        message: msg,
        is_store: true
      });
    } catch (error: any) {
      alert("Σφάλμα αποστολής: " + error.message);
    }
  };

  const handleDeleteChat = async () => {
    if (!activeChatOrderId) return;
    if (!window.confirm("Σίγουρα θέλετε να διαγράψετε όλο το ιστορικό μηνυμάτων γι' αυτή την παραγγελία;")) return;
    try {
      await deleteSupportChat(activeChatOrderId);
      setSupportMessages(prev => prev.filter(m => m.order_id !== activeChatOrderId));
      setActiveChatOrderId(null);
    } catch (error) {
      alert("Σφάλμα κατά τη διαγραφή (RLS/Action). Παρακαλώ δοκιμάστε ξανά.");
      console.error(error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B1120] flex items-center justify-center text-[#38BDF8] font-bold text-xl animate-pulse">
        Φόρτωση Ταμείου...
      </div>
    );
  }

  if (!audioUnlocked) {
    return (
      <PinLockScreen
        notificationSound={NOTIFICATION_SOUND}
        chatSound={CHAT_SOUND}
        enteredPin={enteredPin}
        setEnteredPin={setEnteredPin}
        pinError={pinError}
        onPinSubmit={handlePinSubmit}
      />
    );
  }

  const activeChatOrders = Array.from(new Set(supportMessages.map(m => m.order_id)));
  const unreadChatCount = activeChatOrders.filter(id => {
    const msgs = supportMessages.filter(m => m.order_id === id);
    return msgs.length > 0 && !msgs[msgs.length - 1].is_store;
  }).length;

  const pendingOrders = orders.filter(o => o.status === 'pending');
  const preparingOrders = orders
    .filter(o => o.status === 'preparing')
    .sort((a, b) => {
      if (!a.requested_time) return 1;
      if (!b.requested_time) return -1;
      const now = new Date();
      const currentTotalMins = now.getHours() * 60 + now.getMinutes();
      const getDiff = (timeStr: string) => {
        const [h, m] = timeStr.split(':').map(Number);
        let diff = (h * 60 + m) - currentTotalMins;
        if (diff < -720) diff += 1440;
        return diff;
      };
      return getDiff(a.requested_time) - getDiff(b.requested_time);
    });
  const completedOrders = orders.filter(o => o.status === 'completed' && o.is_delivered !== true && (new Date().getTime() - new Date(o.created_at).getTime() < 24 * 60 * 60 * 1000));

  return (
    <>
      <audio id="order-alert-sound" src={NOTIFICATION_SOUND} preload="auto" />
      <audio id="chat-alert-sound" src={CHAT_SOUND} preload="auto" />

      {reminderAlert.show && (
        <div className="fixed top-20 right-3 left-3 sm:left-auto md:top-24 md:right-6 bg-slate-900/95 text-gray-100 px-4 py-3 rounded-2xl shadow-xl z-[9999] border border-amber-500/50 backdrop-blur-md flex items-center justify-between gap-3 w-auto sm:w-full max-w-sm">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="text-lg shrink-0 mt-0.5">⏰</span>
            <div className="min-w-0">
              <p className="font-black text-[11px] uppercase tracking-wider text-amber-400">
                Υπενθύμιση Χρόνου
              </p>
              <p className="text-xs text-gray-200 mt-0.5 leading-snug">
                Η παραγγελία <strong className="text-white">#{reminderAlert.orderId}</strong> είναι για τις <strong className="text-amber-300">{reminderAlert.time}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setReminderAlert(prev => ({ ...prev, show: false }))}
            aria-label="Κλείσιμο ειδοποίησης"
            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-gray-400 hover:text-white flex items-center justify-center text-xs font-black shrink-0 transition-colors border border-white/10"
          >
            ✕
          </button>
        </div>
      )}

      <div className={`min-h-screen font-sans bg-[#0B1120] text-gray-200 bg-[url('/bg.jpg')] bg-cover bg-fixed bg-center relative print:hidden ${isPrinting ? "hidden" : "block"}`}>
        <div className="absolute inset-0 bg-[#0B1120]/85 -z-10"></div>

        <header className="bg-[#0F172A]/95 border-b border-white/10 px-3 py-2.5 md:p-4 sticky top-0 z-40 flex flex-col md:flex-row justify-between items-center gap-2.5 md:gap-4 shadow-lg backdrop-blur-md transition-all">
          <div className="w-full md:w-auto flex justify-between items-center">
            <h1 className="text-base md:text-xl font-black text-white italic tracking-tight">
              HELLAS AALBORG <span className="text-[#38BDF8]">ADMIN</span>
            </h1>

            <div className="flex md:hidden items-center gap-1.5">
              <button
                onClick={handleTogglePushNotifications}
                disabled={pushLoading}
                className={`flex items-center justify-center px-2 h-8 rounded-lg text-[9px] font-black uppercase border transition-colors ${
                  pushStatus === 'enabled'
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                }`}
                title="Push Ειδοποιήσεις Κινητού"
              >
                {pushLoading ? '...' : pushStatus === 'enabled' ? '🔔 ON' : '🔔 PUSH'}
              </button>
              <button onClick={playSound} className="flex items-center justify-center bg-slate-800 text-gray-300 border border-slate-600 w-8 h-8 rounded-lg hover:bg-slate-700 transition-colors text-sm" title="Δοκιμή Ήχου">
                🔊
              </button>
              <button
                onClick={() => { setIsChatPanelOpen(true); setActiveChatOrderId(null); }}
                className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 text-sm"
                title="Μηνύματα"
              >
                💬
                {unreadChatCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] font-black w-4 h-4 flex items-center justify-center rounded-full shadow-lg animate-bounce">
                    {unreadChatCount}
                  </span>
                )}
              </button>
              <button onClick={fetchOrders} className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#38BDF8]/10 text-[#38BDF8] border border-[#38BDF8]/30 text-sm" title="Ανανέωση">
                🔄
              </button>
              <button onClick={() => { setAudioUnlocked(false); setEnteredPin(''); sessionStorage.removeItem('admin_unlocked'); }} className="text-[9px] text-orange-400 bg-orange-500/10 border border-orange-500/30 font-black uppercase px-2.5 h-8 rounded-lg">
                🔒
              </button>
            </div>
          </div>

          <div className="w-full md:w-auto grid grid-cols-3 md:flex bg-slate-900/80 rounded-xl p-1 border border-slate-700/50 shadow-inner">
            <button
              onClick={() => setActiveTab('live')}
              className={`px-2 md:px-6 py-1.5 md:py-2 rounded-lg text-[10px] md:text-xs font-black uppercase transition-all duration-300 ${activeTab === 'live' ? 'bg-[#38BDF8] text-[#0B1120] shadow-md' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              LIVE ΤΑΜΕΙΟ
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-2 md:px-6 py-1.5 md:py-2 rounded-lg text-[10px] md:text-xs font-black uppercase transition-all duration-300 ${activeTab === 'history' ? 'bg-[#38BDF8] text-[#0B1120] shadow-md' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              ΙΣΤΟΡΙΚΟ & Z
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`px-2 md:px-6 py-1.5 md:py-2 rounded-lg text-[10px] md:text-xs font-black uppercase transition-all duration-300 ${activeTab === 'settings' ? 'bg-[#38BDF8] text-[#0B1120] shadow-md' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              ΡΥΘΜΙΣΕΙΣ
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2 md:gap-3 flex-wrap justify-center">
            <button
              onClick={handleTogglePushNotifications}
              disabled={pushLoading}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border shadow-sm ${
                pushStatus === 'enabled'
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/25'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
              }`}
              title="Ενεργοποίηση / Απενεργοποίηση Push Ειδοποιήσεων Κινητού"
            >
              <span>🔔</span>
              <span>
                {pushLoading
                  ? 'PUSH...'
                  : pushStatus === 'enabled'
                  ? 'PUSH ON'
                  : 'PUSH ΚΙΝΗΤΟΥ'}
              </span>
            </button>

            <button
              onClick={toggleStoreStatus}
              className={`hidden lg:flex items-center gap-2 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border shadow-sm ${
                isStoreOpen
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                  : 'bg-red-500 text-white border-red-600 hover:bg-red-600 animate-pulse'
              }`}
            >
              <div className={`w-2.5 h-2.5 rounded-full ${isStoreOpen ? 'bg-emerald-400' : 'bg-white'}`}></div>
              {isStoreOpen ? 'ΑΝΟΙΧΤΟ' : 'ΚΛΕΙΣΤΟ (PAUSE)'}
            </button>

            <Link href="/admin/products" className="hidden lg:flex items-center gap-1.5 bg-purple-600/20 text-purple-400 border border-purple-500/30 hover:bg-purple-600/30 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase shadow-sm transition-colors">
              📋 ΚΑΤΑΛΟΓΟΣ
            </Link>

            <button onClick={playSound} className="hidden sm:flex items-center justify-center bg-slate-800 text-gray-300 border border-slate-600 w-10 h-10 rounded-xl hover:bg-slate-700 transition-colors shadow-sm" title="Δοκιμή Ήχου Παραγγελίας">
              🔊
            </button>

            <button
              onClick={() => { setIsChatPanelOpen(true); setActiveChatOrderId(null); }}
              className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 hover:bg-indigo-500/20 text-lg shadow-sm transition-colors"
              title="Μηνύματα Πελατών"
            >
              💬
              {unreadChatCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full shadow-lg animate-bounce">
                  {unreadChatCount}
                </span>
              )}
            </button>

            <button onClick={fetchOrders} className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#38BDF8]/10 text-[#38BDF8] border border-[#38BDF8]/30 hover:bg-[#38BDF8]/20 text-lg shadow-sm transition-colors" title="Ανανέωση">
              🔄
            </button>

            <div className="h-6 w-px bg-slate-700 hidden sm:block mx-1"></div>

            <button onClick={() => { setAudioUnlocked(false); setEnteredPin(''); sessionStorage.removeItem('admin_unlocked'); }} className="text-[10px] text-orange-400 hover:text-white bg-orange-500/10 hover:bg-orange-500/30 border border-orange-500/30 font-black uppercase px-6 py-2.5 rounded-xl transition-colors shadow-sm">
              ΚΛΕΙΔΩΜΑ
            </button>
          </div>
        </header>

        <div className="lg:hidden px-3 py-2 bg-[#0F172A]/90 border-b border-white/10 grid grid-cols-2 gap-2">
          <button
            onClick={toggleStoreStatus}
            className={`w-full flex justify-center items-center gap-1.5 px-2.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border shadow-sm ${
              isStoreOpen
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                : 'bg-red-500 text-white border-red-600 animate-pulse'
            }`}
          >
            <div className={`w-2 h-2 rounded-full shrink-0 ${isStoreOpen ? 'bg-emerald-400' : 'bg-white'}`}></div>
            <span className="truncate">{isStoreOpen ? 'ΑΝΟΙΧΤΟ' : 'ΚΛΕΙΣΤΟ (PAUSE)'}</span>
          </button>
          <Link href="/admin/products" className="w-full flex justify-center items-center gap-1 bg-purple-600/20 text-purple-400 border border-purple-500/30 px-2.5 py-2 rounded-xl text-[10px] font-black uppercase shadow-sm transition-colors">
            📋 ΚΑΤΑΛΟΓΟΣ
          </Link>
        </div>

        {activeTab === 'live' ? (
          <>
            <div className="lg:hidden sticky top-[93px] md:top-[69px] z-30 bg-[#0B1120]/95 backdrop-blur-md px-3 py-2 border-b border-white/10 grid grid-cols-3 gap-1.5">
              <button
                onClick={() => setMobileColumn('pending')}
                className={`py-2 px-2 rounded-xl text-[10px] font-black uppercase tracking-wide flex items-center justify-center gap-1.5 border transition-all ${
                  mobileColumn === 'pending'
                    ? 'bg-[#38BDF8] text-[#0B1120] border-[#38BDF8] shadow-md'
                    : 'bg-slate-900/80 text-gray-400 border-white/10'
                }`}
              >
                <span>ΝΕΕΣ</span>
                <span className={`px-1.5 py-0.5 rounded-md text-[9px] ${mobileColumn === 'pending' ? 'bg-[#0B1120] text-[#38BDF8]' : 'bg-slate-800 text-gray-300'}`}>
                  {pendingOrders.length}
                </span>
              </button>

              <button
                onClick={() => setMobileColumn('preparing')}
                className={`py-2 px-2 rounded-xl text-[10px] font-black uppercase tracking-wide flex items-center justify-center gap-1.5 border transition-all ${
                  mobileColumn === 'preparing'
                    ? 'bg-orange-500 text-[#0B1120] border-orange-500 shadow-md'
                    : 'bg-slate-900/80 text-gray-400 border-white/10'
                }`}
              >
                <span>ΕΤΟΙΜΑΣΙΑ</span>
                <span className={`px-1.5 py-0.5 rounded-md text-[9px] ${mobileColumn === 'preparing' ? 'bg-[#0B1120] text-orange-400' : 'bg-slate-800 text-gray-300'}`}>
                  {preparingOrders.length}
                </span>
              </button>

              <button
                onClick={() => setMobileColumn('completed')}
                className={`py-2 px-2 rounded-xl text-[10px] font-black uppercase tracking-wide flex items-center justify-center gap-1.5 border transition-all ${
                  mobileColumn === 'completed'
                    ? 'bg-emerald-500 text-[#0B1120] border-emerald-500 shadow-md'
                    : 'bg-slate-900/80 text-gray-400 border-white/10'
                }`}
              >
                <span>ΕΤΟΙΜΕΣ</span>
                <span className={`px-1.5 py-0.5 rounded-md text-[9px] ${mobileColumn === 'completed' ? 'bg-[#0B1120] text-emerald-400' : 'bg-slate-800 text-gray-300'}`}>
                  {completedOrders.length}
                </span>
              </button>
            </div>

            <main className="p-3 md:p-6 max-w-[1800px] mx-auto grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6 animate-fade-in">
              {/* ΝΕΕΣ */}
              <div className={`${mobileColumn === 'pending' ? 'block' : 'hidden'} lg:block bg-[#0F172A]/80 border border-[#38BDF8]/30 rounded-2xl md:rounded-[2rem] p-3 md:p-5 shadow-2xl min-h-[70vh] lg:min-h-[80vh] backdrop-blur-sm`}>
                <div className="hidden lg:flex justify-between items-center mb-6 border-b border-white/10 pb-4">
                  <h2 className="font-black text-lg uppercase text-[#38BDF8] tracking-widest flex items-center gap-2">
                    <span className="relative flex h-3 w-3">
                      {pendingOrders.length > 0 && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>}
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-[#38BDF8]"></span>
                    </span> Νέες
                  </h2>
                  <span className="bg-[#38BDF8] text-[#0B1120] font-black px-3 py-1 rounded-lg text-sm shadow-md">{pendingOrders.length}</span>
                </div>
                <div className="flex flex-col gap-3 md:gap-4">
                  {pendingOrders.length === 0 && (
                    <p className="lg:hidden text-center text-gray-500 text-xs font-bold uppercase py-12">Καμία νέα παραγγελία</p>
                  )}
                  {pendingOrders.map(order => (
                    <div key={order.id} className="flex flex-col gap-1.5 md:gap-2 bg-slate-800/40 p-1.5 md:p-2 rounded-2xl border border-white/10 shadow-sm backdrop-blur-md">
                      <div className="flex justify-between items-center px-2 md:px-4 pt-1.5 md:pt-2 mb-0.5 md:mb-1">
                        <div className="flex items-center gap-2 md:gap-3">
                          <span className="text-[10px] md:text-xs text-gray-400 font-bold uppercase tracking-wider md:tracking-widest">Ληψη: {new Date(order.created_at).toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' })}</span>
                          <button
                            onClick={() => { setIsChatPanelOpen(true); setActiveChatOrderId(order.id); }}
                            className="bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/40 border border-indigo-500/30 px-2 py-0.5 rounded text-[10px] font-black uppercase transition-colors flex items-center gap-1"
                          >
                            💬 Chat
                          </button>
                        </div>
                        <OrderTimer createdAt={order.created_at} requestedTime={order.requested_time} status={order.status} />
                      </div>
                      <OrderCard
                        order={order}
                        onCancel={handleCancelOrder}
                        onAccept={(exactTime: string | null, mins: number, shouldPrint: boolean = true) =>
                          handleAcceptOrder(order, exactTime, mins, shouldPrint)
                        }
                        onView={() => setSelectedOrder(order)}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* ΣΕ ΠΡΟΕΤΟΙΜΑΣΙΑ */}
              <div className={`${mobileColumn === 'preparing' ? 'block' : 'hidden'} lg:block bg-[#0F172A]/70 border border-orange-500/30 rounded-2xl md:rounded-[2rem] p-3 md:p-5 shadow-xl min-h-[70vh] lg:min-h-[80vh] backdrop-blur-sm`}>
                <div className="hidden lg:flex justify-between items-center mb-6 border-b border-white/10 pb-4">
                  <h2 className="font-black text-lg uppercase text-orange-400 tracking-widest">Σε Προετοιμασία</h2>
                  <span className="bg-orange-500 text-[#0B1120] font-black px-3 py-1 rounded-lg text-sm shadow-md">{preparingOrders.length}</span>
                </div>
                <div className="flex flex-col gap-3 md:gap-4">
                  {preparingOrders.length === 0 && (
                    <p className="lg:hidden text-center text-gray-500 text-xs font-bold uppercase py-12">Καμία παραγγελία σε προετοιμασία</p>
                  )}
                  {preparingOrders.map(order => (
                    <div key={order.id} className="flex flex-col gap-1.5 md:gap-2 bg-slate-800/40 p-1.5 md:p-2 rounded-2xl border border-orange-500/20 shadow-sm backdrop-blur-md">
                      <div className="flex justify-between items-center px-2 md:px-4 pt-1.5 md:pt-2 mb-0.5 md:mb-1">
                        <div className="flex items-center gap-2 md:gap-3">
                          <span className="text-[10px] md:text-xs text-gray-400 font-bold uppercase tracking-wider md:tracking-widest">Ληψη: {new Date(order.created_at).toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' })}</span>
                          <button
                            onClick={() => { setIsChatPanelOpen(true); setActiveChatOrderId(order.id); }}
                            className="bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/40 border border-indigo-500/30 px-2 py-0.5 rounded text-[10px] font-black uppercase transition-colors flex items-center gap-1"
                          >
                            💬 Chat
                          </button>
                        </div>
                        <OrderTimer createdAt={order.created_at} requestedTime={order.requested_time} status={order.status} />
                      </div>
                      <OrderCard order={order} onComplete={() => handleCompleteOrder(order)} onPrint={() => { setActivePrintOrder(order); setIsPrinting(true); }} onView={() => setSelectedOrder(order)} />
                    </div>
                  ))}
                </div>
              </div>

              {/* ΟΛΟΚΛΗΡΩΜΕΝΕΣ */}
              <div className={`${mobileColumn === 'completed' ? 'block' : 'hidden'} lg:block bg-slate-900/50 border border-white/5 rounded-2xl md:rounded-[2rem] p-3 md:p-5 opacity-95 lg:opacity-90 hover:opacity-100 transition-opacity min-h-[70vh] lg:min-h-[80vh] backdrop-blur-sm`}>
                <div className="hidden lg:flex justify-between items-center mb-6 border-b border-white/10 pb-4">
                  <h2 className="font-black text-lg uppercase text-gray-400 tracking-widest">Ολοκληρωμένες</h2>
                  <span className="bg-gray-800 text-gray-300 border border-gray-700 font-black px-3 py-1 rounded-lg text-sm shadow-sm">{completedOrders.length}</span>
                </div>
                <div className="flex flex-col gap-2.5 md:gap-3">
                  {completedOrders.length === 0 && (
                    <p className="lg:hidden text-center text-gray-500 text-xs font-bold uppercase py-12">Καμία ολοκληρωμένη παραγγελία</p>
                  )}
                  {completedOrders.slice(0, 20).map(order => (
                    <div key={order.id} className="bg-slate-800/60 p-3 md:p-4 rounded-xl border border-white/5 flex flex-col gap-2 relative shadow-sm backdrop-blur-md">
                      <div className="flex justify-between items-center gap-2">
                        <h3 className="font-black text-sm md:text-base text-gray-200 truncate">#{order.order_number || order.id.toString().slice(-4)} - {order.customer_name}</h3>
                        <span className="text-emerald-400 font-bold text-sm shrink-0">{order.requested_time?.slice(0, 5)}</span>
                      </div>
                      <div className="flex justify-between items-center mt-0.5 md:mt-1">
                        <p className="text-xs text-gray-400 font-bold">{order.total_price} kr. ({order.payment_method})</p>
                        <div className="flex items-center gap-1.5 md:gap-2">
                          <OrderTimer createdAt={order.created_at} requestedTime={order.requested_time} status={order.status} />
                          <button onClick={() => { setIsChatPanelOpen(true); setActiveChatOrderId(order.id); }} className="text-[10px] bg-indigo-700 hover:bg-indigo-600 transition-colors px-2 py-1.5 rounded text-white font-bold border border-indigo-600 shadow-sm" title="Μήνυμα">💬</button>
                          <button onClick={() => setSelectedOrder(order)} className="text-[10px] bg-gray-700 hover:bg-gray-600 transition-colors px-2 py-1.5 rounded text-white font-bold border border-gray-600 shadow-sm">👁️</button>
                          <button onClick={() => handleDismissOrder(order.id)} title="Παραδόθηκε (Απόκρυψη)" className="text-[10px] bg-emerald-600 hover:bg-emerald-500 transition-colors px-2.5 py-1.5 rounded text-white font-black shadow-sm border border-emerald-500">✓</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </main>
          </>
        ) : activeTab === 'history' ? (
          <div className="p-3 md:p-6 max-w-[1800px] mx-auto animate-fade-in">
            <HistoryPanel />
          </div>
        ) : (
          <div className="p-3 md:p-6 max-w-[1800px] mx-auto animate-fade-in">
            <SettingsPanel />
          </div>
        )}
      </div>

      <AdminChatDrawer
        isOpen={isChatPanelOpen}
        onClose={() => setIsChatPanelOpen(false)}
        orders={orders}
        supportMessages={supportMessages}
        activeChatOrderId={activeChatOrderId}
        setActiveChatOrderId={setActiveChatOrderId}
        chatInput={chatInput}
        setChatInput={setChatInput}
        onSendMessage={sendAdminMessage}
        onDeleteChat={handleDeleteChat}
        chatMessagesEndRef={chatMessagesEndRef}
      />

      {isPrinting && (
        <div className="bg-white text-black w-full m-0 p-0">
          <PrintTicket order={activePrintOrder} storeName="HELLAS AALBORG" isThermal={true} hasKitchenEnabled={false} onPrintDone={() => { setIsPrinting(false); setActivePrintOrder(null); }} />
        </div>
      )}

      <OrderDetailsModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onOpenChat={(orderId) => {
          setIsChatPanelOpen(true);
          setActiveChatOrderId(orderId);
        }}
        onPrintOrder={(order) => {
          setActivePrintOrder(order);
          setIsPrinting(true);
        }}
      />

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-shake { animation: shake 0.2s ease-in-out 0s 2; }
      `}} />
    </>
  );
}
