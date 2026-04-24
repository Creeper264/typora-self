import { create } from 'zustand';

interface Command {
  id: string;
  label: string;
  labelZh?: string;
  shortcut?: string;
  category: string;
  action: () => void;
}

interface CommandStore {
  commands: Command[];
  registerCommand: (command: Command) => void;
  unregisterCommand: (id: string) => void;
  executeCommand: (id: string) => void;
  getCommandsByCategory: (category: string) => Command[];
}

export const useCommandStore = create<CommandStore>((set, get) => ({
  commands: [],

  registerCommand: (command) => {
    set((state) => ({
      commands: [...state.commands.filter((c) => c.id !== command.id), command],
    }));
  },

  unregisterCommand: (id) => {
    set((state) => ({
      commands: state.commands.filter((c) => c.id !== id),
    }));
  },

  executeCommand: (id) => {
    const command = get().commands.find((c) => c.id === id);
    if (command) {
      command.action();
    }
  },

  getCommandsByCategory: (category) => {
    return get().commands.filter((c) => c.category === category);
  },
}));
