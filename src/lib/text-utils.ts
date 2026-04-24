/**
 * Utility functions for text processing
 */

export function countWords(text: string): number {
  // Handle Chinese and English text
  const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const englishWords = text
    .replace(/[\u4e00-\u9fa5]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
  return chineseChars + englishWords;
}

export function countCharacters(text: string): number {
  return text.length;
}

export function countLines(text: string): number {
  return text.split('\n').length;
}

export function getLineAndColumn(text: string, offset: number): { line: number; column: number } {
  const lines = text.substring(0, offset).split('\n');
  return {
    line: lines.length,
    column: lines[lines.length - 1].length + 1,
  };
}

export function extractHeadings(text: string): HeadingItem[] {
  const headings: HeadingItem[] = [];
  const lines = text.split('\n');
  let position = 0;

  for (const line of lines) {
    const match = line.match(/^(#{1,6})\s+(.+)$/);
    if (match) {
      headings.push({
        id: `heading-${headings.length}`,
        level: match[1].length,
        text: match[2].trim(),
        position,
      });
    }
    position += line.length + 1; // +1 for newline
  }

  return headings;
}

export function detectLineEnding(text: string): 'lf' | 'crlf' | 'cr' {
  if (text.includes('\r\n')) return 'crlf';
  if (text.includes('\r')) return 'cr';
  return 'lf';
}

export function normalizeLineEndings(text: string, ending: 'lf' | 'crlf' = 'lf'): string {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (ending === 'crlf') {
    return normalized.replace(/\n/g, '\r\n');
  }
  return normalized;
}

export function stripYamlFrontmatter(text: string): { frontmatter: string | null; content: string } {
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (match) {
    return {
      frontmatter: match[1],
      content: match[2],
    };
  }
  return {
    frontmatter: null,
    content: text,
  };
}

export function addYamlFrontmatter(content: string, frontmatter: Record<string, unknown>): string {
  const yaml = Object.entries(frontmatter)
    .map(([key, value]) => `${key}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
    .join('\n');
  return `---\n${yaml}\n---\n${content}`;
}

interface HeadingItem {
  id: string;
  level: number;
  text: string;
  position: number;
}
