import { useEffect, useState, useCallback } from 'react';
import { useSettingsStore } from '../stores/settingsStore';
import type { ContentTheme } from '../types/settings';

const CONTENT_THEME_CLASSES: ContentTheme[] = ['github', 'newsprint', 'pixyll'];

export function useTheme() {
  const { appTheme, contentTheme, setAppTheme, setContentTheme } = useSettingsStore();
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>('light');

  // Derive isDark from appTheme and systemTheme without extra state
  const isDark = appTheme === 'system' ? systemTheme === 'dark' : appTheme === 'dark';

  // Detect system theme (syncs with OS preference)
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing with external media query
    setSystemTheme(mediaQuery.matches ? 'dark' : 'light');

    const handler = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };

    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // Apply app theme class to document
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Apply content theme class to all editor instances
  useEffect(() => {
    const applyContentTheme = () => {
      const editors = document.querySelectorAll('.milkdown-editor');
      editors.forEach((editor) => {
        CONTENT_THEME_CLASSES.forEach((t) => editor.classList.remove(`${t}-theme`));
        editor.classList.add(`${contentTheme}-theme`);
      });
    };

    applyContentTheme();

    // Also observe DOM changes to apply theme to newly created editors
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node instanceof Element && node.classList?.contains('milkdown-editor')) {
            CONTENT_THEME_CLASSES.forEach((t) => node.classList.remove(`${t}-theme`));
            node.classList.add(`${contentTheme}-theme`);
          }
          // Check children too
          if (node instanceof Element) {
            const editors = node.querySelectorAll?.('.milkdown-editor');
            editors?.forEach((editor) => {
              CONTENT_THEME_CLASSES.forEach((t) => editor.classList.remove(`${t}-theme`));
              editor.classList.add(`${contentTheme}-theme`);
            });
          }
        }
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [contentTheme]);

  const toggleAppTheme = useCallback(() => {
    const order: Array<'light' | 'dark' | 'system'> = ['light', 'dark', 'system'];
    const currentIdx = order.indexOf(appTheme);
    setAppTheme(order[(currentIdx + 1) % order.length]);
  }, [appTheme, setAppTheme]);

  const cycleContentTheme = useCallback(() => {
    const order: ContentTheme[] = ['github', 'newsprint', 'pixyll'];
    const currentIdx = order.indexOf(contentTheme);
    setContentTheme(order[(currentIdx + 1) % order.length]);
  }, [contentTheme, setContentTheme]);

  return {
    isDark,
    systemTheme,
    effectiveTheme: (isDark ? 'dark' : 'light') as 'light' | 'dark',
    appTheme,
    contentTheme,
    setAppTheme,
    setContentTheme,
    toggleAppTheme,
    cycleContentTheme,
  };
}
