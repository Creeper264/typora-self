import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppSettings, AppTheme, ContentTheme } from '../types/settings';
import { defaultSettings } from '../types/settings';

interface SettingsStore extends AppSettings {
  updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  resetSettings: () => void;
  setAppTheme: (theme: AppTheme) => void;
  setContentTheme: (theme: ContentTheme) => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...defaultSettings,

      updateSetting: (key, value) => set({ [key]: value }),

      resetSettings: () => set(defaultSettings),

      setAppTheme: (theme) => set({ appTheme: theme }),
      setContentTheme: (theme) => set({ contentTheme: theme }),
    }),
    {
      name: 'typora-self-settings',
    }
  )
);
