'use client';

import React from 'react';
import { STORE_CONTACT } from './tvTypes';

const SMILEY_URL = 'https://www.findsmiley.dk/app/1579343';

interface HoursRow {
  id: string | number;
  dayLabel: string;
  timeLabel: string;
  isClosed: boolean;
  isToday: boolean;
}

interface TvStoreSidebarProps {
  hoursCardTitle: string;
  formattedHoursRows: HoursRow[];
  qrTitle: string;
  qrSubtitle: string;
  qrImageUrl: string;
  isNightMode: boolean;
  smileyUrl?: string;
  showSmileyQr?: boolean;
}

export default function TvStoreSidebar({
  hoursCardTitle,
  formattedHoursRows,
  qrTitle,
  qrSubtitle,
  qrImageUrl,
  isNightMode,
  smileyUrl = SMILEY_URL,
  showSmileyQr = true,
}: TvStoreSidebarProps) {
  const asideClass = isNightMode
    ? 'bg-gradient-to-br from-[#0b1f3a] via-[#0e2a4d] to-[#123561] text-white border-amber-300/35 shadow-[0_10px_26px_rgba(0,0,0,0.45)]'
    : 'bg-gradient-to-br from-[#0f4c81] via-[#1565c0] to-[#1e88e5] text-white border-white/40 shadow-[0_8px_22px_rgba(21,101,192,0.2)]';

  const smileyQrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=12&ecc=M&data=${encodeURIComponent(
    smileyUrl
  )}`;

  return (
    <aside
      className={`col-span-3 rounded-xl p-2.5 border flex flex-col gap-2 ${asideClass}`}
    >
      <div>
        <div className="border-b border-white/25 pb-1 mb-1">
          <h2 className="text-xs lg:text-sm font-black uppercase tracking-wider text-white">
            {hoursCardTitle}
          </h2>
        </div>
        <ul className="space-y-0.5 text-xs lg:text-sm">
          {formattedHoursRows.map((row) => (
            <li
              key={row.id}
              className={`flex items-center justify-between gap-2 border-b border-white/10 last:border-b-0 py-0.5 px-1.5 rounded ${
                row.isToday
                  ? isNightMode
                    ? 'bg-amber-400/20 font-black text-amber-200'
                    : 'bg-white/15 font-black text-white'
                  : 'font-semibold text-sky-100'
              }`}
            >
              <span className={row.isToday ? 'font-black text-white' : 'text-sky-100'}>
                {row.dayLabel}
              </span>
              <span
                className={`whitespace-nowrap ${
                  row.isToday
                    ? 'font-black text-amber-300'
                    : row.isClosed
                    ? 'font-extrabold text-amber-200'
                    : 'font-bold text-white'
                }`}
              >
                {row.timeLabel}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="bg-white text-[#0c2d48] rounded-xl p-2 flex flex-col items-center justify-center text-center shadow-md">
        <span className="text-[10px] font-black uppercase tracking-widest text-[#1565c0] mb-1">
          {qrTitle}
        </span>
        <div className="bg-white p-1 rounded-lg border border-[#bbdefb]">
          <img
            src={qrImageUrl}
            alt={qrTitle}
            className="w-20 h-20 lg:w-24 lg:h-24 object-contain"
          />
        </div>
        <p className="text-[11px] font-bold text-[#0c2d48] mt-1 leading-tight">{qrSubtitle}</p>
        <span className="text-[10px] font-semibold text-[#4a6b88] mt-0.5">
          {STORE_CONTACT.orderUrl}
        </span>
      </div>

      {showSmileyQr && smileyUrl && (
        <div className="bg-white text-[#0c2d48] rounded-xl p-2 flex items-center justify-between gap-2 shadow-md">
          <div className="min-w-0 flex-1 text-left">
            <div className="flex items-center gap-1.5">
              <span className="text-base leading-none" aria-hidden="true">
                😊
              </span>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#0f4c81] truncate">
                Smiley · Kontrol
              </span>
            </div>
            <p className="text-[10px] font-bold text-[#133b5c] mt-0.5 leading-tight">
              Fødevarestyrelsen
            </p>
            <span className="text-[9px] font-semibold text-[#4a6b88] truncate block mt-0.5">
              findsmiley.dk
            </span>
          </div>

          <div className="bg-white p-1 rounded-lg border border-[#bbdefb] shrink-0">
            <img
              src={smileyQrImageUrl}
              alt="Smiley Kontrolrapport QR"
              className="w-14 h-14 lg:w-16 lg:h-16 object-contain"
            />
          </div>
        </div>
      )}
    </aside>
  );
}
