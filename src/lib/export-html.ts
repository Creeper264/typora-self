import { invoke } from '@tauri-apps/api/core';
import type { ContentTheme } from '../types/settings';

interface ExportHtmlOptions {
  content: string;
  theme: ContentTheme;
  embedImages?: boolean;
  title?: string;
}

const THEME_CSS: Record<ContentTheme, string> = {
  github: `
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  max-width: 980px;
  margin: 0 auto;
  padding: 45px;
  color: #24292f;
  line-height: 1.6;
}
h1 { font-weight: 600; padding-bottom: 0.3em; font-size: 2em; border-bottom: 1px solid #d0d7de; }
h2 { font-weight: 600; padding-bottom: 0.3em; font-size: 1.5em; border-bottom: 1px solid #d0d7de; }
h3 { font-weight: 600; font-size: 1.25em; }
h4 { font-weight: 600; font-size: 1em; }
h5, h6 { font-weight: 600; font-size: 0.875em; color: #57606a; }
code { background-color: rgba(175,184,193,0.2); border-radius: 6px; font-size: 0.85em; padding: 0.2em 0.4em; font-family: 'JetBrains Mono', Consolas, monospace; }
pre { background-color: #f6f8fa; border-radius: 6px; font-size: 0.85em; line-height: 1.45; overflow: auto; padding: 16px; }
pre code { background: none; padding: 0; }
blockquote { border-left: 0.25em solid #d0d7de; color: #57606a; margin: 1em 0; padding: 0.5em 1em; }
table { border-collapse: collapse; display: block; max-width: 100%; overflow: auto; }
th, td { border: 1px solid #d0d7de; padding: 10px 14px; }
th { background-color: #f6f8fa; font-weight: 600; }
tr:nth-child(2n) { background-color: #f6f8fa; }
img { max-width: 100%; border-radius: 6px; }
hr { background-color: #d0d7de; border: 0; height: 0.25em; margin: 24px 0; }
a { color: #0969da; text-decoration: none; }
a:hover { text-decoration: underline; }
`,

  newsprint: `
body {
  font-family: 'EB Garamond', Georgia, 'Times New Roman', serif;
  max-width: 780px;
  margin: 0 auto;
  padding: 40px 60px;
  color: #333333;
  background: #faf9f7;
  line-height: 1.85;
}
h1 { font-family: 'Playfair Display', Georgia, serif; font-weight: 700; font-size: 2.5em; border-bottom: 2px solid #cccccc; padding-bottom: 0.3em; letter-spacing: -0.02em; }
h2 { font-family: 'Playfair Display', Georgia, serif; font-weight: 600; font-size: 1.8em; border-bottom: 1px solid #cccccc; padding-bottom: 0.25em; letter-spacing: -0.01em; }
h3 { font-weight: 600; font-size: 1.4em; }
h4, h5, h6 { font-weight: 600; font-size: 1.15em; color: #666666; }
p { text-align: justify; hyphens: auto; }
code { font-family: 'JetBrains Mono', Courier, monospace; font-size: 0.88em; background: #f5f4f2; padding: 0.15em 0.35em; border-radius: 3px; border: 1px solid #cccccc; }
pre { font-family: 'JetBrains Mono', Courier, monospace; font-size: 14px; line-height: 1.6; background: #f5f4f2; padding: 16px 20px; border-radius: 4px; border: 1px solid #cccccc; overflow-x: auto; margin: 1.5em 0; }
pre code { background: none; padding: 0; border: none; }
blockquote { font-style: italic; border-left: 3px solid #cccccc; margin: 1.5em 0; padding: 0.5em 1.5em; color: #666666; background: rgba(0,0,0,0.02); }
table { width: 100%; border-collapse: collapse; margin: 1.5em 0; }
th, td { border: 1px solid #cccccc; padding: 10px 14px; text-align: left; }
th { font-weight: 700; background: #f5f4f2; }
tr:nth-child(even) { background: rgba(0,0,0,0.02); }
img { max-width: 100%; display: block; margin: 1.5em auto; border: 1px solid #cccccc; padding: 8px; background: white; }
hr { border: none; height: 1px; background: linear-gradient(to right, transparent, #cccccc 20%, #cccccc 80%, transparent); margin: 2.5em 0; }
a { color: #0d7377; text-decoration: underline; }
`,

  pixyll: `
body {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  max-width: 800px;
  margin: 0 auto;
  padding: 40px 60px;
  color: #2c2c2c;
  background: #ffffff;
  font-weight: 300;
  line-height: 1.9;
}
h1 { font-weight: 700; font-size: 2em; margin-top: 2em; letter-spacing: -0.03em; line-height: 1.2; }
h2 { font-weight: 600; font-size: 1.5em; letter-spacing: -0.02em; line-height: 1.3; }
h3 { font-weight: 600; font-size: 1.25em; line-height: 1.4; }
h4 { font-weight: 600; font-size: 1.1em; }
h5, h6 { font-weight: 600; font-size: 1em; color: #7a7a7a; }
code { font-family: 'JetBrains Mono', Consolas, monospace; font-size: 0.88em; background: #f8f8f8; padding: 0.2em 0.4em; border-radius: 4px; }
pre { font-family: 'JetBrains Mono', Consolas, monospace; font-size: 14px; line-height: 1.65; background: #f8f8f8; padding: 20px 24px; border-radius: 6px; overflow-x: auto; border: 1px solid #e8e8e8; }
pre code { background: none; padding: 0; border: none; }
blockquote { border-left: 3px solid #e8e8e8; color: #7a7a7a; margin: 1.5em 0; padding: 0.5em 1.25em; font-style: normal; font-size: 0.97em; }
table { width: 100%; border-collapse: collapse; margin: 1.5em 0; font-size: 0.95em; }
th, td { border-bottom: 1px solid #e8e8e8; padding: 10px 14px; text-align: left; }
th { font-weight: 600; border-bottom: 2px solid #e8e8e8; }
tr:hover { background: #f8f8f8; }
img { max-width: 100%; display: block; margin: 1.5em auto; border-radius: 4px; }
hr { border: none; height: 1px; background: #e8e8e8; margin: 2.5em 0; }
a { color: #4a90d9; text-decoration: none; border-bottom: 1px solid transparent; }
a:hover { border-bottom-color: #4a90d9; }
`,
};

