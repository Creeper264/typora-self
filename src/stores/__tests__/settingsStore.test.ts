import { describe, it, expect, beforeEach } from 'vitest';
import { useSettingsStore } from '../settingsStore';
import { defaultSettings } from '../../types/settings';

describe('settingsStore', () => {
  beforeEach(() => {
    useSettingsStore.setState(defaultSettings);
  });

  describe('initial state', () => {
    it('should have correct default values', () => {
      const state = useSettingsStore.getState();
      expect(state.appTheme).toBe('system');
      expect(state.contentTheme).toBe('github');
      expect(state.fontSize).toBe(16);
      expect(state.autoSave).toBe(true);
      expect(state.autoSaveInterval).toBe(5);
      expect(state.spellCheck).toBe(true);
      expect(state.wordWrap).toBe(true);
      expect(state.showLineNumber).toBe(true);
      expect(state.locale).toBe('system');
    });
  });

  describe('updateSetting', () => {
    it('should update a single setting', () => {
      useSettingsStore.getState().updateSetting('fontSize', 20);
      expect(useSettingsStore.getState().fontSize).toBe(20);
    });

    it('should update autoSave', () => {
      useSettingsStore.getState().updateSetting('autoSave', false);
      expect(useSettingsStore.getState().autoSave).toBe(false);
    });

    it('should update spellCheck', () => {
      useSettingsStore.getState().updateSetting('spellCheck', false);
      expect(useSettingsStore.getState().spellCheck).toBe(false);
    });
  });

  describe('setAppTheme', () => {
    it('should set app theme', () => {
      useSettingsStore.getState().setAppTheme('dark');
      expect(useSettingsStore.getState().appTheme).toBe('dark');
    });

    it('should set app theme to light', () => {
      useSettingsStore.getState().setAppTheme('light');
      expect(useSettingsStore.getState().appTheme).toBe('light');
    });
  });

  describe('setContentTheme', () => {
    it('should set content theme', () => {
      useSettingsStore.getState().setContentTheme('newsprint');
      expect(useSettingsStore.getState().contentTheme).toBe('newsprint');
    });
  });

  describe('resetSettings', () => {
    it('should reset all settings to defaults', () => {
      useSettingsStore.setState({
        fontSize: 24,
        appTheme: 'dark',
        autoSave: false,
      });

      useSettingsStore.getState().resetSettings();
      const state = useSettingsStore.getState();

      expect(state.fontSize).toBe(defaultSettings.fontSize);
      expect(state.appTheme).toBe(defaultSettings.appTheme);
      expect(state.autoSave).toBe(defaultSettings.autoSave);
    });
  });
});
