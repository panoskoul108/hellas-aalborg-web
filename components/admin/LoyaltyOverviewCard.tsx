'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/app/supabase';

interface LoyaltyMemberRow {
  user_id: string;
  wallet_balance: number | string | null;
  total_orders: number | null;
  total_spent_dkk: number | string | null;
  created_at?: string | null;
  full_name?: string | null;
  phone?: string | null;
  date_of_birth?: string | null;
}

export default function LoyaltyOverviewCard() {
  const [members, setMembers] = useState<LoyaltyMemberRow[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    const loadMembers = async () => {
      setIsLoading(true);
      setErrorMsg('');
      const { data, error } = await supabase
        .from('customers_loyalty')
        .select('user_id, wallet_balance, total_orders, total_spent_dkk, created_at, full_name, phone, date_of_birth')
        .order('wallet_balance', { ascending: false });

      if (!active) return;
      if (error) {
        setErrorMsg(error.message);
        setMembers([]);
      } else {
        setMembers(Array.isArray(data) ? data : []);
      }
      setIsLoading(false);
    };

    loadMembers();
    return () => {
      active = false;
    };
  }, []);

  const totalLiabilityDkk = useMemo(() => {
    return members.reduce((sum, m) => sum + Number(m.wallet_balance || 0), 0);
  }, [members]);

  const totalMemberSpentDkk = useMemo(() => {
    return members.reduce((sum, m) => sum + Number(m.total_spent_dkk || 0), 0);
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return members.slice(0, 8);
    return members.filter((m) => {
      const nameMatch = (m.full_name || '').toLowerCase().includes(q);
      const phoneMatch = (m.phone || '').toLowerCase().includes(q);
      return nameMatch || phoneMatch;
    });
  }, [members, searchQuery]);

  return (
    <div className="p-6 rounded-[2rem] shadow-sm border bg-slate-800 border-slate-700 space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b pb-3 border-slate-700">
        <div>
          <h3 className="text-[11px] font-black uppercase tracking-wider text-amber-300">
            Μέλη & Υποχρέωση Cashback (Loyalty)
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Σύνολο μελών: <strong className="text-white">{members.length}</strong> • Συνολικός τζίρος μελών:{' '}
            <strong className="text-sky-300">{totalMemberSpentDkk.toFixed(2)} kr.</strong>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-amber-500/15 border border-amber-400/35 px-4 py-2 rounded-2xl text-right">
            <span className="text-[9px] font-black uppercase tracking-widest text-amber-300 block">
              Διαθέσιμο Wallet Μελών
            </span>
            <span className="text-xl font-black italic text-amber-200">
              {totalLiabilityDkk.toFixed(2)} kr.
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 justify-between items-stretch sm:items-center">
        <input
          type="text"
          placeholder="Αναζήτηση μέλους (όνομα ή τηλέφωνο)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full sm:max-w-sm px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-white placeholder-gray-500 border border-slate-700 focus:border-[#38BDF8] outline-none"
        />
        <span className="text-[11px] font-bold text-gray-400">
          {searchQuery.trim()
            ? `Αποτελέσματα: ${filteredMembers.length}`
            : `Top ${filteredMembers.length} μέλη σε wallet`}
        </span>
      </div>

      {isLoading ? (
        <p className="text-xs text-[#38BDF8] font-bold py-4 text-center animate-pulse">
          Φόρτωση μελών loyalty...
        </p>
      ) : errorMsg ? (
        <p className="text-xs text-amber-300 font-bold py-3">
          Δεν ήταν δυνατή η ανάγνωση του customers_loyalty ({errorMsg}).
        </p>
      ) : filteredMembers.length === 0 ? (
        <p className="text-xs text-gray-500 font-bold py-4 text-center">
          Δεν βρέθηκε μέλος.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {filteredMembers.map((m) => (
            <div
              key={m.user_id}
              className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-700/80 flex flex-col justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-xs font-black text-white truncate">
                  {m.full_name || 'Χωρίς όνομα'}
                </p>
                <p className="text-[11px] font-bold text-gray-400 mt-0.5">
                  {m.phone || '-'}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-baseline justify-between gap-2">
                <span className="text-[10px] font-bold text-gray-400">
                  {Number(m.total_orders || 0)} παρ. ({Number(m.total_spent_dkk || 0).toFixed(0)} kr.)
                </span>
                <span className="text-sm font-black text-amber-300 whitespace-nowrap">
                  {Number(m.wallet_balance || 0).toFixed(2)} kr.
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