const KATEX_CSS_URL = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css';

const RESET_CSS = `
html { -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
body { margin: 0; padding: 0; }
* { box-sizing: border-box; }
`;

function hasMathContent(markdown: string): boolean {
  return /\$[^$]+\$|\$\$[^$]+\$\$|\\\(.*\\\)|\\\[.*\\\]/.test(markdown);
}

function hasMermaidContent(markdown: string): boolean {
  return /```mermaid/.test(markdown);
}

/**
 * Convert markdown to basic HTML using simple regex-based conversion.
 * This is a lightweight converter for export purposes.
 * For production rendering, the Milkdown editor is used.
 */
function markdownToBasicHtml(markdown: string): string {
  let html = markdown;

  // Escape HTML entities in code blocks first
  const codeBlocks: string[] = [];
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_match, lang, code) => {
    const escaped = code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const langClass = lang ? ` class="language-${lang}"` : '';
    const placeholder = `__CODEBLOCK_${codeBlocks.length}__`;

    // Check for mermaid
    if (lang === 'mermaid') {
      codeBlocks.push(`<div class="mermaid">${escaped}</div>`);
    } else {
      codeBlocks.push(`<pre><code${langClass}>${escaped}</code></pre>`);
    }
    return placeholder;
  });

  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Headings
  html = html.replace(/^######\s+(.+)$/gm, '<h6>$1</h6>');
  html = html.replace(/^#####\s+(.+)$/gm, '<h5>$1</h5>');
  html = html.replace(/^####\s+(.+)$/gm, '<h4>$1</h4>');
  html = html.replace(/^###\s+(.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^##\s+(.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^#\s+(.+)$/gm, '<h1>$1</h1>');

  // Horizontal rule
  html = html.replace(/^---+$/gm, '<hr>');

  // Bold and italic
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // Strikethrough
  html = html.replace(/~~(.+?)~~/g, '<del>$1</del>');

  // Images (must come before links to avoid being consumed by link regex)
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">');

  // Links (use negative lookbehind to avoid matching image syntax)
  html = html.replace(/(?<!!)\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

  // Blockquotes
  html = html.replace(/^>\s+(.+)$/gm, '<blockquote><p>$1</p></blockquote>');

  // Unordered lists
  html = html.replace(/^[-*+]\s+(.+)$/gm, '<li>$1</li>');
  html = html.replace(/((?:<li>.*<\/li>\n?)+)/g, '<ul>$1</ul>');

  // Ordered lists
  html = html.replace(/^\d+\.\s+(.+)$/gm, '<li>$1</li>');

  // Paragraphs - wrap remaining text blocks
  html = html.replace(/^(?!<[hublop]|__CODEBLOCK)(.+)$/gm, '<p>$1</p>');

  // Restore code blocks
  codeBlocks.forEach((block, i) => {
    html = html.replace(`__CODEBLOCK_${i}__`, block);
  });

  // Clean up empty paragraphs
  html = html.replace(/<p>\s*<\/p>/g, '');

  return html;
}

/**
 * Generate standalone HTML from markdown content.
 */
export function generateHtml(options: ExportHtmlOptions): string {
  const { content, theme, title = 'Exported Document' } = options;

  const bodyHtml = markdownToBasicHtml(content);
  const themeCss = THEME_CSS[theme] || THEME_CSS.github;
  const needsKaTeX = hasMathContent(content);
  const needsMermaid = hasMermaidContent(content);

  let katexLink = '';
  if (needsKaTeX) {
    katexLink = `<link rel="stylesheet" href="${KATEX_CSS_URL}">`;
  }

  let mermaidScript = '';
  if (needsMermaid) {
    mermaidScript = `<script src="https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js"></script>
<script>mermaid.initialize({startOnLoad:true});</script>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">
  ${katexLink}
  <style>
${RESET_CSS}
${themeCss}
  </style>
</head>
<body>
${bodyHtml}
${mermaidScript}
</body>
</html>`;
}

/**
 * Export markdown to HTML using the Rust backend.
 */
export async function exportToHtml(content: string, theme: ContentTheme): Promise<string> {
  return invoke<string>('export_html', { content, theme });
}

/**
 * Save HTML content to a file using the Rust backend.
 */
export async function saveHtmlFile(html: string, path: string): Promise<void> {
  return invoke('save_html_file', { html, path });
}

/**
 * Export and save markdown as HTML file.
 */
export async function exportAndSaveHtml(
  content: string,
  theme: ContentTheme,
  path: string
): Promise<void> {
  const html = generateHtml({ content, theme });
  await saveHtmlFile(html, path);
}
