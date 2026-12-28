import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { publicApi } from '../lib/api';

const SettingsContext = createContext(null);

const FALLBACK = {
  brand: {
    name: 'Crown Drive',
    tagline: 'Drive the Extraordinary',
    email: 'hello@crowndrive.example',
    phone: '+1 (800) 555-0199',
  },
  social: {},
  rental: {
    minAge: 21,
    deposit: 500,
    mileagePerDay: 200,
    lateFeePerHour: 35,
    cancellationWindowHours: 24,
    fuelPolicy: 'Full-to-full',
    insuranceOptions: [
      { key: 'basic', name: 'Basic Protection', perDay: 0, description: 'State-minimum liability only.' },
      { key: 'standard', name: 'Standard Protection', perDay: 19, description: 'Liability plus collision damage waiver.' },
      { key: 'premium', name: 'Premium Protection', perDay: 39, description: 'Zero-deductible coverage, glass and tyres included.' },
    ],
    extras: [
      { key: 'gps', name: 'GPS Navigation', perDay: 9 },
      { key: 'child_seat', name: 'Child Seat', perDay: 12 },
      { key: 'additional_driver', name: 'Additional Driver', perDay: 15 },
      { key: 'wifi', name: 'Mobile Wi-Fi', perDay: 11 },
    ],
  },
  shop: { freeShippingThreshold: 150, standardShipping: 12, taxRate: 0.0825 },
  taxes: { rate: 0.0825, label: 'Sales tax' },
  termsVersion: 'v1',
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(FALLBACK);
  const [stats, setStats] = useState({ vehicles: 100, branches: 6, rentals: 0, customers: 0 });
  const [setup, setSetup] = useState(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, st] = await Promise.allSettled([publicApi.settings(), publicApi.stats()]);
      if (s.status === 'fulfilled') {
        setSettings({ ...FALLBACK, ...(s.value.data.data || {}) });
      }
      if (st.status === 'fulfilled') setStats(st.value.data.data);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const value = useMemo(() => ({
    settings,
    stats,
    setup,
    setSetup,
    loaded,
    refresh: load,
    brand: settings.brand || FALLBACK.brand,
  }), [settings, stats, setup, loaded, load]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
