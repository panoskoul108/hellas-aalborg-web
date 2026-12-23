'use client';
import React, { useEffect, useState } from 'react';
import { supabase } from '@/app/supabase';

interface LoyaltyWalletProps {
  userId: string | undefined;
  subtotal: number;
  lang: 'da' | 'en' | 'el';
  onApplyDiscount: (discountAmount: number) => void;
  settings: { loyalty_max_percentage: number; loyalty_earn_percentage: number };
}

export default function LoyaltyWallet({
  userId,
  subtotal,
  lang,
  onApplyDiscount,
  settings,
}: LoyaltyWalletProps) {
  const [balance, setBalance] = useState(0);
  const [useWallet, setUseWallet] = useState(false);

  const maxPct = settings?.loyalty_max_percentage || 50;
  const earnPct = settings?.loyalty_earn_percentage || 5;

  const dict = {
    da: {
      walletTitle: 'Dit Digitale Pung',
      balanceMsg: 'Din saldo:',
      useBtn: 'Brug saldo',
      earnMsg: 'Du tjener ({E}%)',
      limitMsg: 'Du kan betale op til {X}% af din ordre med point.',
    },
    en: {
      walletTitle: 'Your Digital Wallet',
      balanceMsg: 'Your balance:',
      useBtn: 'Use balance',
      earnMsg: 'You will earn ({E}%)',
      limitMsg: 'You can pay up to {X}% of your order with points.',
    },
    el: {
      walletTitle: 'Το Ψηφιακό σας Πορτοφόλι',
      balanceMsg: 'Το υπόλοιπό σας:',
      useBtn: 'Χρήση υπολοίπου',
      earnMsg: 'Κερδίζετε ({E}%)',
      limitMsg: 'Μπορείτε να καλύψετε έως το {X}% της παραγγελίας με πόντους.',
    },
  };
  const ui = dict[lang];

  useEffect(() => {
    if (!userId) return;
    const fetchBalance = async () => {
      const { data } = await supabase
        .from('customers_loyalty')
        .select('wallet_balance')
        .eq('user_id', userId)
        .single();
      if (data) setBalance(Number(data.wallet_balance) || 0);
    };
    fetchBalance();
  }, [userId]);

  const maxUsable = subtotal * (maxPct / 100);
  const potentialDiscount = Math.min(balance, maxUsable);

  useEffect(() => {
    if (useWallet && balance > 0) {
      onApplyDiscount(potentialDiscount);
    } else {
      onApplyDiscount(0);
    }
  }, [useWallet, balance, potentialDiscount, onApplyDiscount]);

  if (!userId) return null;

  const appliedDiscount = useWallet ? potentialDiscount : 0;
  const finalPay = Math.max(0, subtotal - appliedDiscount);
  const willEarn = (finalPay * (earnPct / 100)).toFixed(2);

  return (
    <div className="bg-white border border-[#0D2557]/15 rounded-2xl p-4 shadow-sm mb-6 relative overflow-hidden">
      <div className="flex justify-between items-center mb-3 gap-2">
        <h4 className="text-xs font-black text-[#163A82] uppercase tracking-widest flex items-center gap-2">
          <span>💳</span> {ui.walletTitle}
        </h4>
        <span className="bg-[#EEF8FE] text-[#0F2942] font-black text-sm px-3 py-1 rounded-lg border border-[#0D2557]/12 shrink-0">
          {balance.toFixed(2)} kr.
        </span>
      </div>

      {balance > 0 && (
        <div className="border-t border-[#0D2557]/10 pt-3 mb-2">
          <div className="flex items-center justify-between gap-3 mb-1">
            <span className="text-sm font-bold text-[#0F2942]">
              {ui.useBtn} (-{potentialDiscount.toFixed(2)} kr)
            </span>
            <button
              type="button"
              onClick={() => setUseWallet(!useWallet)}
              className={`w-12 h-6 rounded-full transition-colors relative flex items-center shrink-0 ${
                useWallet ? 'bg-[#163A82]' : 'bg-slate-200 border border-[#0D2557]/15'
              }`}
            >
              <div
                className={`w-4 h-4 bg-white rounded-full shadow-sm absolute transition-transform ${
                  useWallet ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <p className="text-[10px] text-[#0F2942]/65 font-bold uppercase tracking-wide">
            {ui.limitMsg.replace('{X}', maxPct.toString())}
          </p>
        </div>
      )}

      <div className="bg-[#EEF8FE] text-[#163A82] text-[10px] font-extrabold px-3 py-2 rounded-lg mt-3 flex justify-between items-center border border-[#0D2557]/12">
        <span className="uppercase tracking-widest">
          {ui.earnMsg.replace('{E}', earnPct.toString())}:
        </span>
        <span className="text-xs font-black">+{willEarn} kr.</span>
      </div>
    </div>
  );
}
