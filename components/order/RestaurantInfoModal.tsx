'use client';
import React from 'react';
import { Icons } from '../Icons';
import { translateDay } from '../../app/utils/orderTranslations';

interface RestaurantInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'da' | 'en' | 'el';
  t: any;
  storeSchedule: any[];
}

export default function RestaurantInfoModal({
  isOpen,
  onClose,
  lang,
  t,
  storeSchedule,
}: RestaurantInfoModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-[#0C2D48]/55 backdrop-blur-sm z-[100] flex justify-center items-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#F4FAFF] text-[#0C2D48] w-full max-w-md rounded-2xl shadow-2xl border border-[#BAE6FD] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center p-5 border-b border-[#BAE6FD] bg-white">
          <h2 className="text-base font-black text-[#0C2D48] uppercase tracking-wide">
            {t.details}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[#0C2D48]/60 hover:text-[#0C2D48] hover:bg-[#E6F6FC] rounded-lg transition-colors p-1.5"
          >
            <Icons.Close />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5">
          <div className="bg-white rounded-xl p-4 border border-[#BAE6FD]">
            <h3 className="text-[11px] text-[#0E7490] font-black uppercase tracking-wider mb-1">
              {t.legalName}
            </h3>
            <p className="text-[#0C2D48] font-bold text-sm">Nordic-mythos 1 ApS</p>
          </div>

          <div className="bg-white rounded-xl p-4 border border-[#BAE6FD]">
            <h3 className="text-[11px] text-[#0E7490] font-black uppercase tracking-wider mb-1">
              {t.cvr}
            </h3>
            <p className="text-[#0C2D48] font-bold text-sm">46414373</p>
          </div>

          <div className="bg-white rounded-xl p-4 border border-[#BAE6FD]">
            <h3 className="text-[11px] text-[#0E7490] font-black uppercase tracking-wider mb-1">
              {t.address}
            </h3>
            <p className="text-[#0C2D48]/85 font-semibold text-sm leading-relaxed">
              Ved Stranden 21, 9000
              <br />
              Aalborg, Danmark
            </p>
            <a
              href="https://maps.app.goo.gl/yEVgUQ2z89xAqAdZ7"
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold px-4 py-2 rounded-full transition-colors"
            >
              <Icons.Search /> {t.maps}
            </a>
          </div>

          <div className="bg-white rounded-xl p-4 border border-[#BAE6FD]">
            <h3 className="text-[11px] text-[#0E7490] font-black uppercase tracking-wider mb-3">
              {t.hours}
            </h3>
            <ul className="flex flex-col gap-2.5">
              {storeSchedule.map((day) => (
                <li
                  key={day.day_of_week}
                  className="flex justify-between items-center text-sm border-b border-[#BAE6FD]/60 pb-2 last:border-0 last:pb-0"
                >
                  <span className="text-[#0C2D48]/85 font-semibold">
                    {translateDay(day.day_name, lang)}
                  </span>
                  <span
                    className={
                      day.is_closed
                        ? 'text-rose-700 font-extrabold'
                        : 'text-[#0C2D48] font-bold'
                    }
                  >
                    {day.is_closed
                      ? t.closed
                      : `${day.open_time.slice(0, 5)} - ${day.close_time.slice(0, 5)}`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
