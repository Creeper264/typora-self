import { useEffect, useState } from 'react';
import { useSettingsStore } from '../stores/settingsStore';

export function useTheme() {
  const { appTheme, contentTheme } = useSettingsStore();
  const [isDark, setIsDark] = useState(false);
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>('light');

  // Detect system theme
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemTheme(mediaQuery.matches ? 'dark' : 'light');

    const handler = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };

    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // Compute effective theme
  useEffect(() => {
    const effective = appTheme === 'system' ? systemTheme : appTheme;
    setIsDark(effective === 'dark');
  }, [appTheme, systemTheme]);

  // Apply theme class to document
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Apply content theme class
  useEffect(() => {
    const editor = document.querySelector('.milkdown-editor');
    if (editor) {
      editor.classList.remove('github-theme', 'newsprint-theme', 'pixyll-theme');
      editor.classList.add(`${contentTheme}-theme`);
    }
  }, [contentTheme]);

  return {
    isDark,
    systemTheme,
    effectiveTheme: isDark ? 'dark' : 'light' as 'light' | 'dark',
    appTheme,
    contentTheme,
  };
}
