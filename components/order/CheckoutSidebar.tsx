'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import LoyaltyWallet from './LoyaltyWallet';
import SmartUpsell from './SmartUpsell';
import SupportChatView from './SupportChatView';
import AuthCheckoutStep from './AuthCheckoutStep';
import OrderTrackingView from './OrderTrackingView';
import { Icons } from '../Icons';
import { supabase } from '../../app/supabase';
import { trackCheckoutEvent } from '@/lib/analytics';

const CHAT_UI_DICT: Record<string, any> = {
  da: {
    needHelp: 'Brug for hjælp?',
    support: 'Kundeservice',
    typeMsg: 'Skriv en besked...',
    send: 'Send',
    you: 'Dig',
    store: 'Hellas Aalborg',
    empty: 'Skriv dit problem her, så svarer vi hurtigst muligt!',
    callUs: 'RING TIL OS',
    takeawayTag: 'TAKEAWAY - AFHENT I BUTIK',
    forgotPass: 'Glemt adgangskode?',
    resetTitle: 'Nulstil adgangskode',
    resetDesc:
      'Indtast din e-mailadresse, så sender vi et link til at vælge en ny adgangskode.',
    sendResetLink: 'Send nulstillingslink',
    sendingLink: 'Sender...',
    resetSuccess:
      'Hvis der findes en konto med denne e-mail, er der sendt et link til nulstilling af adgangskoden.',
    backToLogin: 'Tilbage til login',
    missingEmail: 'Indtast venligst din e-mailadresse.',
    chooseExactTime: 'Vælg tidspunkt',
    invalidTimeMsg:
      'Butikken er lukket på dette tidspunkt. Vælg et gyldigt tidspunkt inden for åbningstiden.',
  },
  en: {
    needHelp: 'Report a problem',
    support: 'Support Chat',
    typeMsg: 'Type a message...',
    send: 'Send',
    you: 'You',
    store: 'Hellas Aalborg',
    empty: "Describe your issue here and we'll reply ASAP!",
    callUs: 'CALL STORE',
    takeawayTag: 'TAKEAWAY - STORE PICKUP',
    forgotPass: 'Forgot password?',
    resetTitle: 'Reset Password',
    resetDesc:
      'Enter your email address and we will send you a link to set a new password.',
    sendResetLink: 'Send reset link',
    sendingLink: 'Sending...',
    resetSuccess:
      'If an account exists for this email, a password reset link has been sent.',
    backToLogin: 'Back to login',
    missingEmail: 'Please enter your email address.',
    chooseExactTime: 'Choose exact time',
    invalidTimeMsg:
      'Store is closed at this time. Please choose a valid time within opening hours.',
  },
  el: {
    needHelp: 'Αναφορά Προβλήματος',
    support: 'Συνομιλία Υποστήριξης',
    typeMsg: 'Γράψτε το μήνυμά σας...',
    send: 'Αποστολή',
    you: 'Εσείς',
    store: 'Hellas Aalborg',
    empty: 'Γράψτε μας το πρόβλημά σας και θα απαντήσουμε άμεσα!',
    callUs: 'ΚΛΗΣΗ ΚΑΤΑΣΤΗΜΑΤΟΣ',
    takeawayTag: 'TAKEAWAY - ΠΑΡΑΛΑΒΗ ΑΠΟ ΚΑΤΑΣΤΗΜΑ',
    forgotPass: 'Ξέχασα τον κωδικό μου',
    resetTitle: 'Επαναφορά Κωδικού',
    resetDesc:
      'Γράψε το email του λογαριασμού σου για να σου στείλουμε σύνδεσμο ορισμού νέου κωδικού.',
    sendResetLink: 'Αποστολή συνδέσμου',
    sendingLink: 'Αποστολή...',
    resetSuccess:
      'Αν υπάρχει λογαριασμός με αυτό το email, στάλθηκε σύνδεσμος επαναφοράς κωδικού.',
    backToLogin: 'Επιστροφή στη σύνδεση',
    missingEmail: 'Παρακαλώ εισάγετε το email σας.',
    chooseExactTime: 'Ακριβής ώρα',
    invalidTimeMsg:
      'Το κατάστημα είναι κλειστό αυτή την ώρα. Επιλέξτε έγκυρη ώρα εντός ωραρίου.',
  },
};

