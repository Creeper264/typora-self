import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Settings } from 'lucide-react';
import { useSettingsStore } from '../../stores/settingsStore';
import { useUIStore } from '../../stores/uiStore';
import type { AppTheme, ContentTheme } from '../../types/settings';

/**
 * Settings dialog for configuring the application.
 *
 * Organized into sections:
 * - Appearance: theme, content theme, font size
 * - Editor: auto-save, spell check, word wrap, line numbers
 * - Language: locale selection
 */
export function SettingsDialog() {
  const { t, i18n } = useTranslation();
  const toggleSettingsDialog = useUIStore((s) => s.toggleSettingsDialog);

  const {
    appTheme,
    contentTheme,
    fontSize,
    autoSave,
    autoSaveInterval,
    spellCheck,
    wordWrap,
    showLineNumber,
    locale,
    setAppTheme,
    setContentTheme,
    updateSetting,
    resetSettings,
  } = useSettingsStore();

  /** Change the application theme (light/dark/system). */
  const handleThemeChange = useCallback(
    (theme: AppTheme) => {
      setAppTheme(theme);
      // Apply dark mode class immediately
      if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    },
    [setAppTheme]
  );

  /** Change the i18n locale. */
  const handleLocaleChange = useCallback(
    (newLocale: string) => {
      updateSetting('locale', newLocale);
      const lang = newLocale === 'system'
        ? navigator.language || 'en'
        : newLocale;
      i18n.changeLanguage(lang);
    },
    [updateSetting, i18n]
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      onClick={toggleSettingsDialog}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30" />

      {/* Dialog */}
      <div
        className="relative w-[520px] max-h-[80vh] bg-[var(--color-background)] border border-[var(--color-border)] rounded-lg shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)]">
          <div className="flex items-center gap-2">
            <Settings size={18} className="text-[var(--color-muted)]" />
            <h2 className="text-base font-semibold text-[var(--color-foreground)]">
              {t('settings.title')}
            </h2>
          </div>
          <button
            onClick={toggleSettingsDialog}
            className="p-1 rounded hover:bg-[var(--color-border)] transition-colors"
            aria-label="Close settings"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* ── Appearance ──────────────────────────────── */}
          <section>
            <h3 className="text-sm font-medium text-[var(--color-foreground)] mb-3">
              {t('settings.appearance')}
            </h3>
            <div className="space-y-3">
              {/* Theme */}
              <SettingRow label={t('settings.theme')}>
                <SegmentedControl
                  value={appTheme}
                  options={[
                    { value: 'light', label: t('settings.themeLight') },
                    { value: 'dark', label: t('settings.themeDark') },
                    { value: 'system', label: t('settings.themeSystem') },
                  ]}
                  onChange={(v) => handleThemeChange(v as AppTheme)}
                />
              </SettingRow>

              {/* Content Theme */}
              <SettingRow label={t('settings.contentTheme')}>
                <SegmentedControl
                  value={contentTheme}
                  options={[
                    { value: 'github', label: 'GitHub' },
                    { value: 'newsprint', label: 'Newsprint' },
                    { value: 'pixyll', label: 'Pixyll' },
                  ]}
                  onChange={(v) => setContentTheme(v as ContentTheme)}
                />
              </SettingRow>

              {/* Font Size */}
              <SettingRow label={t('settings.fontSize')}>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={12}
                    max={24}
                    step={1}
                    value={fontSize}
                    onChange={(e) => updateSetting('fontSize', Number(e.target.value))}
                    className="flex-1 accent-[var(--color-accent)]"
                  />
                  <span className="text-sm text-[var(--color-muted)] w-8 text-right">
                    {fontSize}
                  </span>
                </div>
              </SettingRow>
            </div>
          </section>

          {/* ── Editor ──────────────────────────────────── */}
          <section>
            <h3 className="text-sm font-medium text-[var(--color-foreground)] mb-3">
              {t('settings.editor')}
            </h3>
            <div className="space-y-3">
              {/* Auto Save */}
              <SettingRow label={t('settings.autoSave')}>
                <ToggleSwitch
                  checked={autoSave}
                  onChange={(v) => updateSetting('autoSave', v)}
                />
              </SettingRow>

              {/* Auto Save Interval */}
              {autoSave && (
                <SettingRow label={t('settings.autoSaveInterval')}>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={autoSaveInterval}
                    onChange={(e) => updateSetting('autoSaveInterval', Number(e.target.value))}
                    className="w-20 px-2 py-1 text-sm border border-[var(--color-border)] rounded bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:border-[var(--color-accent)]"
                  />
                </SettingRow>
              )}

              {/* Spell Check */}
              <SettingRow label={t('settings.spellCheck')}>
                <ToggleSwitch
                  checked={spellCheck}
                  onChange={(v) => updateSetting('spellCheck', v)}
                />
              </SettingRow>

              {/* Word Wrap */}
              <SettingRow label={t('settings.wordWrap')}>
                <ToggleSwitch
                  checked={wordWrap}
                  onChange={(v) => updateSetting('wordWrap', v)}
                />
              </SettingRow>

              {/* Show Line Numbers */}
              <SettingRow label={t('settings.showLineNumber')}>
                <ToggleSwitch
                  checked={showLineNumber}
                  onChange={(v) => updateSetting('showLineNumber', v)}
                />
              </SettingRow>
            </div>
          </section>

          {/* ── Language ────────────────────────────────── */}
          <section>
            <h3 className="text-sm font-medium text-[var(--color-foreground)] mb-3">
              {t('settings.language')}
            </h3>
            <SettingRow label={t('settings.language')}>
              <SegmentedControl
                value={locale}
                options={[
                  { value: 'system', label: 'System' },
                  { value: 'en', label: 'English' },
                  { value: 'zh-CN', label: '中文' },
                ]}
                onChange={handleLocaleChange}
              />
            </SettingRow>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--color-border)]">
          <button
            onClick={resetSettings}
            className="px-3 py-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-foreground)] transition-colors"
          >
            Reset to Defaults
          </button>
          <button
            onClick={toggleSettingsDialog}
            className="px-4 py-1.5 text-sm bg-[var(--color-accent)] text-white rounded hover:opacity-90 transition-opacity"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Helper components ────────────────────────────────────────────

/** A row with a label on the left and a control on the right. */
function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-[var(--color-foreground)]">{label}</span>
      {children}
    </div>
  );
}

/** A segmented control for selecting one of several options. */
function SegmentedControl({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex border border-[var(--color-border)] rounded overflow-hidden">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`px-3 py-1 text-xs transition-colors ${
            value === opt.value
              ? 'bg-[var(--color-accent)] text-white'
              : 'text-[var(--color-muted)] hover:bg-[var(--color-border)]'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

/** A toggle switch for boolean settings. */
function ToggleSwitch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-5 rounded-full transition-colors ${
        checked ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-border)]'
      }`}
      role="switch"
      aria-checked={checked}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}
