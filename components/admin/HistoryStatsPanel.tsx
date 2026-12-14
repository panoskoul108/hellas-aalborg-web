'use client';

import React, { useState } from 'react';

interface HistoryStatsPanelProps {
  orders: any[];
  onPrintZ: () => void;
  section?: 'summary' | 'products';
}

export default function HistoryStatsPanel({
  orders,
  onPrintZ,
  section,
}: HistoryStatsPanelProps) {
  const [localSection, setLocalSection] = useState<'summary' | 'products'>('summary');
  const activeSection = section || localSection;

  const netRevenue = orders.reduce((sum, o) => sum + Number(o.total_price || 0), 0);
  const totalLoyaltyDiscount = orders.reduce(
    (sum, o) => sum + Number(o.discount_dkk || 0),
    0
  );
  const grossBeforeDiscount = netRevenue + totalLoyaltyDiscount;
  const totalOrdersCount = orders.length;
  const avgOrderValue = totalOrdersCount > 0 ? netRevenue / totalOrdersCount : 0;

  const cashTotal = orders
    .filter((o) => o.payment_method === 'ΜΕΤΡΗΤΑ')
    .reduce((sum, o) => sum + Number(o.total_price || 0), 0);
  const cardTotal = orders
    .filter((o) => o.payment_method === 'ΚΑΡΤΑ')
    .reduce((sum, o) => sum + Number(o.total_price || 0), 0);

  const cashPct = netRevenue > 0 ? (cashTotal / netRevenue) * 100 : 0;
  const cardPct = netRevenue > 0 ? (cardTotal / netRevenue) * 100 : 0;

  const productStatsMap: Record<string, { qty: number; revenue: number }> = {};
  orders.forEach((o) => {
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

  const productEntries = Object.entries(productStatsMap);
  const topByQty = [...productEntries].sort((a, b) => b[1].qty - a[1].qty).slice(0, 5);
  const maxQty = topByQty.length > 0 ? Math.max(1, topByQty[0][1].qty) : 1;

  const topByRevenue = [...productEntries]
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .slice(0, 5);
  const maxRevenue =
    topByRevenue.length > 0 ? Math.max(1, topByRevenue[0][1].revenue) : 1;

  const hourCounts: Record<string, number> = {};
  orders.forEach((o) => {
    const h = new Date(o.created_at).getHours().toString().padStart(2, '0');
    const hourStr = `${h}:00`;
    hourCounts[hourStr] = (hourCounts[hourStr] || 0) + 1;
  });
  const peakHours = Object.entries(hourCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxHourCount = peakHours.length > 0 ? Math.max(1, peakHours[0][1]) : 1;

  return (
    <div className="space-y-4 print:hidden">
      {!section && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setLocalSection('summary')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase transition-colors ${
              activeSection === 'summary'
                ? 'bg-[#38BDF8] text-[#0B1120]'
                : 'bg-slate-800 text-gray-300 border border-slate-700'
            }`}
          >
            Σύνοψη & Ζ
          </button>
          <button
            type="button"
            onClick={() => setLocalSection('products')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase transition-colors ${
              activeSection === 'products'
                ? 'bg-[#38BDF8] text-[#0B1120]'
                : 'bg-slate-800 text-gray-300 border border-slate-700'
            }`}
          >
            Προϊόντα & Ώρες
          </button>
        </div>
      )}

      {activeSection === 'summary' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-sky-900/40 border border-sky-800 text-white p-6 rounded-[2rem] shadow-lg flex flex-col justify-between gap-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#38BDF8]">
                  Καθαρός Τζίρος
                </span>
                <div className="text-4xl font-black italic mt-2 text-white">
                  {netRevenue.toFixed(2)} kr.
                </div>
              </div>

              <div className="pt-3 border-t border-sky-700/50 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="text-amber-300">
                  🎁 Loyalty: -{totalLoyaltyDiscount.toFixed(2)} kr.
                </span>
                <span className="text-sky-200/80">
                  Μεικτά: {grossBeforeDiscount.toFixed(2)} kr.
                </span>
              </div>
            </div>

            <div className="bg-slate-800 border border-slate-700 text-white p-6 rounded-[2rem] shadow-sm flex flex-col justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                Παραγγελίες
              </span>
              <span className="text-4xl font-black italic mt-2">{totalOrdersCount}</span>
            </div>

            <div className="bg-slate-800 border border-slate-700 text-white p-6 rounded-[2rem] shadow-sm flex flex-col justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                Μέση Αξία / Παρ.
              </span>
              <span className="text-4xl font-black italic mt-2">
                {avgOrderValue.toFixed(2)} kr.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-[2rem] flex justify-between items-center shadow-sm border bg-emerald-900/20 border-emerald-900/50 text-emerald-400">
              <div>
                <span className="font-black text-[10px] uppercase block">💵 ΜΕΤΡΗΤΑ</span>
                <span className="text-[11px] font-bold text-emerald-300/80">
                  {cashPct.toFixed(0)}% τζίρου
                </span>
              </div>
              <span className="font-black text-2xl">{cashTotal.toFixed(2)} kr.</span>
            </div>

            <div className="p-4 rounded-[2rem] flex justify-between items-center shadow-sm border bg-indigo-900/20 border-indigo-900/50 text-indigo-400">
              <div>
                <span className="font-black text-[10px] uppercase block">💳 ΚΑΡΤΑ</span>
                <span className="text-[11px] font-bold text-indigo-300/80">
                  {cardPct.toFixed(0)}% τζίρου
                </span>
              </div>
              <span className="font-black text-2xl">{cardTotal.toFixed(2)} kr.</span>
            </div>

            <button
              type="button"
              onClick={onPrintZ}
              className="p-4 rounded-[2rem] shadow-lg font-black uppercase text-[11px] transition-transform active:scale-95 flex items-center justify-center gap-2 bg-slate-700 text-white hover:bg-slate-600 border border-slate-600"
            >
              🖨️ ΕΚΤΥΠΩΣΗ Ζ
            </button>
          </div>
        </>
      )}

      {activeSection === 'products' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-6 rounded-[2rem] shadow-sm border bg-slate-800 border-slate-700">
              <h3 className="text-[11px] font-black uppercase mb-4 border-b pb-2 text-gray-400 border-slate-700">
                Top 5 Προϊόντα (Τεμάχια)
              </h3>
              <div className="space-y-4">
                {topByQty.map(([name, stats]) => (
                  <div key={name} className="relative">
                    <div className="flex justify-between items-baseline gap-2 text-xs font-black uppercase italic mb-1 z-10 relative px-2 text-gray-200">
                      <span className="truncate">{name}</span>
                      <span className="shrink-0">
                        {stats.qty} τεμ.{' '}
                        <span className="not-italic text-gray-400 font-bold">
                          ({stats.revenue.toFixed(0)} kr.)
                        </span>
                      </span>
                    </div>
                    <div className="w-full h-8 rounded-xl overflow-hidden relative bg-slate-900">
                      <div
                        className="h-full rounded-xl transition-all duration-1000 bg-[#38BDF8]/50"
                        style={{ width: `${(stats.qty / maxQty) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
                {topByQty.length === 0 && (
                  <p className="text-gray-500 text-xs text-center font-bold">Κανένα δεδομένο.</p>
                )}
              </div>
            </div>

            <div className="p-6 rounded-[2rem] shadow-sm border bg-slate-800 border-slate-700">
              <h3 className="text-[11px] font-black uppercase mb-4 border-b pb-2 text-emerald-400 border-slate-700">
                Top 5 Προϊόντα (Τζίρος DKK)
              </h3>
              <div className="space-y-4">
                {topByRevenue.map(([name, stats]) => (
                  <div key={name} className="relative">
                    <div className="flex justify-between items-baseline gap-2 text-xs font-black uppercase italic mb-1 z-10 relative px-2 text-gray-200">
                      <span className="truncate">{name}</span>
                      <span className="shrink-0 text-emerald-300">
                        {stats.revenue.toFixed(2)} kr.{' '}
                        <span className="not-italic text-gray-400 font-bold">
                          ({stats.qty}x)
                        </span>
                      </span>
                    </div>
                    <div className="w-full h-8 rounded-xl overflow-hidden relative bg-slate-900">
                      <div
                        className="h-full rounded-xl transition-all duration-1000 bg-emerald-500/45"
                        style={{ width: `${(stats.revenue / maxRevenue) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
                {topByRevenue.length === 0 && (
                  <p className="text-gray-500 text-xs text-center font-bold">Κανένα δεδομένο.</p>
                )}
              </div>
            </div>
          </div>

          <div className="p-6 rounded-[2rem] shadow-sm border bg-slate-800 border-slate-700">
            <h3 className="text-[11px] font-black uppercase mb-4 border-b pb-2 text-gray-400 border-slate-700">
              Ώρες Αιχμής
            </h3>
            <div className="space-y-4">
              {peakHours.map(([hour, count]) => (
                <div key={hour} className="relative">
                  <div className="flex justify-between text-xs font-black uppercase italic mb-1 z-10 relative px-2 text-gray-200">
                    <span>{hour}</span>
                    <span>{count} παρ.</span>
                  </div>
                  <div className="w-full h-8 rounded-xl overflow-hidden relative bg-slate-900">
                    <div
                      className="h-full rounded-xl transition-all duration-1000 bg-orange-900/50"
                      style={{ width: `${(count / maxHourCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
              {peakHours.length === 0 && (
                <p className="text-gray-500 text-xs text-center font-bold">Κανένα δεδομένο.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