export default function CheckoutSidebar({
  isCartOpen,
  setIsCartOpen,
  checkoutStep,
  setCheckoutStep,
  lang,
  ui,
  t,
  auth,
  cart,
  updateQuantity,
  removeFromCart,
  addToCart,
  setActiveProduct,
  getItemPrice,
  subtotal,
  finalTotal,
  loyaltyDiscount,
  setLoyaltyDiscount,
  storeSettings,
  storeOpen,
  isMidnightTakeawayClosed = false,
  testForceOpen = false,
  getTimeBounds,
  isValidScheduledTime,
  requestedTime,
  setRequestedTime,
  orderNote,
  setOrderNote,
  paymentMethod,
  setPaymentMethod,
  submitOrder,
  isSubmitting,
  placedOrder,
  handleCustomerPickup,
  handleRepeatOrder,
  getLocaleDateString,
  menuItems,
  onEditItem,
  onAddNewItem,
}: any) {
  const [cooldown, setCooldown] = useState(0);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatOrderId, setActiveChatOrderId] = useState<number | null>(null);
  const [hasUnreadStoreMsg, setHasUnreadStoreMsg] = useState(false);

  const chatUi = CHAT_UI_DICT[lang] || CHAT_UI_DICT['da'];

  useEffect(() => {
    const checkCooldown = () => {
      const lastTime = localStorage.getItem('servato_time');
      if (lastTime) {
        const elapsed = Date.now() - parseInt(lastTime, 10);
        const remaining = 180000 - elapsed;
        if (remaining > 0) setCooldown(Math.ceil(remaining / 1000));
        else setCooldown(0);
      }
    };
    checkCooldown();
    const interval = setInterval(checkCooldown, 1000);
    return () => clearInterval(interval);
  }, [isCartOpen, checkoutStep]);

  useEffect(() => {
    if (!placedOrder?.id || isChatOpen) return;

    const channel = supabase
      .channel(`hidden_chat_${placedOrder.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'support_chats',
          filter: `order_id=eq.${placedOrder.id}`,
        },
        (payload) => {
          if (payload.new.is_store) {
            setHasUnreadStoreMsg(true);
            const audio = new Audio('/chat-alert.mp3.wav');
            audio.play().catch(() => console.log('Audio blocked by browser'));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [placedOrder?.id, isChatOpen]);

  const openSupportChat = (orderId: number) => {
    setActiveChatOrderId(orderId);
    setHasUnreadStoreMsg(false);
    setIsChatOpen(true);
  };

  const goToCheckoutStep = () => {
    const itemsCount = cart.reduce((sum: number, item: any) => sum + item.quantity, 0);
    trackCheckoutEvent('checkout_opened', {
      lang,
      step: 'checkout',
      items_count: itemsCount,
      total_dkk: Number(finalTotal.toFixed(2)),
    });
    setCheckoutStep('checkout');
  };

  if (!isCartOpen) return null;

  const canTakeawayNow = testForceOpen || (storeOpen && !isMidnightTakeawayClosed);
  const bounds = getTimeBounds
    ? getTimeBounds()
    : { canSchedule: canTakeawayNow, minTime: '', maxTime: '', openDisplay: '', closeDisplay: '' };
  const canScheduleNow = testForceOpen || bounds.canSchedule;
  const isCustomTime = requestedTime !== 'ASAP';
  const isSelectedTimeValid = !isCustomTime
    ? canTakeawayNow
    : testForceOpen || (isValidScheduledTime ? isValidScheduledTime(requestedTime) : false);
  const canSubmitWithTime =
    testForceOpen ||
    (!isMidnightTakeawayClosed &&
      (isCustomTime ? canScheduleNow && isSelectedTimeValid : canTakeawayNow));

  return (
    <div className="fixed inset-0 bg-[#0C2D48]/55 backdrop-blur-sm z-50 flex justify-end">
      <div className="w-full md:max-w-md bg-[#F4FAFF] text-[#0C2D48] h-full flex flex-col shadow-2xl md:border-l border-[#BAE6FD] relative overflow-hidden">
        {isChatOpen && activeChatOrderId ? (
          <SupportChatView
            orderId={activeChatOrderId}
            userId={auth.user?.id}
            chatUi={chatUi}
            onBack={() => setIsChatOpen(false)}
          />
        ) : (
          <>
            {/* HEADER ΚΑΛΑΘΙΟΥ */}
            <div className="p-4 md:p-5 border-b border-[#BAE6FD] flex justify-between items-center bg-white shrink-0">
              <h2 className="text-lg font-black text-[#0C2D48] uppercase tracking-wide">
                {checkoutStep === 'profile' ? ui.profileTitle : ui.cartTitle}
              </h2>
              {checkoutStep !== 'success' && (
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    if (checkoutStep === 'review' || checkoutStep === 'profile')
                      setCheckoutStep('cart');
                  }}
                  className="text-[#0C2D48]/65 hover:text-[#0C2D48] transition-colors p-1.5 rounded-lg hover:bg-[#E6F6FC]"
                >
                  <Icons.Close />
                </button>
              )}
            </div>

            {/* ΣΩΜΑ ΚΑΛΑΘΙΟΥ */}
            <div className="flex-1 overflow-y-auto p-4 md:p-5 pb-8">
              {checkoutStep === 'profile' ? (
                <div className="flex flex-col gap-6">
                  <div className="text-center mb-2">
                    <div className="w-16 h-16 bg-white border border-[#BAE6FD] rounded-full mx-auto flex items-center justify-center text-[#0284C7] mb-3 shadow-sm">
                      <Icons.User />
                    </div>
                    <h3 className="text-lg font-black text-[#0C2D48]">
                      {auth.customerName || auth.user?.email}
                    </h3>
                    <p className="text-sm text-[#0C2D48]/70">{auth.customerPhone}</p>
                  </div>
                  <LoyaltyWallet
                    userId={auth.user?.id}
                    subtotal={0}
                    lang={lang}
                    onApplyDiscount={() => {}}
                    settings={storeSettings}
                  />
                  <div className="bg-white rounded-2xl border border-[#BAE6FD] p-5 shadow-sm">
                    <h4 className="text-xs text-[#0E7490] font-black uppercase tracking-wider mb-4 border-b border-[#BAE6FD] pb-2">
                      {ui.myOrders}
                    </h4>
                    {auth.userOrderHistory.length === 0 ? (
                      <p className="text-sm text-[#0C2D48]/60 font-medium">No orders yet.</p>
                    ) : (
                      <ul className="space-y-4">
                        {auth.userOrderHistory.map((o: any) => (
                          <li
                            key={o.id}
                            className="flex flex-col gap-3 border-b border-[#BAE6FD]/60 pb-4 last:border-0 last:pb-0"
                          >
                            <div className="flex justify-between items-start gap-2">
                              <div>
                                <p className="font-black text-[#0C2D48] text-sm">
                                  #{o.order_number || o.id.toString().slice(-4)}
                                </p>
                                <p className="text-xs text-[#0C2D48]/70 mt-1">
                                  {getLocaleDateString(o.created_at, lang)} - {o.total_price} kr.
                                </p>
                                <p className="text-xs text-[#0C2D48]/60 mt-2 leading-relaxed line-clamp-2">
                                  {o.items
                                    ?.map(
                                      (i: any) =>
                                        `${i.quantity}x ${
                                          i[`title_${lang}`] || i.title_en || i.title_da || 'Item'
                                        }`
                                    )
                                    .join(', ')}
                                </p>
                              </div>
                              <div className="flex flex-col items-end gap-2 shrink-0">
                                <span
                                  className={`text-[10px] px-2.5 py-1 rounded font-black uppercase tracking-wide ${
                                    o.status === 'completed'
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                                  }`}
                                >
                                  {o.status}
                                </span>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openSupportChat(o.id)}
                                    className="bg-[#E6F6FC] hover:bg-[#BAE6FD]/60 text-[#0C2D48] w-8 h-8 rounded-lg flex items-center justify-center transition-colors border border-[#BAE6FD]"
                                    title={chatUi.needHelp}
                                  >
                                    💬
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRepeatOrder(o)}
                                    className="text-[#0284C7] bg-[#E6F6FC] hover:bg-[#BAE6FD]/60 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors flex items-center gap-1.5 border border-[#BAE6FD]"
                                  >
                                    <Icons.Repeat /> {t.repeatOrder}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      auth.logout(() => {
                        setIsCartOpen(false);
                        setCheckoutStep('cart');
                      })
                    }
                    className="w-full text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 font-extrabold py-3.5 rounded-xl transition-colors mt-2 text-sm uppercase tracking-wide"
                  >
                    {ui.logout}
                  </button>
                </div>
              ) : checkoutStep === 'review' ? (
                <div className="flex flex-col items-center justify-center py-10 h-full text-center">
                  <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-700 mb-6">
                    <Icons.Check />
                  </div>
                  <h2 className="text-2xl font-black text-[#0C2D48] mb-3 uppercase tracking-wide">
                    {ui.thankYou}
                  </h2>
                  <p className="text-[#0C2D48]/75 text-sm mb-10 px-4 leading-relaxed">
                    {ui.reviewPrompt}
                  </p>
                  <a
                    href="https://g.page/r/CaZD18AavndqEBM/review"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold uppercase tracking-wide py-4 rounded-xl mb-4 block"
                  >
                    {ui.leaveReview}
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutStep('cart');
                      setIsCartOpen(false);
                    }}
                    className="w-full bg-white text-[#0C2D48] border border-[#0284C7]/35 font-extrabold uppercase tracking-wide py-4 rounded-xl hover:bg-[#E6F6FC] transition-colors"
                  >
                    {ui.close}
                  </button>
                </div>
              ) : checkoutStep === 'success' ? (
                <OrderTrackingView
                  placedOrder={placedOrder}
                  lang={lang}
                  ui={ui}
                  t={t}
                  chatUi={chatUi}
                  hasUnreadStoreMsg={hasUnreadStoreMsg}
                  onCustomerPickup={handleCustomerPickup}
                  onOpenChat={openSupportChat}
                />
              ) : checkoutStep === 'auth' ? (
                <AuthCheckoutStep
                  lang={lang}
                  ui={ui}
                  t={t}
                  chatUi={chatUi}
                  auth={auth}
                  onProceedToCheckout={goToCheckoutStep}
                />
              ) : cart.length === 0 ? (
                <div className="text-center text-[#0C2D48]/60 mt-24 flex flex-col items-center">
                  <div className="w-16 h-16 rounded-full bg-white border border-[#BAE6FD] flex items-center justify-center text-[#0284C7] mb-4">
                    <Icons.Cart />
                  </div>
                  <p className="font-semibold text-lg">{ui.emptyCart}</p>
                </div>
              ) : checkoutStep === 'cart' ? (
                <div className="flex flex-col gap-4">
                  <div className="mb-2 flex items-center justify-center gap-2 p-3 rounded-2xl bg-white border border-[#BAE6FD] -mt-2 shadow-sm">
                    <span className="font-black text-[11px] text-[#0E7490] tracking-wider flex items-center gap-2 uppercase">
                      🛍️ {chatUi.takeawayTag}
                    </span>
                  </div>

                  <div className="mb-2 -mt-2">
                    <SmartUpsell
                      cart={cart}
                      menuItems={menuItems}
                      lang={lang}
                      onAdd={(item: any) => {
                        if (item._directAdd) {
                          addToCart(item.item, 1);
                        } else if (onAddNewItem) {
                          onAddNewItem(item);
                        } else {
                          setActiveProduct(item);
                          setIsCartOpen(false);
                        }
                      }}
                    />
                  </div>

                  {cart.map((cartItem: any, idx: number) => (
                    <div
                      key={idx}
                      className="flex flex-col bg-white p-4 rounded-2xl border border-[#BAE6FD] shadow-sm"
                    >
                      <div className="flex justify-between items-center mb-3">
                        <div
                          className="flex-1 pr-3 cursor-pointer group flex flex-col items-start min-w-0"
                          onClick={() => onEditItem && onEditItem(cartItem)}
                        >
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <p className="font-black text-[#0C2D48] text-sm leading-tight group-hover:text-[#0284C7] transition-colors">
                              {cartItem.item[`title_${lang}`] || cartItem.item.name}
                            </p>
                            <span className="text-[10px] font-black uppercase tracking-wider text-[#0E7490] bg-[#E6F6FC] px-2 py-0.5 rounded border border-[#BAE6FD] group-hover:bg-[#0284C7] group-hover:text-white transition-colors">
                              ✎{' '}
                              {lang === 'da'
                                ? 'Ret'
                                : lang === 'en'
                                ? 'Edit'
                                : 'Επεξεργασία'}
                            </span>
                          </div>
                          <p className="text-sm font-extrabold text-[#0E7490]">
                            {getItemPrice(cartItem.item)} DKK
                          </p>
                        </div>
                        <div className="flex items-center gap-2 bg-[#F4FAFF] rounded-lg p-1 border border-[#BAE6FD] shrink-0">
                          <button
                            type="button"
                            onClick={() => updateQuantity(cartItem.cartId, -1)}
                            className="w-8 h-8 flex items-center justify-center text-[#0C2D48] hover:bg-[#E6F6FC] rounded-md font-black transition-colors"
                          >
                            -
                          </button>
                          <span className="font-black text-sm w-4 text-center text-[#0C2D48]">
                            {cartItem.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(cartItem.cartId, 1)}
                            className="w-8 h-8 flex items-center justify-center text-[#0C2D48] hover:bg-[#E6F6FC] rounded-md font-black transition-colors"
                          >
                            +
                          </button>
                        </div>
                        <div className="ml-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => removeFromCart(cartItem.cartId)}
                            className="text-[#0C2D48]/45 hover:text-rose-600 p-2 transition-colors"
                          >
                            <Icons.Close />
                          </button>
                        </div>
                      </div>
                      {cartItem.item.selectedOptions?.length > 0 && (
                        <p className="text-xs text-[#0C2D48]/75 border-t border-[#BAE6FD]/60 pt-3 mt-1">
                          + {cartItem.item.selectedOptions.join(', ')}
                        </p>
                      )}
                      {cartItem.item.note && (
                        <p className="text-xs text-[#0C2D48]/65 italic mt-2">
                          Note: {cartItem.item.note}
                        </p>
                      )}
                    </div>
                  ))}

                  <div className="mt-4 pt-4 border-t border-[#BAE6FD] flex gap-3">
                    <a
                      href="tel:+4542177754"
                      className="flex-1 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-300 text-[10px] font-black uppercase tracking-widest py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
                    >
                      📞 {chatUi.callUs}
                    </a>
                  </div>
                </div>
              ) : (
                <form id="checkoutForm" onSubmit={submitOrder} className="flex flex-col gap-6">
                  <h3 className="font-black text-lg text-[#0C2D48] border-b border-[#BAE6FD] pb-3 uppercase tracking-wide">
                    {ui.detailsTitle}
                  </h3>
                  <LoyaltyWallet
                    userId={auth.user?.id}
                    subtotal={subtotal}
                    lang={lang}
                    onApplyDiscount={setLoyaltyDiscount}
                    settings={storeSettings}
                  />
                  <div>
                    <label className="text-xs text-[#0C2D48]/70 font-black uppercase tracking-wider block mb-2">
                      {ui.nameLabel}
                    </label>
                    <input
                      type="text"
                      value={auth.customerName}
                      onChange={(e) => auth.setCustomerName(e.target.value)}
                      required
                      className="w-full bg-white border border-[#BAE6FD] rounded-xl p-4 text-[#0C2D48] text-sm font-semibold outline-none focus:border-[#0284C7] transition-colors"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#0C2D48]/70 font-black uppercase tracking-wider block mb-2">
                      {ui.phoneLabel}
                    </label>
                    <input
                      type="tel"
                      value={auth.customerPhone}
                      onChange={(e) => auth.setCustomerPhone(e.target.value)}
                      required
                      className="w-full bg-white border border-[#BAE6FD] rounded-xl p-4 text-[#0C2D48] text-sm font-semibold outline-none focus:border-[#0284C7] transition-colors"
                    />
                  </div>

                  {(canTakeawayNow || canScheduleNow) && (
                    <div>
                      <label className="text-xs text-[#0C2D48]/70 font-black uppercase tracking-wider block mb-2">
                        {ui.timeLabel}
                      </label>
                      <div className="grid grid-cols-2 gap-2.5 mb-3">
                        <button
                          type="button"
                          disabled={!canTakeawayNow}
                          onClick={() => setRequestedTime('ASAP')}
                          className={`p-3.5 rounded-xl border text-center transition-colors font-extrabold uppercase tracking-wide text-xs ${
                            requestedTime === 'ASAP' && canTakeawayNow
                              ? 'bg-[#E6F6FC] border-[#0284C7] text-[#0284C7]'
                              : 'bg-white border-[#BAE6FD] text-[#0C2D48]/75 hover:bg-[#F4FAFF] disabled:opacity-40 disabled:cursor-not-allowed'
                          }`}
                        >
                          ⚡ {ui?.asap || 'ASAP'}
                        </button>

                        <button
                          type="button"
                          disabled={!canScheduleNow}
                          onClick={() => {
                            if (requestedTime === 'ASAP') {
                              setRequestedTime(bounds.minTime || '18:00');
                            }
                          }}
                          className={`p-3.5 rounded-xl border text-center transition-colors font-extrabold uppercase tracking-wide text-xs ${
                            isCustomTime
                              ? 'bg-[#E6F6FC] border-[#0284C7] text-[#0284C7]'
                              : 'bg-white border-[#BAE6FD] text-[#0C2D48]/75 hover:bg-[#F4FAFF] disabled:opacity-40 disabled:cursor-not-allowed'
                          }`}
                        >
                          🕒 {chatUi.chooseExactTime}
                        </button>
                      </div>

                      {isCustomTime && canScheduleNow && (
                        <div className="bg-white border border-[#BAE6FD] rounded-xl p-3.5 flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-3">
                            <input
                              type="time"
                              step={60}
                              min={bounds.minTime}
                              max={bounds.maxTime}
                              value={requestedTime}
                              onChange={(e) => setRequestedTime(e.target.value)}
                              required
                              className="flex-1 bg-[#F4FAFF] border border-[#BAE6FD] rounded-xl px-4 py-3 text-[#0C2D48] font-bold text-base outline-none focus:border-[#0284C7]"
                            />
                            <span className="text-[11px] font-bold text-[#0C2D48]/70 whitespace-nowrap">
                              {bounds.openDisplay} - {bounds.closeDisplay}
                            </span>
                          </div>

                          {!isSelectedTimeValid && (
                            <p className="text-xs text-rose-700 font-bold">
                              {chatUi.invalidTimeMsg}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="text-xs text-[#0C2D48]/70 font-black uppercase tracking-wider block mb-2">
                      {ui.orderNoteTitle}
                    </label>
                    <textarea
                      value={orderNote}
                      onChange={(e) => setOrderNote(e.target.value)}
                      placeholder={ui.orderNotePlh}
                      rows={2}
                      className="w-full bg-white border border-[#BAE6FD] rounded-xl p-4 text-[#0C2D48] text-sm outline-none focus:border-[#0284C7] resize-none transition-colors"
                    />
                  </div>
                  <div className="mt-2">
                    <label className="text-xs text-[#0C2D48]/70 font-black uppercase tracking-wider block mb-3">
                      {ui.payLabel}
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <div
                        onClick={() => setPaymentMethod('card')}
                        className={`cursor-pointer p-4 rounded-xl border text-center transition-colors font-extrabold uppercase tracking-wide text-xs ${
                          paymentMethod === 'card'
                            ? 'bg-[#E6F6FC] border-[#0284C7] text-[#0284C7]'
                            : 'bg-white border-[#BAE6FD] text-[#0C2D48]/75 hover:bg-[#F4FAFF]'
                        }`}
                      >
                        {t.card}
                      </div>
                      <div
                        onClick={() => setPaymentMethod('cash')}
                        className={`cursor-pointer p-4 rounded-xl border text-center transition-colors font-extrabold uppercase tracking-wide text-xs ${
                          paymentMethod === 'cash'
                            ? 'bg-[#E6F6FC] border-[#0284C7] text-[#0284C7]'
                            : 'bg-white border-[#BAE6FD] text-[#0C2D48]/75 hover:bg-[#F4FAFF]'
                        }`}
                      >
                        {t.cash}
                      </div>
                    </div>
                  </div>
                </form>
              )}
            </div>

            {/* FOOTER */}
            {cart.length > 0 &&
              checkoutStep !== 'success' &&
              checkoutStep !== 'review' &&
              checkoutStep !== 'profile' && (
                <div className="p-4 md:p-5 bg-white border-t border-[#BAE6FD] shrink-0 flex flex-col z-20 shadow-[0_-10px_25px_rgba(12,45,72,0.08)]">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[#0C2D48]/70 text-sm">{ui.subtotal}</span>
                    <span className="text-[#0C2D48] font-bold">{subtotal} kr.</span>
                  </div>
                  {loyaltyDiscount > 0 && (
                    <div className="flex justify-between items-center mb-2 text-emerald-700">
                      <span className="text-sm font-semibold">{ui.loyaltyDiscount}</span>
                      <span className="font-bold">-{loyaltyDiscount.toFixed(2)} kr.</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center mt-2 mb-5 border-t border-[#BAE6FD] pt-3">
                    <span className="text-[#0C2D48] font-black uppercase tracking-wide">
                      {ui.totalPay}
                    </span>
                    <span className="text-2xl font-black text-[#0E7490]">
                      {finalTotal.toFixed(2)} kr.
                    </span>
                  </div>

                  {!testForceOpen && isMidnightTakeawayClosed ? (
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        disabled
                        className="w-full bg-amber-100 text-amber-900 font-black uppercase tracking-widest py-3.5 rounded-xl border border-amber-300 cursor-not-allowed text-xs"
                      >
                        {lang === 'da'
                          ? 'BUTIKKEN ER ÅBEN — KUN BESTILLING I BUTIK'
                          : lang === 'en'
                          ? 'STORE IS OPEN — WALK-IN ORDERS ONLY'
                          : 'ΤΟ ΚΑΤΑΣΤΗΜΑ ΕΙΝΑΙ ΑΝΟΙΧΤΟ — ΜΟΝΟ ΣΤΟ ΚΑΤΑΣΤΗΜΑ'}
                      </button>
                      <p className="text-xs text-amber-900 font-bold text-center leading-relaxed">
                        {lang === 'da'
                          ? 'Efter midnat (fre/lør nat) er online takeaway lukket. Kom forbi Ved Stranden 21 — vi har åbent!'
                          : lang === 'en'
                          ? 'Online takeaway is paused after midnight (Fri/Sat night). Visit us at Ved Stranden 21 — we are open!'
                          : 'Το online takeaway κλείνει μετά τα μεσάνυχτα (Παρ/Σαβ βράδυ). Ελάτε από το κατάστημα (Ved Stranden 21) — είμαστε ανοιχτά!'}
                      </p>
                    </div>
                  ) : !testForceOpen && !storeOpen && !bounds.canSchedule ? (
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        disabled
                        className="w-full bg-rose-100 text-rose-800 font-black uppercase tracking-widest py-3.5 rounded-xl border border-rose-300 cursor-not-allowed"
                      >
                        {lang === 'da'
                          ? 'MIDLERTIDIGT LUKKET'
                          : lang === 'en'
                          ? 'TEMPORARILY CLOSED'
                          : 'ΠΡΟΣΩΡΙΝΑ ΚΛΕΙΣΤΟ'}
                      </button>
                      <p className="text-xs text-rose-700 font-bold text-center italic">
                        {lang === 'da'
                          ? 'På grund af travlhed modtager vi i øjeblikket ikke nye ordrer. Prøv venligst igen senere!'
                          : lang === 'en'
                          ? 'Due to high demand, we are currently not accepting new orders. Please try again later!'
                          : 'Λόγω φόρτου εργασίας δεν δεχόμαστε νέες παραγγελίες αυτή τη στιγμή. Δοκιμάστε ξανά αργότερα!'}
                      </p>
                    </div>
                  ) : checkoutStep === 'cart' ? (
                    <button
                      type="button"
                      onClick={() =>
                        auth.user ? goToCheckoutStep() : setCheckoutStep('auth')
                      }
                      className="w-full bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold uppercase tracking-wide py-3.5 rounded-xl transition-colors"
                    >
                      {ui.toCheckout}
                    </button>
                  ) : checkoutStep === 'auth' ? (
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('cart')}
                      className="w-full bg-white text-[#0C2D48] border border-[#0284C7]/35 font-extrabold py-3.5 rounded-xl hover:bg-[#E6F6FC] uppercase tracking-wide transition-colors"
                    >
                      {ui.backToCart}
                    </button>
                  ) : (
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setCheckoutStep('cart')}
                        className="px-5 py-3.5 rounded-xl bg-white text-[#0C2D48] border border-[#0284C7]/35 font-extrabold uppercase tracking-wide hover:bg-[#E6F6FC] transition-colors"
                      >
                        {ui.back}
                      </button>
                      <button
                        type="submit"
                        form="checkoutForm"
                        disabled={isSubmitting || cooldown > 0 || !canSubmitWithTime}
                        className="flex-1 bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold py-3.5 rounded-xl disabled:opacity-50 uppercase tracking-wide transition-colors"
                      >
                        {cooldown > 0
                          ? lang === 'da'
                            ? `VENT ${cooldown}s`
                            : lang === 'en'
                            ? `WAIT ${cooldown}s`
                            : `ΑΝΑΜΟΝΗ ${cooldown}s`
                          : isSubmitting
                          ? ui.sending
                          : ui.confirm}
                      </button>
                    </div>
                  )}

                  <div className="text-center mt-3">
                    <Link
                      href="/privacy"
                      className="text-[9px] font-bold uppercase tracking-widest text-[#0C2D48]/55 hover:text-[#0C2D48] transition-colors"
                    >
                      Privacy Policy & Terms (Nordic-mythos 1 ApS)
                    </Link>
                  </div>
                </div>
              )}
          </>
        )}
      </div>
    </div>
  );
}
