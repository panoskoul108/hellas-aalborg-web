'use client';
import React from 'react';
import { Icons } from '../Icons';

interface OrderTrackingViewProps {
  placedOrder: any;
  lang: 'da' | 'en' | 'el';
  ui: any;
  t: any;
  chatUi: any;
  hasUnreadStoreMsg: boolean;
  onCustomerPickup: () => void;
  onOpenChat: (orderId: number) => void;
}

export default function OrderTrackingView({
  placedOrder,
  lang,
  ui,
  t,
  chatUi,
  hasUnreadStoreMsg,
  onCustomerPickup,
  onOpenChat,
}: OrderTrackingViewProps) {
  return (
    <div className="flex flex-col items-center py-6 w-full">
      <h2 className="text-xl font-black text-[#0C2D48] mb-8 tracking-widest text-center">
        #{placedOrder?.order_number || placedOrder?.id?.toString().slice(-4)}
      </h2>

      {placedOrder?.status !== 'cancelled' && (
        <div className="w-full mb-10 relative">
          <div className="absolute top-4 left-0 h-1 bg-[#BAE6FD] w-full -z-10 rounded-full" />
          <div
            className={`absolute top-4 left-0 h-1 bg-[#0284C7] -z-10 transition-all duration-700 ease-out rounded-full ${
              placedOrder?.status === 'pending'
                ? 'w-[15%]'
                : placedOrder?.status === 'preparing'
                ? 'w-[50%]'
                : 'w-full !bg-emerald-500'
            }`}
          />
          <div className="flex justify-between">
            <div className="flex flex-col items-center gap-3">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-sm transition-colors duration-500 ${
                  placedOrder?.status === 'pending' ||
                  placedOrder?.status === 'preparing' ||
                  placedOrder?.status === 'completed'
                    ? 'bg-[#0284C7] text-white shadow-sm'
                    : 'bg-white text-[#0C2D48]/40 border border-[#BAE6FD]'
                }`}
              >
                1
              </div>
              <span
                className={`text-[10px] font-black uppercase tracking-wider ${
                  placedOrder?.status === 'pending' ? 'text-[#0284C7]' : 'text-[#0C2D48]/50'
                }`}
              >
                {ui.trackPending}
              </span>
            </div>

            <div className="flex flex-col items-center gap-3">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-sm transition-colors duration-500 ${
                  placedOrder?.status === 'preparing' || placedOrder?.status === 'completed'
                    ? 'bg-[#0284C7] text-white shadow-sm'
                    : 'bg-white text-[#0C2D48]/40 border border-[#BAE6FD]'
                }`}
              >
                2
              </div>
              <span
                className={`text-[10px] font-black uppercase tracking-wider ${
                  placedOrder?.status === 'preparing' ? 'text-[#0284C7]' : 'text-[#0C2D48]/50'
                }`}
              >
                {ui.trackPrep}
              </span>
            </div>

            <div className="flex flex-col items-center gap-3">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-sm transition-colors duration-500 ${
                  placedOrder?.status === 'completed'
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'bg-white text-[#0C2D48]/40 border border-[#BAE6FD]'
                }`}
              >
                3
              </div>
              <span
                className={`text-[10px] font-black uppercase tracking-wider ${
                  placedOrder?.status === 'completed'
                    ? 'text-emerald-700'
                    : 'text-[#0C2D48]/50'
                }`}
              >
                {ui.trackReady}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="w-full bg-white border border-[#BAE6FD] rounded-2xl p-8 mb-6 text-center shadow-sm">
        {placedOrder?.status === 'pending' && (
          <div>
            <div className="w-12 h-12 border-4 border-[#BAE6FD] border-t-[#0284C7] rounded-full animate-spin mx-auto mb-5" />
            <h3 className="text-lg font-black text-[#0C2D48] mb-2 uppercase tracking-wide">
              {ui.trackPendingTitle}
            </h3>
            <p className="text-sm text-[#0C2D48]/70">{ui.trackPendingDesc}</p>
          </div>
        )}

        {placedOrder?.status === 'preparing' && (
          <div>
            <div className="w-16 h-16 bg-amber-50 border border-amber-200 rounded-full flex items-center justify-center text-amber-600 mx-auto mb-5 animate-pulse">
              <Icons.Clock />
            </div>
            <h3 className="text-lg font-black text-[#0C2D48] mb-5 uppercase tracking-wide">
              {ui.trackPrepTitle}
            </h3>
            <div className="bg-[#E6F6FC] border border-[#BAE6FD] rounded-xl p-4 inline-block">
              <p className="text-[10px] font-black text-[#0E7490] uppercase tracking-widest mb-1">
                {ui.trackPrepTime}
              </p>
              <p className="text-4xl font-black text-[#0C2D48]">
                {placedOrder?.requested_time && placedOrder.requested_time !== 'ASAP'
                  ? placedOrder.requested_time.slice(0, 5)
                  : '...'}
              </p>
            </div>
          </div>
        )}

        {placedOrder?.status === 'completed' && (
          <div>
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-700 mx-auto mb-5">
              <Icons.Check />
            </div>
            <h3 className="text-lg font-black text-emerald-700 mb-3 uppercase tracking-wide">
              {ui.trackReadyTitle}
            </h3>
            <p className="text-sm text-[#0C2D48]/80 mb-8">{ui.trackReadyDesc}</p>
            <button
              type="button"
              onClick={onCustomerPickup}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm uppercase py-4 rounded-xl transition-colors tracking-wide shadow-sm"
            >
              {t.pickupConfirm}
            </button>
          </div>
        )}

        {placedOrder?.status === 'cancelled' && (
          <div>
            <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center text-rose-700 mx-auto mb-5">
              <Icons.Close />
            </div>
            <h3 className="text-lg font-black text-rose-700 mb-3 uppercase tracking-wide">
              {lang === 'da'
                ? 'Ordren er annulleret'
                : lang === 'en'
                ? 'Order Cancelled'
                : 'Η παραγγελία ακυρώθηκε'}
            </h3>
            <p className="text-sm text-[#0C2D48]/80 mb-8">
              {lang === 'da'
                ? 'Beklager, vi kan desværre ikke behandle denne ordre på nuværende tidspunkt.'
                : lang === 'en'
                ? 'Sorry, we cannot fulfill this order at this time.'
                : 'Συγγνώμη, δεν μπορούμε να εξυπηρετήσουμε αυτή την παραγγελία αυτή τη στιγμή.'}
            </p>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('hellas_active_order');
                window.location.reload();
              }}
              className="w-full bg-[#0284C7] hover:bg-[#0369A1] text-white font-black text-sm uppercase py-4 rounded-xl transition-colors tracking-wide"
            >
              {ui.close || (lang === 'da' ? 'LUK' : lang === 'en' ? 'CLOSE' : 'ΚΛΕΙΣΙΜΟ')}
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => onOpenChat(placedOrder.id)}
        className={`w-full font-black uppercase tracking-widest text-xs py-4 rounded-2xl flex items-center justify-center gap-2 transition-all relative ${
          hasUnreadStoreMsg
            ? 'bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-lg animate-pulse'
            : 'bg-white hover:bg-[#F4FAFF] text-[#0C2D48] border border-[#0284C7]/35 shadow-sm'
        }`}
      >
        💬 {chatUi.needHelp}
        {hasUnreadStoreMsg && (
          <span className="absolute top-0 right-0 -mt-2 -mr-2 bg-rose-600 text-white w-5 h-5 flex items-center justify-center rounded-full shadow-lg border-2 border-white">
            !
          </span>
        )}
      </button>
    </div>
  );
}
