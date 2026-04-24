import { useState, useCallback, useMemo, useEffect } from 'react';
import type { SearchResult, SearchState } from '../types/editor';

interface UseSearchOptions {
  content: string;
  onReplace?: (newContent: string) => void;
}

interface UseSearchReturn extends SearchState {
  results: SearchResult[];
  setQuery: (query: string) => void;
  setReplaceQuery: (query: string) => void;
  setCaseSensitive: (value: boolean) => void;
  setWholeWord: (value: boolean) => void;
  setRegex: (value: boolean) => void;
  findNext: () => void;
  findPrevious: () => void;
  replaceCurrent: () => void;
  replaceAll: () => void;
  reset: () => void;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildSearchRegex(
  query: string,
  caseSensitive: boolean,
  wholeWord: boolean,
  isRegex: boolean
): RegExp | null {
  if (!query) return null;

  try {
    let pattern = isRegex ? query : escapeRegex(query);
    if (wholeWord) {
      pattern = `\\b${pattern}\\b`;
    }
    const flags = caseSensitive ? 'g' : 'gi';
    return new RegExp(pattern, flags);
  } catch {
    return null;
  }
}

function performSearch(content: string, regex: RegExp | null): SearchResult[] {
  if (!regex) return [];

  const results: SearchResult[] = [];
  let match: RegExpExecArray | null;

  // Reset lastIndex for global regex
  regex.lastIndex = 0;

  while ((match = regex.exec(content)) !== null) {
    if (match[0].length === 0) {
      regex.lastIndex++;
      continue;
    }

    // Calculate line number
    const beforeMatch = content.substring(0, match.index);
    const line = (beforeMatch.match(/\n/g) || []).length + 1;

    results.push({
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
      line,
    });

    // Safety: limit results to prevent infinite loops
    if (results.length > 10000) break;
  }

  return results;
}

export function useSearch({ content, onReplace }: UseSearchOptions): UseSearchReturn {
  const [query, setQueryState] = useState('');
  const [replaceQuery, setReplaceQueryState] = useState('');
  const [isCaseSensitive, setCaseSensitiveState] = useState(false);
  const [isWholeWord, setWholeWordState] = useState(false);
  const [isRegex, setRegexState] = useState(false);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);

  // Build regex and perform search
  const regex = useMemo(
    () => buildSearchRegex(query, isCaseSensitive, isWholeWord, isRegex),
    [query, isCaseSensitive, isWholeWord, isRegex]
  );

  const results = useMemo(() => performSearch(content, regex), [content, regex]);

  const matchCount = results.length;

  // Reset current match index when results change
  useEffect(() => {
    if (currentMatchIndex >= matchCount) {
      setCurrentMatchIndex(matchCount > 0 ? 0 : 0);
    }
  }, [matchCount, currentMatchIndex]);

  const setQuery = useCallback((q: string) => {
    setQueryState(q);
    setCurrentMatchIndex(0);
  }, []);

  const setCaseSensitive = useCallback((v: boolean) => {
    setCaseSensitiveState(v);
    setCurrentMatchIndex(0);
  }, []);

  const setWholeWord = useCallback((v: boolean) => {
    setWholeWordState(v);
    setCurrentMatchIndex(0);
  }, []);

  const setRegex = useCallback((v: boolean) => {
    setRegexState(v);
    setCurrentMatchIndex(0);
  }, []);

  const findNext = useCallback(() => {
    if (matchCount === 0) return;
    setCurrentMatchIndex((prev) => (prev + 1) % matchCount);
  }, [matchCount]);

  const findPrevious = useCallback(() => {
    if (matchCount === 0) return;
    setCurrentMatchIndex((prev) => (prev - 1 + matchCount) % matchCount);
  }, [matchCount]);

  const replaceCurrent = useCallback(() => {
    if (results.length === 0 || !onReplace) return;
    const match = results[currentMatchIndex];
    if (!match) return;

    const newContent =
      content.substring(0, match.start) + replaceQuery + content.substring(match.end);
    onReplace(newContent);
  }, [content, results, currentMatchIndex, replaceQuery, onReplace]);

  const replaceAll = useCallback(() => {
    if (results.length === 0 || !onReplace) return;

    // Build replacement from end to start to preserve positions
    let newContent = content;
    for (let i = results.length - 1; i >= 0; i--) {
      const match = results[i];
      newContent =
        newContent.substring(0, match.start) + replaceQuery + newContent.substring(match.end);
    }
    onReplace(newContent);
  }, [content, results, replaceQuery, onReplace]);

  const reset = useCallback(() => {
    setQueryState('');
    setReplaceQueryState('');
    setCaseSensitiveState(false);
    setWholeWordState(false);
    setRegexState(false);
    setCurrentMatchIndex(0);
  }, []);

  // Dispatch search results for highlighting
  useEffect(() => {
    if (results.length > 0) {
      const current = results[currentMatchIndex] || null;
      window.dispatchEvent(
        new CustomEvent('search-results-change', {
          detail: {
            results: results.map((r) => ({ start: r.start, end: r.end })),
            currentIndex: currentMatchIndex,
            currentResult: current ? { start: current.start, end: current.end } : null,
          },
        })
      );
    } else {
      window.dispatchEvent(
        new CustomEvent('search-results-change', {
          detail: { results: [], currentIndex: -1, currentResult: null },
        })
      );
    }
  }, [results, currentMatchIndex]);

  return {
    query,
    replaceQuery,
    isCaseSensitive,
    isWholeWord,
    isRegex,
    matchCount,
    currentMatchIndex,
    results,
    setQuery,
    setReplaceQuery: setReplaceQueryState,
    setCaseSensitive,
    setWholeWord,
    setRegex,
    findNext,
    findPrevious,
    replaceCurrent,
    replaceAll,
    reset,
  };
}
