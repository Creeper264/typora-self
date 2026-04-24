import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

// Detect system locale
const getSystemLocale = (): string => {
  const lang = navigator.language || (navigator as unknown as { userLanguage?: string }).userLanguage || 'en';
  if (lang.startsWith('zh')) return 'zh-CN';
  return 'en';
};

const savedLocale = localStorage.getItem('typora-self-locale');

i18next.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    'zh-CN': { translation: zhCN },
  },
  lng: savedLocale || getSystemLocale(),
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18next;

export function setLocale(locale: string): void {
  i18next.changeLanguage(locale);
  localStorage.setItem('typora-self-locale', locale);
}
