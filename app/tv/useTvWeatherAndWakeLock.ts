'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { COPY, LangKey } from './tvTypes';

interface CityTempMap {
  aalborg: number | null;
  lesvos: number | null;
  athens: number | null;
}

export function useTvWeatherAndWakeLock(lang: LangKey) {
  const wakeLockRef = useRef<any>(null);
  const [cityTemps, setCityTemps] = useState<CityTempMap>({
    aalborg: null,
    lesvos: null,
    athens: null,
  });
  const [weatherCycleIdx, setWeatherCycleIdx] = useState<number>(0);

  useEffect(() => {
    const fetchCityTemps = async () => {
      try {
        const [resAalborg, resLesvos, resAthens] = await Promise.all([
          fetch('https://api.open-meteo.com/v1/forecast?latitude=57.0488&longitude=9.9217&current=temperature_2m'),
          fetch('https://api.open-meteo.com/v1/forecast?latitude=39.1094&longitude=26.5550&current=temperature_2m'),
          fetch('https://api.open-meteo.com/v1/forecast?latitude=37.9838&longitude=23.7275&current=temperature_2m'),
        ]);

        const [dAalborg, dLesvos, dAthens] = await Promise.all([
          resAalborg.ok ? resAalborg.json() : null,
          resLesvos.ok ? resLesvos.json() : null,
          resAthens.ok ? resAthens.json() : null,
        ]);

        setCityTemps({
          aalborg:
            typeof dAalborg?.current?.temperature_2m === 'number'
              ? Math.round(dAalborg.current.temperature_2m)
              : null,
          lesvos:
            typeof dLesvos?.current?.temperature_2m === 'number'
              ? Math.round(dLesvos.current.temperature_2m)
              : null,
          athens:
            typeof dAthens?.current?.temperature_2m === 'number'
              ? Math.round(dAthens.current.temperature_2m)
              : null,
        });
      } catch {
        // αγνόηση σε ασθενές δίκτυο
      }
    };

    fetchCityTemps();
    const refreshTemps = setInterval(fetchCityTemps, 15 * 60 * 1000);
    return () => clearInterval(refreshTemps);
  }, []);

  useEffect(() => {
    const cycle = setInterval(() => setWeatherCycleIdx((prev) => prev + 1), 10000);
    return () => clearInterval(cycle);
  }, []);

  useEffect(() => {
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') {
          wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
        }
      } catch {
        // αγνόηση
      }
    };

    requestWakeLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') requestWakeLock();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (wakeLockRef.current?.release) wakeLockRef.current.release().catch(() => {});
    };
  }, []);

  const activeWeatherPill = useMemo(() => {
    const copy = COPY[lang];
    const sequence = [
      { label: `${copy.cities.aalborg} ${copy.nowWord}`, temp: cityTemps.aalborg ?? 4 },
      { label: copy.cities.lesvos, temp: cityTemps.lesvos ?? 15 },
      { label: copy.cities.athens, temp: cityTemps.athens ?? 16 },
    ];
    const picked = sequence[weatherCycleIdx % sequence.length];
    return `${picked.label} ${picked.temp}°C`;
  }, [cityTemps, weatherCycleIdx, lang]);

  return { activeWeatherPill };
}
