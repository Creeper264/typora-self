import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useCommandStore } from '../../stores/commandStore';
import { useUIStore } from '../../stores/uiStore';

// Fuzzy match for command search
function fuzzyMatch(query: string, text: string): { matches: boolean; score: number } {
  const q = query.toLowerCase();
  const t = text.toLowerCase();

  const idx = t.indexOf(q);
  if (idx >= 0) {
    return { matches: true, score: 1000 - idx };
  }

  let qi = 0;
  let score = 0;
  let lastMatchIdx = -1;

  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      score += lastMatchIdx === ti - 1 ? 10 : 1;
      if (ti === 0 || t[ti - 1] === ' ' || t[ti - 1] === '-' || t[ti - 1] === '_') {
        score += 5;
      }
      lastMatchIdx = ti;
      qi++;
    }
  }

  return { matches: qi === q.length, score };
}

export function CommandPalette() {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const commands = useCommandStore((s) => s.commands);
  const executeCommand = useCommandStore((s) => s.executeCommand);
  const toggleCommandPalette = useUIStore((s) => s.toggleCommandPalette);

  // Group and sort commands by category
  const categorized = useMemo(() => {
    const categories = new Map<string, typeof commands>();
    for (const cmd of commands) {
      const cat = cmd.category || 'General';
      if (!categories.has(cat)) categories.set(cat, []);
      categories.get(cat)!.push(cmd);
    }
    // Sort categories alphabetically
    return new Map([...categories.entries()].sort(([a], [b]) => a.localeCompare(b)));
  }, [commands]);

  // Filter commands by fuzzy search
  const filteredCommands = useMemo(() => {
    if (!query.trim()) {
      // Return all commands in category order
      const all: typeof commands = [];
      for (const [, cmds] of categorized) {
        all.push(...cmds);
      }
      return all;
    }

    const scored = commands
      .map((cmd) => {
        const label = i18n.language.startsWith('zh') && cmd.labelZh ? cmd.labelZh : cmd.label;
        const { matches, score } = fuzzyMatch(query, label + ' ' + cmd.id + ' ' + cmd.category);
        return { cmd, matches, score };
      })
      .filter((s) => s.matches)
      .sort((a, b) => b.score - a.score)
      .map((s) => s.cmd);

    return scored;
  }, [query, commands, categorized, i18n.language]);

  // Reset selection when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Auto-focus on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Scroll selected item into view
  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl) return;
    const selected = listEl.children[selectedIndex] as HTMLElement;
    if (selected) {
      selected.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  const executeAndClose = useCallback(
    (index: number) => {
      const cmd = filteredCommands[index];
      if (cmd) {
        toggleCommandPalette();
        // Defer execution so the overlay closes first
        setTimeout(() => executeCommand(cmd.id), 0);
      }
    },
    [filteredCommands, toggleCommandPalette, executeCommand]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) => Math.min(prev + 1, filteredCommands.length - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) => Math.max(prev - 1, 0));
          break;
        case 'Enter':
          e.preventDefault();
          executeAndClose(selectedIndex);
          break;
        case 'Escape':
          e.preventDefault();
          toggleCommandPalette();
          break;
      }
    },
    [filteredCommands, selectedIndex, executeAndClose, toggleCommandPalette]
  );

  // Group filtered commands by category for display
  const groupedFiltered = useMemo(() => {
    const groups: { category: string; commands: typeof filteredCommands }[] = [];
    const catMap = new Map<string, typeof filteredCommands>();

    for (const cmd of filteredCommands) {
      const cat = cmd.category || 'General';
      if (!catMap.has(cat)) catMap.set(cat, []);
      catMap.get(cat)!.push(cmd);
    }

    // Maintain category order from categorized map
    for (const [cat] of categorized) {
      const cmds = catMap.get(cat);
      if (cmds && cmds.length > 0) {
        groups.push({ category: cat, commands: cmds });
      }
    }

    // Add any remaining categories not in the original order
    for (const [cat, cmds] of catMap) {
      if (!groups.find((g) => g.category === cat)) {
        groups.push({ category: cat, commands: cmds });
      }
    }

    return groups;
  }, [filteredCommands, categorized]);

  // Compute the absolute index of the first item in each group
  let runningIndex = 0;
  const groupStartIndices: number[] = [];
  for (const group of groupedFiltered) {
    groupStartIndices.push(runningIndex);
    runningIndex += group.commands.length;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]"
      onClick={(e) => {
        if (e.target === e.currentTarget) toggleCommandPalette();
      }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30" />

      {/* Modal */}
      <div className="relative w-[560px] max-h-[400px] bg-[var(--color-background)] border border-[var(--color-border)] rounded-lg shadow-2xl flex flex-col overflow-hidden">
        {/* Search Input */}
        <div className="flex items-center px-3 py-2 border-b border-[var(--color-border)]">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('commandPalette.placeholder', 'Type a command...')}
            className="flex-1 bg-transparent text-sm text-[var(--color-foreground)] placeholder:text-[var(--color-muted)] focus:outline-none"
            spellCheck={false}
          />
        </div>

        {/* Command List */}
        <div ref={listRef} className="overflow-y-auto flex-1 py-1">
          {filteredCommands.length === 0 ? (
            <div className="flex items-center justify-center py-8 text-sm text-[var(--color-muted)]">
              {query
                ? t('commandPalette.noResults', 'No matching commands')
                : t('commandPalette.empty', 'No commands registered')}
            </div>
          ) : (
            groupedFiltered.map((group, gi) => (
              <div key={group.category}>
                {/* Category header */}
                <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted)] select-none">
                  {group.category}
                </div>
                {group.commands.map((cmd, ci) => {
                  const absoluteIndex = groupStartIndices[gi] + ci;
                  const isSelected = absoluteIndex === selectedIndex;
                  const label =
                    i18n.language.startsWith('zh') && cmd.labelZh ? cmd.labelZh : cmd.label;

                  return (
                    <div
                      key={cmd.id}
                      className={`flex items-center justify-between px-3 py-1.5 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[var(--color-accent)] bg-opacity-20'
                          : 'hover:bg-[var(--color-border)]'
                      }`}
                      onClick={() => executeAndClose(absoluteIndex)}
                      onMouseEnter={() => setSelectedIndex(absoluteIndex)}
                    >
                      <span className="text-sm text-[var(--color-foreground)]">{label}</span>
                      {cmd.shortcut && (
                        <kbd className="text-[10px] px-1.5 py-0.5 border border-[var(--color-border)] rounded text-[var(--color-muted)] font-mono">
                          {cmd.shortcut}
                        </kbd>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-3 py-1.5 border-t border-[var(--color-border)] text-[10px] text-[var(--color-muted)] flex items-center gap-3">
          <span>
            <kbd className="px-1 border border-[var(--color-border)] rounded text-[9px]">↑↓</kbd>{' '}
            {t('commandPalette.navigate', 'navigate')}
          </span>
          <span>
            <kbd className="px-1 border border-[var(--color-border)] rounded text-[9px]">Enter</kbd>{' '}
            {t('commandPalette.execute', 'execute')}
          </span>
          <span>
            <kbd className="px-1 border border-[var(--color-border)] rounded text-[9px]">Esc</kbd>{' '}
            {t('commandPalette.close', 'close')}
          </span>
        </div>
      </div>
    </div>
  );
}
