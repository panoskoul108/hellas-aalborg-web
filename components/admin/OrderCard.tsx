'use client';
import React, { useState } from 'react';

export const OrderCard = ({ order, onAccept, onPrint, onComplete, onView, onCancel }: any) => {
  const items = order.items || [];
  const isPending = order.status === 'pending';
  const isPreparing = order.status === 'preparing';

  const isASAP =
    order.requested_time === 'ASAP' ||
    order.requested_time?.includes('Hurtigst') ||
    !order.requested_time;
  const displayTime = order.requested_time ? order.requested_time.slice(0, 5) : '';

  // STATE ΓΙΑ ΤΟ "CUSTOM" ΚΟΥΜΠΙ (μόνο για ASAP)
  const [showCustom, setShowCustom] = useState(false);
  const customMinutes = Array.from({ length: 30 }, (_, i) => i + 1);

  // STATE ΓΙΑ ΕΠΙΛΟΓΗ ΕΚΤΥΠΩΣΗΣ ΜΕΤΑ ΤΗΝ ΕΠΙΛΟΓΗ ΧΡΟΝΟΥ
  const [pendingSelection, setPendingSelection] = useState<{
    exactTime: string | null;
    mins: number;
    label: string;
  } | null>(null);

  const selectPrepOption = (exactTime: string | null, mins: number, label: string) => {
    setPendingSelection({ exactTime, mins, label });
  };

  const confirmWithPrint = (shouldPrint: boolean) => {
    if (!pendingSelection) return;
    const { exactTime, mins } = pendingSelection;
    setPendingSelection(null);
    setShowCustom(false);
    onAccept(exactTime, mins, shouldPrint);
  };

  return (
    <div
      className={`bg-slate-800 border rounded-xl p-2.5 md:p-3 shadow-md flex flex-col h-auto relative overflow-hidden ${
        isPending ? 'border-[#38BDF8]/50' : 'border-orange-500/50'
      }`}
    >
      {order.discount_dkk > 0 && (
        <div className="absolute top-0 right-0 bg-emerald-600 text-white text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-bl-lg shadow-sm z-10">
          🎁 Loyalty
        </div>
      )}

      {/* HEADER: Αριθμός, Πελάτης, Προβολή & Ακύρωση */}
      <div className="flex justify-between items-start gap-2 mb-2 border-b border-slate-700 pb-2 shrink-0">
        <div className="flex-1 min-w-0">
          <h3 className="text-lg md:text-xl font-black text-white italic truncate">
            #{order.order_number || order.id.toString().slice(-4)}
          </h3>
          <p className="text-[10px] font-bold text-gray-400 uppercase truncate">
            <span className="text-gray-200">{order.customer_name}</span>{' '}
            <span className="opacity-70">({order.customer_phone})</span>
          </p>
        </div>

        <div className="flex gap-1 md:gap-1.5 shrink-0">
          {isPending && onCancel && (
            <button
              onClick={() => {
                if (window.confirm('Είστε σίγουροι ότι θέλετε να ακυρώσετε αυτή την παραγγελία;')) {
                  onCancel(order.id);
                }
              }}
              className="bg-red-950 hover:bg-red-600 text-red-400 hover:text-white text-[9px] font-black uppercase px-1.5 md:px-2 py-1 rounded-md transition-colors border border-red-900 hover:border-red-500"
            >
              ❌ <span className="hidden sm:inline">ΑΚΥΡΩΣΗ</span>
            </button>
          )}
          <button
            onClick={onView}
            className="bg-gray-700 hover:bg-gray-600 text-white text-[9px] font-black uppercase px-1.5 md:px-2 py-1 rounded-md transition-colors border border-gray-600"
          >
            👁️ <span className="hidden sm:inline">ΠΡΟΒΟΛΗ</span>
          </button>
        </div>
      </div>

      {/* ΛΙΣΤΑ ΠΡΟΪΟΝΤΩΝ */}
      <ul className="space-y-1.5 mb-2.5 md:mb-3 flex-1">
        {items.map((it: any, i: number) => (
          <li
            key={i}
            className="flex flex-col text-xs md:text-sm border-b border-white/5 pb-1.5 last:border-0 last:pb-0"
          >
            <div className="flex justify-between items-start font-bold text-gray-200 leading-tight">
              <span className="flex-1 pr-2 break-words">
                <span className="text-[#38BDF8] mr-1.5">{it.quantity || 1}x</span>
                {it.title_da || it.title_el || it.name}
              </span>
            </div>
            {it.selectedOptions?.length > 0 && (
              <span className="text-[10px] text-gray-400 ml-4 md:ml-5 block leading-tight mt-0.5">
                + {it.selectedOptions.map((o: any) => o.name || o).join(', ')}
              </span>
            )}
            {it.note && (
              <span className="text-[10px] text-yellow-500 font-bold italic ml-4 md:ml-5 mt-0.5 bg-yellow-500/10 px-1.5 py-0.5 rounded-md inline-block w-fit">
                📝 {it.note}
              </span>
            )}
          </li>
        ))}
      </ul>

      {/* Γενικό Σχόλιο Παραγγελίας */}
      {order.notes && (
        <div className="text-[10px] font-bold italic text-indigo-300 bg-indigo-900/30 p-1.5 rounded-lg mb-2.5 md:mb-3 shrink-0 border border-indigo-500/30">
          <span className="uppercase text-indigo-400 block mb-0.5 text-[9px]">ΣΧΟΛΙΟ ΠΕΛΑΤΗ:</span>
          {order.notes}
        </div>
      )}

      {/* FOOTER: Ενέργειες ανάλογα με το Status */}
      {isPending && (
        <div className="border-t border-slate-700 pt-2 shrink-0">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">
              Ζητηθηκε: <span className="text-white">{displayTime || 'ASAP'}</span>
            </span>
            <span className="text-xs md:text-[10px] font-black text-[#38BDF8]">
              {order.total_price} kr.
            </span>
          </div>

          {pendingSelection ? (
            <div className="flex flex-col gap-1.5 animate-fade-in bg-slate-900/80 p-2 rounded-xl border border-[#38BDF8]/40">
              <div className="flex justify-between items-center text-[10px] font-bold text-gray-300 px-0.5">
                <span>
                  Επιλογή: <strong className="text-[#38BDF8]">{pendingSelection.label}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setPendingSelection(null)}
                  className="text-red-400 hover:text-red-300 text-[9px] font-black uppercase"
                >
                  ✕ Αλλαγή
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => confirmWithPrint(true)}
                  className="bg-[#38BDF8] hover:bg-sky-400 text-[#0B1120] font-black text-[10px] md:text-xs uppercase rounded-lg py-2 shadow-sm active:scale-95 transition-transform flex items-center justify-center gap-1"
                >
                  🖨️ Εκτύπωση
                </button>
                <button
                  type="button"
                  onClick={() => confirmWithPrint(false)}
                  className="bg-emerald-500 hover:bg-emerald-400 text-[#0B1120] font-black text-[10px] md:text-xs uppercase rounded-lg py-2 shadow-sm active:scale-95 transition-transform flex items-center justify-center gap-1"
                >
                  Χωρίς εκτύπωση
                </button>
              </div>
            </div>
          ) : isASAP ? (
            <div className="flex flex-col gap-1.5">
              {!showCustom ? (
                <div className="grid grid-cols-5 gap-1 md:flex md:gap-1.5">
                  {[5, 10, 15, 20].map((mins) => (
                    <button
                      key={mins}
                      onClick={() => selectPrepOption(null, mins, `${mins}'`)}
                      className="md:flex-1 bg-[#38BDF8] hover:bg-sky-400 text-[#0B1120] font-black text-[11px] md:text-xs rounded-lg py-2 shadow-sm active:scale-95 transition-transform"
                    >
                      {mins}&apos;
                    </button>
                  ))}
                  <button
                    onClick={() => setShowCustom(true)}
                    className="md:flex-1 bg-slate-700 hover:bg-slate-600 text-white font-black text-[9px] md:text-[10px] rounded-lg py-2 shadow-sm active:scale-95 transition-transform border border-slate-500"
                  >
                    CUSTOM
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5 animate-fade-in bg-slate-900/50 p-1.5 rounded-lg border border-slate-700">
                  <div className="flex justify-between items-center px-1">
                    <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">
                      ΕΠΙΛΕΞΤΕ ΛΕΠΤΑ (👈👉):
                    </span>
                    <button
                      onClick={() => setShowCustom(false)}
                      className="text-red-400 hover:text-red-300 text-[9px] font-black px-1.5 py-0.5 rounded border border-red-500/30"
                    >
                      ✕ ΠΙΣΩ
                    </button>
                  </div>
                  <div
                    className="flex overflow-x-auto gap-1.5 pb-1 no-scrollbar snap-x touch-pan-x"
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                  >
                    {customMinutes.map((mins) => (
                      <button
                        key={mins}
                        onClick={() => selectPrepOption(null, mins, `${mins}'`)}
                        className="shrink-0 w-10 h-10 md:w-12 md:h-12 bg-slate-700 hover:bg-[#38BDF8] hover:text-[#0B1120] text-white hover:border-[#38BDF8] font-black text-xs md:text-sm rounded-xl md:rounded-2xl shadow-md active:scale-95 transition-all snap-center border border-slate-600 flex items-center justify-center"
                      >
                        {mins}&apos;
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => selectPrepOption(order.requested_time, 0, displayTime)}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-[#0B1120] font-black text-xs uppercase rounded-lg py-2.5 md:py-2 shadow-sm active:scale-95 transition-transform"
            >
              ✅ ΑΠΟΔΟΧΗ ΓΙΑ {displayTime}
            </button>
          )}
        </div>
      )}

      {isPreparing && (
        <div className="flex items-center justify-between border-t border-slate-700 pt-2 shrink-0 mt-1.5 md:mt-2 gap-2">
          <div>
            <span className="block text-[9px] font-bold text-gray-500 uppercase tracking-widest leading-none">
              Πληρωμή ({order.payment_method})
            </span>
            <span className="text-base md:text-lg font-black text-white">
              {order.total_price?.toFixed(2)} kr.
            </span>
          </div>
          <div className="flex gap-1.5">
            <button
              onClick={onPrint}
              className="w-9 h-9 md:w-10 md:h-10 bg-slate-700 hover:bg-slate-600 rounded-lg flex items-center justify-center text-base md:text-lg transition-colors shadow-sm active:scale-95 border border-slate-600"
            >
              🖨️
            </button>
            <button
              onClick={onComplete}
              className="px-3 md:px-4 h-9 md:h-10 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-black text-[10px] md:text-[11px] uppercase transition-colors shadow-sm active:scale-95 tracking-wider border border-emerald-500"
            >
              ✅ ΕΤΟΙΜΗ
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
