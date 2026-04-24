import { useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  X,
  ChevronDown,
  ChevronUp,
  CaseSensitive,
  WholeWord,
  Regex,
  Replace,
  ReplaceAll,
} from 'lucide-react';

interface FindReplaceBarProps {
  query: string;
  replaceQuery: string;
  isCaseSensitive: boolean;
  isWholeWord: boolean;
  isRegex: boolean;
  matchCount: number;
  currentMatchIndex: number;
  showReplace: boolean;
  onQueryChange: (query: string) => void;
  onReplaceQueryChange: (query: string) => void;
  onCaseSensitiveChange: (value: boolean) => void;
  onWholeWordChange: (value: boolean) => void;
  onRegexChange: (value: boolean) => void;
  onFindNext: () => void;
  onFindPrevious: () => void;
  onReplaceCurrent: () => void;
  onReplaceAll: () => void;
  onClose: () => void;
  onToggleReplace: () => void;
}

export function FindReplaceBar({
  query,
  replaceQuery,
  isCaseSensitive,
  isWholeWord,
  isRegex,
  matchCount,
  currentMatchIndex,
  showReplace,
  onQueryChange,
  onReplaceQueryChange,
  onCaseSensitiveChange,
  onWholeWordChange,
  onRegexChange,
  onFindNext,
  onFindPrevious,
  onReplaceCurrent,
  onReplaceAll,
  onClose,
  onToggleReplace,
}: FindReplaceBarProps) {
  const { t } = useTranslation();
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Auto-focus search input on mount
  useEffect(() => {
    searchInputRef.current?.focus();
    searchInputRef.current?.select();
  }, []);

  // Handle keyboard
  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (e.shiftKey) {
          onFindPrevious();
        } else {
          onFindNext();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    },
    [onFindNext, onFindPrevious, onClose]
  );

  const handleReplaceKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onReplaceCurrent();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    },
    [onReplaceCurrent, onClose]
  );

  // Match count display
  const matchDisplay =
    matchCount > 0
      ? `${currentMatchIndex + 1} ${t('search.of', 'of')} ${matchCount}`
      : query
        ? t('search.noResults', 'No results')
        : '';

  return (
    <div className="border-b border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 shadow-sm">
      {/* Search Row */}
      <div className="flex items-center gap-2">
        {/* Toggle Replace */}
        <button
          className="p-1 rounded hover:bg-[var(--color-border)] transition-colors"
          onClick={onToggleReplace}
          title={t('search.toggleReplace', 'Toggle Replace')}
        >
          <ChevronDown
            size={14}
            className={`text-[var(--color-muted)] transition-transform ${
              showReplace ? 'rotate-180' : ''
            }`}
          />
        </button>

        {/* Search Input */}
        <div className="flex-1 relative">
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder={t('search.find', 'Find')}
            className="w-full px-2 py-1 text-sm bg-[var(--color-background)] border border-[var(--color-border)] rounded focus:outline-none focus:border-[var(--color-accent)] text-[var(--color-foreground)]"
            spellCheck={false}
          />
          {matchDisplay && (
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-[var(--color-muted)] select-none">
              {matchDisplay}
            </span>
          )}
        </div>

        {/* Option Buttons */}
        <button
          className={`p-1 rounded transition-colors ${
            isCaseSensitive
              ? 'bg-[var(--color-accent)] bg-opacity-20 text-[var(--color-accent)]'
              : 'text-[var(--color-muted)] hover:bg-[var(--color-border)]'
          }`}
          onClick={() => onCaseSensitiveChange(!isCaseSensitive)}
          title={t('search.caseSensitive', 'Match Case')}
        >
          <CaseSensitive size={16} />
        </button>

        <button
          className={`p-1 rounded transition-colors ${
            isWholeWord
              ? 'bg-[var(--color-accent)] bg-opacity-20 text-[var(--color-accent)]'
              : 'text-[var(--color-muted)] hover:bg-[var(--color-border)]'
          }`}
          onClick={() => onWholeWordChange(!isWholeWord)}
          title={t('search.wholeWord', 'Match Whole Word')}
        >
          <WholeWord size={16} />
        </button>

        <button
          className={`p-1 rounded transition-colors ${
            isRegex
              ? 'bg-[var(--color-accent)] bg-opacity-20 text-[var(--color-accent)]'
              : 'text-[var(--color-muted)] hover:bg-[var(--color-border)]'
          }`}
          onClick={() => onRegexChange(!isRegex)}
          title={t('search.regex', 'Use Regular Expression')}
        >
          <Regex size={16} />
        </button>

        {/* Navigation */}
        <button
          className="p-1 rounded text-[var(--color-muted)] hover:bg-[var(--color-border)] transition-colors disabled:opacity-30"
          onClick={onFindPrevious}
          disabled={matchCount === 0}
          title={t('search.previous', 'Previous Match')}
        >
          <ChevronUp size={16} />
        </button>

        <button
          className="p-1 rounded text-[var(--color-muted)] hover:bg-[var(--color-border)] transition-colors disabled:opacity-30"
          onClick={onFindNext}
          disabled={matchCount === 0}
          title={t('search.next', 'Next Match')}
        >
          <ChevronDown size={16} />
        </button>

        {/* Close */}
        <button
          className="p-1 rounded text-[var(--color-muted)] hover:bg-[var(--color-border)] transition-colors"
          onClick={onClose}
          title={t('search.close', 'Close')}
        >
          <X size={16} />
        </button>
      </div>

      {/* Replace Row */}
      {showReplace && (
        <div className="flex items-center gap-2 mt-2">
          <div className="w-5" /> {/* Spacer for alignment */}

          {/* Replace Input */}
          <div className="flex-1">
            <input
              type="text"
              value={replaceQuery}
              onChange={(e) => onReplaceQueryChange(e.target.value)}
              onKeyDown={handleReplaceKeyDown}
              placeholder={t('search.replace', 'Replace')}
              className="w-full px-2 py-1 text-sm bg-[var(--color-background)] border border-[var(--color-border)] rounded focus:outline-none focus:border-[var(--color-accent)] text-[var(--color-foreground)]"
              spellCheck={false}
            />
          </div>

          {/* Replace Actions */}
          <button
            className="p-1 rounded text-[var(--color-muted)] hover:bg-[var(--color-border)] transition-colors disabled:opacity-30"
            onClick={onReplaceCurrent}
            disabled={matchCount === 0}
            title={t('search.replaceOne', 'Replace')}
          >
            <Replace size={16} />
          </button>

          <button
            className="p-1 rounded text-[var(--color-muted)] hover:bg-[var(--color-border)] transition-colors disabled:opacity-30"
            onClick={onReplaceAll}
            disabled={matchCount === 0}
            title={t('search.replaceAll', 'Replace All')}
          >
            <ReplaceAll size={16} />
          </button>

          <div className="w-5" /> {/* Spacer for alignment */}
          <div className="w-5" /> {/* Spacer for alignment */}
          <div className="w-5" /> {/* Spacer for alignment */}
        </div>
      )}
    </div>
  );
}
