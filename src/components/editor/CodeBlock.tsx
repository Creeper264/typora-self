import { useState, useEffect, useCallback, useRef } from 'react';
import { Copy, Check, Code2, Hash } from 'lucide-react';
import { highlightCode, loadLanguage } from '../../lib/shiki-loader';

const POPULAR_LANGUAGES = [
  'javascript',
  'typescript',
  'python',
  'rust',
  'go',
  'java',
  'c',
  'cpp',
  'csharp',
  'ruby',
  'php',
  'swift',
  'kotlin',
  'bash',
  'json',
  'yaml',
  'markdown',
  'html',
  'css',
  'sql',
  'dockerfile',
  'toml',
];

function getDisplayName(lang: string): string {
  const displayNames: Record<string, string> = {
    'ba': 'Bash',
    'js': 'JavaScript',
    'ts': 'TypeScript',
    'py': 'Python',
    'rb': 'Ruby',
    'go': 'Go',
    'rs': 'Rust',
    'kt': 'Kotlin',
    'csharp': 'C#',
    'cs': 'C#',
    'cpp': 'C++',
    'dockerfile': 'Dockerfile',
    'md': 'Markdown',
    'sh': 'Shell',
    'shell': 'Shell',
    'zsh': 'Zsh',
  };
  return displayNames[lang.toLowerCase()] || lang.charAt(0).toUpperCase() + lang.slice(1);
}

export interface CodeBlockProps {
  code: string;
  language?: string;
  onChange?: (code: string) => void;
  onLanguageChange?: (lang: string) => void;
  readOnly?: boolean;
  showLineNumbers?: boolean;
  isDark?: boolean;
}

export function CodeBlock({
  code,
  language = 'text',
  onLanguageChange,
  readOnly = false,
  showLineNumbers: initialShowLineNumbers = true,
  isDark = false,
}: CodeBlockProps) {
  const [highlightedHtml, setHighlightedHtml] = useState<string>('');
  const [showLineNumbers, setShowLineNumbers] = useState(initialShowLineNumbers);
  const [copied, setCopied] = useState(false);
  const [showLangDropdown, setShowLangDropdown] = useState(false);
  const [langFilter, setLangFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const highlight = useCallback(async (sourceCode: string, lang: string) => {
    if (!sourceCode) {
      setHighlightedHtml('');
      return;
    }

    setIsLoading(true);
    try {
      await loadLanguage(lang);
      const html = await highlightCode(sourceCode, lang, isDark ? 'dark' : 'light');
      setHighlightedHtml(html);
    } catch (error) {
      console.error('Highlight error:', error);
      setHighlightedHtml(`<pre><code>${escapeHtml(sourceCode)}</code></pre>`);
    } finally {
      setIsLoading(false);
    }
  }, [isDark]);

  useEffect(() => {
    highlight(code, language);
  }, [code, language, highlight]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowLangDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleLanguageSelect = (lang: string) => {
    onLanguageChange?.(lang);
    setShowLangDropdown(false);
    setLangFilter('');
  };

  const filteredLanguages = POPULAR_LANGUAGES.filter((lang) =>
    lang.toLowerCase().includes(langFilter.toLowerCase())
  );

  const lines = code.split('\n');
  const lineCount = lines.length;

  return (
    <div className="code-block-wrapper relative rounded-lg overflow-hidden border border-border bg-[var(--editor-gutter-bg)]">
      <div className="code-block-header flex items-center justify-between px-4 py-2 border-b border-border bg-[var(--color-background)]">
        <div className="flex items-center gap-2" ref={dropdownRef}>
          <Code2 className="w-4 h-4 text-muted" />
          <div className="relative">
            <button
              onClick={() => !readOnly && setShowLangDropdown(!showLangDropdown)}
              className={`flex items-center gap-1 px-2 py-1 rounded text-sm ${!readOnly ? 'hover:bg-accent/10 cursor-pointer' : 'cursor-default'}`}
            >
              <span>{getDisplayName(language)}</span>
              {!readOnly && (
                <span className="text-xs text-muted">▼</span>
              )}
            </button>
            {showLangDropdown && (
              <div className="absolute top-full left-0 mt-1 bg-background border border-border rounded-lg shadow-lg z-50 min-w-[200px] max-h-[300px] overflow-y-auto">
                <input
                  type="text"
                  value={langFilter}
                  onChange={(e) => setLangFilter(e.target.value)}
                  placeholder="Filter..."
                  className="w-full px-3 py-2 text-sm border-b border-border focus:outline-none bg-background"
                  autoFocus
                />
                <div className="py-1">
                  {filteredLanguages.map((lang) => (
                    <button
                      key={lang}
                      onClick={() => handleLanguageSelect(lang)}
                      className={`w-full text-left px-3 py-1.5 text-sm hover:bg-accent/10 ${lang === language ? 'bg-accent/5 text-accent' : ''}`}
                    >
                      {getDisplayName(lang)}
                    </button>
                  ))}
                  {filteredLanguages.length === 0 && (
                    <div className="px-3 py-2 text-sm text-muted">No languages found</div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowLineNumbers(!showLineNumbers)}
            className={`p-1.5 rounded hover:bg-accent/10 ${showLineNumbers ? 'text-accent' : 'text-muted'}`}
            title="Toggle line numbers"
          >
            <Hash className="w-4 h-4" />
          </button>
          <button
            onClick={handleCopy}
            className="p-1.5 rounded hover:bg-accent/10 text-muted hover:text-foreground"
            title="Copy code"
          >
            {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="code-block-content overflow-x-auto">
        {isLoading ? (
          <div className="px-4 py-3 text-sm text-muted">Loading syntax highlighting...</div>
        ) : highlightedHtml ? (
          <div className={`code-highlight-wrapper ${showLineNumbers ? 'with-line-numbers' : ''}`}>
            {showLineNumbers && (
              <div className="line-numbers py-4 pr-3 pl-4 text-right select-none text-[var(--editor-line-number)] font-mono text-sm border-r border-border bg-[var(--editor-gutter-bg)]/50">
                {Array.from({ length: lineCount }, (_, i) => (
                  <div key={i + 1} className="leading-relaxed">
                    {i + 1}
                  </div>
                ))}
              </div>
            )}
            <div
              className="code-highlight py-4 px-4 font-mono text-sm leading-relaxed"
              dangerouslySetInnerHTML={{ __html: highlightedHtml }}
            />
          </div>
        ) : (
          <div className="px-4 py-3 text-sm text-muted">No code</div>
        )}
      </div>

      <style>{`
        .code-highlight-wrapper {
          display: flex;
        }
        .code-highlight-wrapper.with-line-numbers .line-numbers {
          min-width: 50px;
        }
        .code-highlight-wrapper .code-highlight pre {
          margin: 0;
          padding: 0;
          background: transparent !important;
        }
        .code-highlight-wrapper .code-highlight code {
          font-family: 'JetBrains Mono', 'Fira Code', Consolas, monospace;
        }
      `}</style>
    </div>
  );
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export default CodeBlock;
