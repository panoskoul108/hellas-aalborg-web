'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../../app/supabase';
import { deleteOrdersAdmin } from '@/app/actions/storeActions';
import HistoryStatsPanel from '../../components/admin/HistoryStatsPanel';
import LoyaltyOverviewCard from '../../components/admin/LoyaltyOverviewCard';

export default function HistoryPanel() {
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [historyCategory, setHistoryCategory] = useState<
    'summary' | 'products' | 'members_orders'
  >('summary');

  const [dateRange, setDateRange] = useState('today');
  const [specificDate, setSpecificDate] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [historySearch, setHistorySearch] = useState('');
  const [selectedOrderIds, setSelectedOrderIds] = useState<number[]>([]);

  const [viewingOrder, setViewingOrder] = useState<any>(null);
  const [isPrintingZ, setIsPrintingZ] = useState(false);

  useEffect(() => {
    const fetchHistory = async () => {
      setIsLoading(true);
      let query = supabase
        .from('orders')
        .select('*')
        .in('status', ['completed', 'delivered']);

      const now = new Date();
      if (dateRange === 'today') {
        const startOfDay = new Date(now.setHours(0, 0, 0, 0)).toISOString();
        query = query.gte('created_at', startOfDay);
      } else if (dateRange === 'week') {
        const startOfWeek = new Date(now.setDate(now.getDate() - 7)).toISOString();
        query = query.gte('created_at', startOfWeek);
      } else if (dateRange === 'month') {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
        query = query.gte('created_at', startOfMonth);
      } else if (dateRange === 'specific' && specificDate) {
        const start = new Date(specificDate);
        const end = new Date(specificDate);
        end.setHours(23, 59, 59, 999);
        query = query
          .gte('created_at', start.toISOString())
          .lte('created_at', end.toISOString());
      }

      const { data } = await query.order('created_at', { ascending: false });
      if (data) setOrders(data);
      setIsLoading(false);
    };

    fetchHistory();
  }, [dateRange, specificDate]);

  const displayedOrders = orders.filter((o) => {
    if (paymentFilter !== 'ALL' && o.payment_method !== paymentFilter) return false;
    if (
      historySearch &&
      !o.customer_name?.toLowerCase().includes(historySearch.toLowerCase()) &&
      !o.id.toString().includes(historySearch)
    ) {
      return false;
    }
    return true;
  });

  const totalRevenue = displayedOrders.reduce(
    (sum, o) => sum + Number(o.total_price || 0),
    0
  );
  const totalLoyaltyDiscount = displayedOrders.reduce(
    (sum, o) => sum + Number(o.discount_dkk || 0),
    0
  );
  const grossBeforeDiscount = totalRevenue + totalLoyaltyDiscount;
  const totalOrdersCount = displayedOrders.length;
  const avgOrderValue = totalOrdersCount > 0 ? totalRevenue / totalOrdersCount : 0;

  const cashTotal = displayedOrders
    .filter((o) => o.payment_method === 'ΜΕΤΡΗΤΑ')
    .reduce((sum, o) => sum + Number(o.total_price || 0), 0);
  const cardTotal = displayedOrders
    .filter((o) => o.payment_method === 'ΚΑΡΤΑ')
    .reduce((sum, o) => sum + Number(o.total_price || 0), 0);

  const productStatsMap: Record<string, { qty: number; revenue: number }> = {};
  displayedOrders.forEach((o) => {
    (o.items || []).forEach((it: any) => {
      const name = it.title_da || it.title_el || it.name || 'Προϊόν';
      const qty = Number(it.quantity || 1);
      const unitPrice = Number(it.unit_price_dkk ?? it.price_takeaway ?? it.price ?? 0);
      if (!productStatsMap[name]) {
        productStatsMap[name] = { qty: 0, revenue: 0 };
      }
      productStatsMap[name].qty += qty;
      productStatsMap[name].revenue += unitPrice * qty;
    });
  });

  const topProducts = Object.entries(productStatsMap)
    .sort((a, b) => b[1].qty - a[1].qty)
    .slice(0, 5);

  const topRevenueProducts = Object.entries(productStatsMap)
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .slice(0, 5);

  const handleDelete = async () => {
    if (selectedOrderIds.length === 0 || isDeleting) return;
    if (!window.confirm('Σίγουρα θέλετε να διαγράψετε αυτές τις παραγγελίες;')) return;

    setIsDeleting(true);
    try {
      const result = await deleteOrdersAdmin(selectedOrderIds);
      const deletedSet = new Set(result.deletedIds || selectedOrderIds);
      setOrders((prev) => prev.filter((o) => !deletedSet.has(Number(o.id))));
      setSelectedOrderIds((prev) => prev.filter((id) => !deletedSet.has(Number(id))));
    } catch (error: any) {
      alert('Σφάλμα κατά τη διαγραφή παραγγελιών: ' + (error?.message || 'Άγνωστο σφάλμα'));
      console.error(error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePrintZ = () => {
    setIsPrintingZ(true);
    setTimeout(() => {
      window.print();
      setTimeout(() => setIsPrintingZ(false), 500);
    }, 500);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-20 mt-4 relative">
      {/* Κατηγορίες Ιστορικού */}
      <div className="flex flex-wrap gap-2 print:hidden">
        {(
          [
            { id: 'summary', label: 'Σύνοψη & Ζ' },
            { id: 'products', label: 'Προϊόντα & Ώρες' },
            { id: 'members_orders', label: 'Μέλη & Παραγγελίες' },
          ] as const
        ).map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setHistoryCategory(cat.id)}
            className={`px-5 py-2.5 rounded-2xl text-xs font-black uppercase transition-colors border ${
              historyCategory === cat.id
                ? 'bg-[#38BDF8] text-[#0B1120] border-[#38BDF8] shadow-md'
                : 'bg-slate-800 text-gray-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Φίλτρα περιόδου & αναζήτησης */}
      <div className="p-4 rounded-[2rem] shadow-sm flex flex-col md:flex-row gap-4 justify-between border bg-slate-800 border-slate-700 print:hidden">
        <div className="flex p-1 rounded-2xl gap-1 overflow-x-auto no-scrollbar bg-slate-900">
          {['today', 'week', 'month', 'all'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setDateRange(r);
                setSpecificDate('');
              }}
              className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase whitespace-nowrap transition-colors ${
                dateRange === r
                  ? 'bg-[#38BDF8] text-[#0B1120] shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {r === 'today'
                ? 'ΣΗΜΕΡΑ'
                : r === 'week'
                ? 'ΕΒΔΟΜΑΔΑ'
                : r === 'month'
                ? 'ΜΗΝΑΣ'
                : 'ΟΛΑ'}
            </button>
          ))}
          <input
            type="date"
            value={specificDate}
            onChange={(e) => {
              setSpecificDate(e.target.value);
              if (e.target.value) setDateRange('specific');
            }}
            className={`ml-2 px-3 py-2 rounded-xl text-xs font-bold uppercase transition-all shadow-sm cursor-pointer outline-none border bg-slate-800 text-white border-slate-700 ${
              dateRange === 'specific' ? 'ring-2 ring-[#38BDF8]' : ''
            }`}
          />
        </div>
        <input
          type="text"
          placeholder="Αναζήτηση Πελάτη/Κωδικού..."
          className="px-4 py-3 rounded-2xl text-sm font-bold shadow-inner outline-none transition-colors bg-slate-900 text-white placeholder-gray-500 border border-slate-700 focus:border-[#38BDF8]"
          value={historySearch}
          onChange={(e) => setHistorySearch(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="text-center text-[#38BDF8] py-20 font-bold animate-pulse print:hidden">
          Ανάκτηση Δεδομένων...
        </div>
      ) : historyCategory === 'summary' ? (
        <HistoryStatsPanel
          orders={displayedOrders}
          onPrintZ={handlePrintZ}
          section="summary"
        />
      ) : historyCategory === 'products' ? (
        <HistoryStatsPanel
          orders={displayedOrders}
          onPrintZ={handlePrintZ}
          section="products"
        />
      ) : (
        <div className="space-y-6 print:hidden">
          <LoyaltyOverviewCard />

          <div className="pt-2">
            <div className="flex flex-col md:flex-row justify-between md:items-center mb-4 px-2 gap-4">
              <h3 className="text-lg font-black italic uppercase tracking-tighter text-white">
                Λίστα Παραγγελιών
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                {['ALL', 'ΜΕΤΡΗΤΑ', 'ΚΑΡΤΑ'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setPaymentFilter(f)}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-colors ${
                      paymentFilter === f
                        ? 'bg-white text-black'
                        : 'bg-slate-800 text-gray-400 hover:bg-slate-700'
                    }`}
                  >
                    {f === 'ALL' ? 'ΟΛΕΣ' : f}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={selectedOrderIds.length === 0 || isDeleting}
                  className={`ml-2 px-4 py-2 rounded-xl font-black text-[9px] uppercase transition-all ${
                    selectedOrderIds.length > 0 && !isDeleting
                      ? 'bg-red-500 text-white shadow-lg'
                      : 'bg-slate-800 text-gray-600'
                  }`}
                >
                  {isDeleting ? 'ΔΙΑΓΡΑΦΗ...' : `ΔΙΑΓΡΑΦΗ (${selectedOrderIds.length})`}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {displayedOrders.map((o) => (
                <div
                  key={o.id}
                  className={`p-4 rounded-[2rem] flex justify-between items-center transition-all border-2 ${
                    selectedOrderIds.includes(o.id)
                      ? 'border-[#38BDF8] bg-sky-900/30'
                      : 'border-slate-700 bg-slate-800 hover:border-slate-600 cursor-pointer'
                  }`}
                >
                  <div
                    className="flex-1 flex justify-between items-center pr-4"
                    onClick={() => setViewingOrder(o)}
                  >
                    <div>
                      <span className="font-black italic text-base text-[#38BDF8] hover:underline">
                        #{o.order_number || o.id.toString().slice(-4)}
                      </span>
                      <p className="text-[10px] font-bold text-gray-300 mt-0.5">
                        {o.customer_name}
                      </p>
                      <p className="text-[9px] font-bold text-gray-500 uppercase mt-1">
                        {new Date(o.created_at).toLocaleTimeString('da-DK', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        • {o.payment_method}
                        {o.status === 'delivered' && (
                          <span className="ml-2 text-emerald-400 font-black">
                            (ΠΑΡΑΔΟΘΗΚΕ)
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-lg tracking-tighter text-white block">
                        {Number(o.total_price).toFixed(2)} kr.
                      </span>
                      {Number(o.discount_dkk || 0) > 0 && (
                        <span className="text-[10px] font-bold text-amber-300">
                          -{Number(o.discount_dkk).toFixed(2)} kr. loyalty
                        </span>
                      )}
                    </div>
                  </div>
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedOrderIds((prev) =>
                        prev.includes(o.id)
                          ? prev.filter((i) => i !== o.id)
                          : [...prev, o.id]
                      );
                    }}
                    className={`w-8 h-8 rounded-full border-2 flex items-center justify-center cursor-pointer transition-colors ${
                      selectedOrderIds.includes(o.id)
                        ? 'bg-[#38BDF8] border-[#38BDF8] text-[#0B1120]'
                        : 'border-slate-600 text-transparent hover:border-gray-400'
                    }`}
                  >
                    ✓
                  </div>
                </div>
              ))}
              {displayedOrders.length === 0 && (
                <div className="col-span-full text-center py-10 text-xs font-black uppercase tracking-widest text-gray-600">
                  Δεν υπαρχουν παραγγελιες
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {viewingOrder && (
        <div
          className="fixed inset-0 bg-black/80 z-[9999] flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm print:hidden"
          onClick={() => setViewingOrder(null)}
        >
          <div
            className="bg-slate-800 border border-slate-600 w-full max-w-xl rounded-[2rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-slate-700 flex justify-between items-center bg-slate-900">
              <div>
                <h2 className="text-2xl font-black text-white italic">
                  #{viewingOrder.order_number || viewingOrder.id.toString().slice(-4)}
                </h2>
                <span className="text-xs font-bold uppercase tracking-widest px-2 py-1 rounded-md mt-1 inline-block bg-slate-700 text-gray-300">
                  {new Date(viewingOrder.created_at).toLocaleString('el-GR')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewingOrder(null)}
                className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center text-gray-400 hover:text-white transition-colors border border-slate-700 shadow-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-4 mb-6 border-b border-slate-700 pb-6">
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">
                    Πελατης
                  </p>
                  <p className="text-lg font-black text-white">{viewingOrder.customer_name}</p>
                  <p className="text-sm font-bold text-gray-400">{viewingOrder.customer_phone}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">
                    Κατασταση
                  </p>
                  <p
                    className={`text-lg font-black ${
                      viewingOrder.status === 'delivered' ? 'text-emerald-400' : 'text-gray-300'
                    } uppercase`}
                  >
                    {viewingOrder.status}
                  </p>
                  <p className="text-[10px] text-gray-400 font-bold uppercase mt-1">
                    Ζητηθηκε:{' '}
                    {viewingOrder.requested_time ? viewingOrder.requested_time.slice(0, 5) : 'ASAP'}
                  </p>
                </div>
              </div>

              <h4 className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-3">
                Προϊοντα
              </h4>
              <ul className="space-y-4">
                {(viewingOrder.items || []).map((it: any, i: number) => (
                  <li
                    key={i}
                    className="flex flex-col bg-slate-900/50 p-4 rounded-xl border border-white/5 shadow-sm"
                  >
                    <div className="flex justify-between font-bold text-lg text-white">
                      <span>
                        <span className="text-[#38BDF8] mr-2">{it.quantity || 1}x</span>
                        {it.title_da || it.title_el || it.name}
                      </span>
                      <span>
                        {(
                          Number(it.unit_price_dkk ?? it.price_takeaway ?? it.price ?? 0) *
                          (it.quantity || 1)
                        ).toFixed(2)}{' '}
                        kr.
                      </span>
                    </div>
                    {it.selectedOptions?.length > 0 && (
                      <span className="text-sm text-gray-400 mt-1">
                        + {it.selectedOptions.map((o: any) => o.name || o).join(', ')}
                      </span>
                    )}
                    {it.note && (
                      <span className="text-sm bg-yellow-900/40 text-yellow-500 border border-yellow-700/50 px-3 py-1.5 rounded-lg mt-2 inline-block w-fit font-bold italic">
                        📝 {it.note}
                      </span>
                    )}
                  </li>
                ))}
              </ul>

              {viewingOrder.notes && (
                <div className="bg-indigo-900/30 border border-indigo-800/50 p-4 rounded-xl mt-6 shadow-sm">
                  <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block mb-1">
                    ΓΕΝΙΚΟ ΣΧΟΛΙΟ:
                  </span>
                  <p className="text-base text-indigo-100 font-bold italic">{viewingOrder.notes}</p>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-slate-700 bg-slate-900 flex justify-between items-center">
              <div>
                <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">
                  Πληρωμή: {viewingOrder.payment_method}
                </p>
                <p className="text-2xl font-black text-white">
                  {Number(viewingOrder.total_price).toFixed(2)} kr.
                </p>
              </div>
              {viewingOrder.discount_dkk > 0 && (
                <div className="text-right">
                  <p className="text-[10px] text-[#38BDF8] font-black uppercase tracking-widest">
                    Εκπτωση Loyalty
                  </p>
                  <p className="text-sm font-bold text-white">
                    -{Number(viewingOrder.discount_dkk).toFixed(2)} kr.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {isPrintingZ &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="z-report-print bg-white text-black font-mono w-full">
            <style
              dangerouslySetInnerHTML={{
                __html: `
                  @media print {
                    @page {
                      size: 80mm auto;
                      margin: 0mm !important;
                    }
                    body {
                      margin: 0 !important;
                      padding: 0 !important;
                      background: white;
                    }
                    body > *:not(.z-report-print) {
                      display: none !important;
                    }
                    .z-report-print {
                      display: block !important;
                      position: absolute;
                      left: 0;
                      top: 0;
                      width: 80mm !important;
                      max-width: 80mm !important;
                      padding: 0 3mm !important;
                      margin: 0 !important;
                      color: black !important;
                    }
                  }
                `,
              }}
            />

            <div className="pt-2 text-black text-sm font-mono font-bold w-full max-w-[80mm] mx-auto pb-4">
              <div className="text-center border-b-4 border-black pb-2 mb-3">
                <h1 className="text-3xl font-black leading-none mb-1">Ζ - ΑΝΑΦΟΡΑ</h1>
                <p className="text-lg font-bold uppercase">
                  {dateRange === 'today' ? 'ΣΗΜΕΡΙΝΗ' : 'ΙΣΤΟΡΙΚΟ'}
                </p>
                <p className="text-xs font-bold mt-1">{new Date().toLocaleString('el-GR')}</p>
              </div>

              <div className="border-b-2 border-dashed border-black pb-3 mb-3">
                <div className="flex justify-between text-xl font-black mb-1">
                  <span>ΠΑΡΑΓΓΕΛΙΕΣ:</span>
                  <span>{totalOrdersCount}</span>
                </div>
                <div className="flex justify-between text-base font-bold">
                  <span>ΜΕΣΗ ΑΞΙΑ:</span>
                  <span>{avgOrderValue.toFixed(2)} kr.</span>
                </div>
                <div className="flex justify-between text-base font-bold">
                  <span>ΕΚΠΤΩΣΕΙΣ LOYALTY:</span>
                  <span>-{totalLoyaltyDiscount.toFixed(2)} kr.</span>
                </div>
                <div className="flex justify-between text-sm font-bold">
                  <span>ΜΕΙΚΤΑ ΠΡΙΝ ΕΚΠΤ.:</span>
                  <span>{grossBeforeDiscount.toFixed(2)} kr.</span>
                </div>
              </div>

              <div className="border-b-4 border-black pb-3 mb-3">
                <div className="flex justify-between text-xl font-black mb-1">
                  <span>ΜΕΤΡΗΤΑ:</span>
                  <span>{cashTotal.toFixed(2)} kr.</span>
                </div>
                <div className="flex justify-between text-xl font-black mb-2">
                  <span>ΚΑΡΤΑ:</span>
                  <span>{cardTotal.toFixed(2)} kr.</span>
                </div>

                <div className="flex justify-between text-3xl font-black mt-2 pt-2 border-t-4 border-black">
                  <span>ΚΑΘΑΡΟΣ ΤΖΙΡΟΣ:</span>
                  <span>{totalRevenue.toFixed(2)} kr.</span>
                </div>
              </div>

              {topProducts.length > 0 && (
                <div className="mb-3">
                  <h2 className="text-base font-black text-center border-b-2 border-black pb-1 mb-2">
                    TOP 5 ΤΕΜΑΧΙΑ
                  </h2>
                  {topProducts.map(([name, stats]) => (
                    <div key={name} className="flex justify-between text-sm font-bold mb-1">
                      <span className="uppercase truncate pr-2">{name}</span>
                      <span>{stats.qty}x</span>
                    </div>
                  ))}
                </div>
              )}

              {topRevenueProducts.length > 0 && (
                <div className="mb-4">
                  <h2 className="text-base font-black text-center border-b-2 border-black pb-1 mb-2">
                    TOP 5 ΤΖΙΡΟΣ (DKK)
                  </h2>
                  {topRevenueProducts.map(([name, stats]) => (
                    <div key={name} className="flex justify-between text-sm font-bold mb-1">
                      <span className="uppercase truncate pr-2">{name}</span>
                      <span>{stats.revenue.toFixed(0)} kr.</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="text-center text-sm font-black mt-6 pb-2 border-b-2 border-black">
                *** ΤΕΛΟΣ ΑΝΑΦΟΡΑΣ Ζ ***
              </div>
              <div className="text-center text-[10px] mt-1 font-bold">Hellas Aalborg</div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
