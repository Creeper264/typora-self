import type { Highlighter, LanguageInput, ThemeInput } from 'shiki';

let highlighterPromise: Promise<Highlighter> | null = null;

const commonLanguages = [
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
  'xml',
];

export async function getHighlighter(): Promise<Highlighter> {
  if (highlighterPromise) {
    return highlighterPromise;
  }

  highlighterPromise = import('shiki').then(async ({ createHighlighter }) => {
    const highlighter = await createHighlighter({
      themes: ['github-light', 'github-dark'],
      langs: commonLanguages,
    });
    return highlighter;
  });

  return highlighterPromise;
}

export async function loadLanguage(lang: string): Promise<void> {
  const highlighter = await getHighlighter();
  
  if (!highlighter.getLoadedLanguages().includes(lang)) {
    try {
      await highlighter.loadLanguage(lang as unknown as LanguageInput);
    } catch {
      console.warn(`Failed to load language: ${lang}`);
    }
  }
}

export async function loadTheme(theme: string): Promise<void> {
  const highlighter = await getHighlighter();
  
  if (!highlighter.getLoadedThemes().includes(theme)) {
    try {
      await highlighter.loadTheme(theme as ThemeInput);
    } catch {
      console.warn(`Failed to load theme: ${theme}`);
    }
  }
}

export async function highlightCode(
  code: string,
  lang: string,
  theme: 'light' | 'dark' = 'light'
): Promise<string> {
  try {
    const highlighter = await getHighlighter();
    await loadLanguage(lang);
    
    const themeName = theme === 'dark' ? 'github-dark' : 'github-light';
    
    return highlighter.codeToHtml(code, {
      lang: lang || 'text',
      theme: themeName,
    });
  } catch (error) {
    console.error('Shiki highlight error:', error);
    return `<pre><code>${escapeHtml(code)}</code></pre>`;
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function highlighterLoaded(): boolean {
  return highlighterPromise !== null;
}
