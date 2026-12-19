import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import { getItem, STORAGE_KEYS } from '@/lib/storage';
import type { Gender, UserProfile } from '@/types/profile';

export const ACCENT_PALETTES = {
  male: {
    accent: '#FF5A1F',
    accentPressed: '#E04810',
    accentSoft: 'rgba(255, 90, 31, 0.16)',
  },
  female: {
    accent: '#EC4899',
    accentPressed: '#DB2777',
    accentSoft: 'rgba(236, 72, 153, 0.16)',
  },
} as const;

interface AccentContextValue {
  gender: Gender;
  accent: string;
  accentPressed: string;
  accentSoft: string;
  setGenderTheme: (gender: Gender) => void;
}

const AccentContext = createContext<AccentContextValue>({
  gender: 'male',
  ...ACCENT_PALETTES.male,
  setGenderTheme: () => {},
});

export function AccentProvider({ children }: { children: ReactNode }) {
  const [gender, setGender] = useState<Gender>('male');

  useEffect(() => {
    let active = true;
    getItem<UserProfile>(STORAGE_KEYS.PROFILE).then((profile) => {
      if (active && profile?.gender) {
        setGender(profile.gender);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const palette = ACCENT_PALETTES[gender];

  return (
    <AccentContext.Provider
      value={{
        gender,
        accent: palette.accent,
        accentPressed: palette.accentPressed,
        accentSoft: palette.accentSoft,
        setGenderTheme: setGender,
      }}>
      {children}
    </AccentContext.Provider>
  );
}

export function useAccent(): AccentContextValue {
  return useContext(AccentContext);
}
