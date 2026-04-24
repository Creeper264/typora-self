/**
 * Command Registry Utilities
 *
 * Provides a centralized way to register commands with shortcuts.
 * This is used by other modules to add their own commands.
 */

import { useCommandStore } from '../stores/commandStore';

export interface CommandRegistration {
  id: string;
  label: string;
  labelZh?: string;
  shortcut?: string;
  category?: string;
  action: () => void;
}

/**
 * Register a single command.
 */
export function registerCommand(cmd: CommandRegistration): void {
  useCommandStore.getState().registerCommand({
    id: cmd.id,
    label: cmd.label,
    labelZh: cmd.labelZh,
    shortcut: cmd.shortcut,
    category: cmd.category || 'General',
    action: cmd.action,
  });
}

/**
 * Register multiple commands at once.
 */
export function registerCommands(commands: CommandRegistration[]): void {
  for (const cmd of commands) {
    registerCommand(cmd);
  }
}

/**
 * Unregister a command by ID.
 */
export function unregisterCommand(id: string): void {
  useCommandStore.getState().unregisterCommand(id);
}

/**
 * Execute a command by ID.
 */
export function executeCommand(id: string): void {
  useCommandStore.getState().executeCommand(id);
}

/**
 * Get all registered commands.
 */
export function getAllCommands() {
  return useCommandStore.getState().commands;
}

/**
 * Get commands in a specific category.
 */
export function getCommandsByCategory(category: string) {
  return useCommandStore.getState().getCommandsByCategory(category);
}
