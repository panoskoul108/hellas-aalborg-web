import { useState, useEffect } from 'react';
import { supabase } from '../supabase';

export function useStore(ui: any) {
  const [storeOpen, setStoreOpen] = useState(false);
  const [isMidnightTakeawayClosed, setIsMidnightTakeawayClosed] = useState(false);
  const [todayOpenTime, setTodayOpenTime] = useState('16:00');
  const [todayCloseTime, setTodayCloseTime] = useState('22:00');
  const [isClosedToday, setIsClosedToday] = useState(false);
  const [isAcceptingOrders, setIsAcceptingOrders] = useState(true);
  const [midnightEnabled, setMidnightEnabled] = useState(true);
  const [midnightCutoffTime, setMidnightCutoffTime] = useState('00:00');

  const getCopenhagenNow = () => {
    const nowStr = new Date().toLocaleString('en-US', { timeZone: 'Europe/Copenhagen' });
    return new Date(nowStr);
  };

  const toMinutes = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };

  const fromMinutes = (totalMins: number) => {
    const normalized = ((totalMins % 1440) + 1440) % 1440;
    const h = Math.floor(normalized / 60).toString().padStart(2, '0');
    const m = (normalized % 60).toString().padStart(2, '0');
    return `${h}:${m}`;
  };

  // Σάββατο πρωί (6) & Κυριακή πρωί (0) από την ώρα cutoff (π.χ. 00:00) έως 05:59
  const checkMidnightTakeawayCutoff = (now: Date, enabled: boolean, cutoffStr: string) => {
    if (!enabled) return false;
    const jsDay = now.getDay();
    const hour = now.getHours();
    if ((jsDay !== 6 && jsDay !== 0) || hour >= 6) return false;

    const currentMins = hour * 60 + now.getMinutes();
    const cutoffMins = toMinutes(cutoffStr || '00:00');
    return currentMins >= cutoffMins;
  };

  const getTimeBounds = () => {
    if (isClosedToday || !isAcceptingOrders || isMidnightTakeawayClosed) {
      return {
        canSchedule: false,
        minTime: '',
        maxTime: '',
        openDisplay: todayOpenTime.slice(0, 5),
        closeDisplay: todayCloseTime.slice(0, 5),
      };
    }

    const now = getCopenhagenNow();
    const currentMins = now.getHours() * 60 + now.getMinutes();

    const openMins = toMinutes(todayOpenTime);
    let closeMins = toMinutes(todayCloseTime);
    const isNightShift = closeMins < openMins;

    if (isNightShift) {
      closeMins += 1440;
    }

    let adjustedCurrent = currentMins;
    if (currentMins < openMins && isNightShift) {
      adjustedCurrent += 1440;
    }

    // Για Παρασκευή & Σάββατο βράδυ, κόβουμε τις online προπαραγγελίες στην ώρα cutoff (αν είναι ενεργό)
    const nowDay = now.getDay();
    const isFriOrSatEvening = midnightEnabled && (nowDay === 5 || nowDay === 6) && now.getHours() >= 6;
    const cutoffExtendedMins = 1440 + toMinutes(midnightCutoffTime || '00:00') - 1;
    const effectiveMaxCloseMins = isFriOrSatEvening
      ? Math.min(closeMins, cutoffExtendedMins)
      : closeMins;

    const earliestOrderMins = Math.max(openMins + 15, adjustedCurrent + 20);

    if (earliestOrderMins > effectiveMaxCloseMins) {
      return {
        canSchedule: false,
        minTime: '',
        maxTime: '',
        openDisplay: todayOpenTime.slice(0, 5),
        closeDisplay: isFriOrSatEvening
          ? fromMinutes(effectiveMaxCloseMins)
          : todayCloseTime.slice(0, 5),
      };
    }

    return {
      canSchedule: true,
      minTime: fromMinutes(earliestOrderMins),
      maxTime: fromMinutes(effectiveMaxCloseMins),
      openDisplay: fromMinutes(earliestOrderMins),
      closeDisplay: isFriOrSatEvening
        ? fromMinutes(effectiveMaxCloseMins)
        : todayCloseTime.slice(0, 5),
    };
  };

  const isValidScheduledTime = (selectedTime: string) => {
    if (isMidnightTakeawayClosed) return false;
    if (!selectedTime || selectedTime === 'ASAP') return storeOpen && !isMidnightTakeawayClosed;
    if (!/^\d{2}:\d{2}$/.test(selectedTime)) return false;

    const bounds = getTimeBounds();
    if (!bounds.canSchedule) return false;

    const openMins = toMinutes(todayOpenTime);
    let closeMins = toMinutes(todayCloseTime);
    const isNightShift = closeMins < openMins;
    if (isNightShift) closeMins += 1440;

    const now = getCopenhagenNow();
    const nowDay = now.getDay();
    const isFriOrSatEvening = midnightEnabled && (nowDay === 5 || nowDay === 6) && now.getHours() >= 6;
    const cutoffExtendedMins = 1440 + toMinutes(midnightCutoffTime || '00:00') - 1;
    const effectiveMaxCloseMins = isFriOrSatEvening
      ? Math.min(closeMins, cutoffExtendedMins)
      : closeMins;

    let selMins = toMinutes(selectedTime);
    if (isNightShift && selMins < openMins) {
      selMins += 1440;
    }

    let adjustedCurrent = now.getHours() * 60 + now.getMinutes();
    if (isNightShift && adjustedCurrent < openMins) {
      adjustedCurrent += 1440;
    }

    const minAllowed = Math.max(openMins + 15, adjustedCurrent + 20);
    return selMins >= minAllowed && selMins <= effectiveMaxCloseMins;
  };

  const generateTimeSlots = () => {
    const slots = [{ value: 'ASAP', label: ui?.asap || 'ASAP' }];
    const bounds = getTimeBounds();
    if (bounds.canSchedule && bounds.minTime) {
      slots.push({ value: bounds.minTime, label: bounds.minTime });
    }
    return slots;
  };

  useEffect(() => {
    let isMounted = true;

    const checkStoreStatus = async () => {
      try {
        const now = getCopenhagenNow();
        const currentHour = now.getHours();
        let jsDay = now.getDay();

        // Night shift: 00:00 - 05:59 ανήκει στη βάρδια της προηγούμενης ημέρας
        if (currentHour >= 0 && currentHour < 6) {
          jsDay = jsDay - 1;
          if (jsDay < 0) jsDay = 6;
        }

        const dbDay = jsDay === 0 ? 7 : jsDay;

        const [hoursRes, settingsRes] = await Promise.all([
          supabase.from('store_hours').select('*').eq('day_of_week', dbDay).single(),
          supabase
            .from('store_settings')
            .select('accepting_orders, midnight_cutoff_enabled, midnight_cutoff_time')
            .eq('id', 1)
            .single(),
        ]);

        if (!isMounted) return;

        const hoursData = hoursRes.data;
        const settingsData = settingsRes.data;
        const accepting = settingsData?.accepting_orders ?? true;
        const mEnabled = settingsData?.midnight_cutoff_enabled ?? true;
        const mTime = (settingsData?.midnight_cutoff_time || '00:00').slice(0, 5);

        setIsAcceptingOrders(accepting);
        setMidnightEnabled(mEnabled);
        setMidnightCutoffTime(mTime);
        setIsMidnightTakeawayClosed(checkMidnightTakeawayCutoff(now, mEnabled, mTime));

        if (hoursData) {
          setTodayOpenTime(hoursData.open_time);
          setTodayCloseTime(hoursData.close_time);
          setIsClosedToday(Boolean(hoursData.is_closed));

          let isTimeOpen = false;

          if (!hoursData.is_closed) {
            const currentTimeMins = now.getHours() * 60 + now.getMinutes();
            const openMins = toMinutes(hoursData.open_time);
            let closeMins = toMinutes(hoursData.close_time);

            if (closeMins < openMins) {
              closeMins += 24 * 60;
            }

            let currentAdjusted = currentTimeMins;
            if (currentTimeMins < openMins && closeMins > 24 * 60) {
              currentAdjusted += 24 * 60;
            }

            isTimeOpen = currentAdjusted >= openMins && currentAdjusted <= closeMins;
          }

          setStoreOpen(isTimeOpen && accepting);
        }
      } catch (error) {
        console.error('Σφάλμα κατά τον έλεγχο ωραρίου:', error);
        if (isMounted) setStoreOpen(false);
      }
    };

    checkStoreStatus();
    const interval = setInterval(checkStoreStatus, 15000);

    const channel = supabase
      .channel('public:store_settings:listener')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'store_settings', filter: 'id=eq.1' },
        () => {
          checkStoreStatus();
        }
      )
      .subscribe();

    return () => {
      isMounted = false;
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    storeOpen,
    isMidnightTakeawayClosed,
    generateTimeSlots,
    getTimeBounds,
    isValidScheduledTime,
  };
}
