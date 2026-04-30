import { describe, it, expect, beforeEach } from 'vitest';
import { useCommandStore } from '../commandStore';

describe('commandStore', () => {
  beforeEach(() => {
    useCommandStore.setState({ commands: [] });
  });

  describe('registerCommand', () => {
    it('should register a new command', () => {
      useCommandStore.getState().registerCommand({
        id: 'test-cmd',
        label: 'Test Command',
        category: 'General',
        action: () => {},
      });

      expect(useCommandStore.getState().commands).toHaveLength(1);
      expect(useCommandStore.getState().commands[0].id).toBe('test-cmd');
    });

    it('should replace command with same id', () => {
      const action1 = () => {};
      const action2 = () => {};

      useCommandStore.getState().registerCommand({
        id: 'test-cmd',
        label: 'Original',
        category: 'General',
        action: action1,
      });
      useCommandStore.getState().registerCommand({
        id: 'test-cmd',
        label: 'Updated',
        category: 'General',
        action: action2,
      });

      expect(useCommandStore.getState().commands).toHaveLength(1);
      expect(useCommandStore.getState().commands[0].label).toBe('Updated');
    });
  });

  describe('unregisterCommand', () => {
    it('should remove a command by id', () => {
      useCommandStore.getState().registerCommand({
        id: 'test-cmd',
        label: 'Test',
        category: 'General',
        action: () => {},
      });
      useCommandStore.getState().unregisterCommand('test-cmd');

      expect(useCommandStore.getState().commands).toHaveLength(0);
    });

    it('should not affect other commands', () => {
      useCommandStore.getState().registerCommand({
        id: 'cmd1',
        label: 'Cmd 1',
        category: 'General',
        action: () => {},
      });
      useCommandStore.getState().registerCommand({
        id: 'cmd2',
        label: 'Cmd 2',
        category: 'General',
        action: () => {},
      });
      useCommandStore.getState().unregisterCommand('cmd1');

      expect(useCommandStore.getState().commands).toHaveLength(1);
      expect(useCommandStore.getState().commands[0].id).toBe('cmd2');
    });
  });

  describe('executeCommand', () => {
    it('should execute the command action', () => {
      let executed = false;
      useCommandStore.getState().registerCommand({
        id: 'test-cmd',
        label: 'Test',
        category: 'General',
        action: () => { executed = true; },
      });
      useCommandStore.getState().executeCommand('test-cmd');

      expect(executed).toBe(true);
    });

    it('should not throw for unknown command', () => {
      expect(() => {
        useCommandStore.getState().executeCommand('nonexistent');
      }).not.toThrow();
    });
  });

  describe('getCommandsByCategory', () => {
    it('should return commands in the specified category', () => {
      useCommandStore.getState().registerCommand({
        id: 'file-cmd',
        label: 'File Cmd',
        category: 'File',
        action: () => {},
      });
      useCommandStore.getState().registerCommand({
        id: 'edit-cmd',
        label: 'Edit Cmd',
        category: 'Edit',
        action: () => {},
      });

      const fileCmds = useCommandStore.getState().getCommandsByCategory('File');
      expect(fileCmds).toHaveLength(1);
      expect(fileCmds[0].id).toBe('file-cmd');
    });
  });
});
