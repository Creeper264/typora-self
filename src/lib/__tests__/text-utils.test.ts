import { describe, it, expect } from 'vitest';
import {
  countWords,
  countCharacters,
  countLines,
  getLineAndColumn,
  extractHeadings,
  detectLineEnding,
  normalizeLineEndings,
  stripYamlFrontmatter,
  addYamlFrontmatter,
} from '../text-utils';

describe('text-utils', () => {
  describe('countWords', () => {
    it('should count English words', () => {
      expect(countWords('Hello World')).toBe(2);
    });

    it('should count Chinese characters as individual words', () => {
      expect(countWords('你好世界')).toBe(4);
    });

    it('should handle mixed Chinese and English', () => {
      // Chinese chars counted individually (2) + English words (2) = 4
      expect(countWords('Hello 你好 World')).toBe(4);
    });

    it('should handle empty string', () => {
      expect(countWords('')).toBe(0);
    });

    it('should handle whitespace-only string', () => {
      expect(countWords('   ')).toBe(0);
    });

    it('should handle multiple spaces between words', () => {
      expect(countWords('Hello   World')).toBe(2);
    });
  });

  describe('countCharacters', () => {
    it('should count characters including spaces', () => {
      expect(countCharacters('Hello World')).toBe(11);
    });

    it('should handle empty string', () => {
      expect(countCharacters('')).toBe(0);
    });

    it('should count Chinese characters', () => {
      expect(countCharacters('你好')).toBe(2);
    });
  });

  describe('countLines', () => {
    it('should count lines', () => {
      expect(countLines('line1\nline2\nline3')).toBe(3);
    });

    it('should count single line', () => {
      expect(countLines('single line')).toBe(1);
    });

    it('should handle empty string', () => {
      expect(countLines('')).toBe(1);
    });
  });

  describe('getLineAndColumn', () => {
    it('should return line 1, column 1 for offset 0', () => {
      const result = getLineAndColumn('hello\nworld', 0);
      expect(result.line).toBe(1);
      expect(result.column).toBe(1);
    });

    it('should return correct position within first line', () => {
      const result = getLineAndColumn('hello\nworld', 3);
      expect(result.line).toBe(1);
      expect(result.column).toBe(4);
    });

    it('should return correct position on second line', () => {
      const result = getLineAndColumn('hello\nworld', 7);
      expect(result.line).toBe(2);
      expect(result.column).toBe(2);
    });
  });

  describe('extractHeadings', () => {
    it('should extract h1 headings', () => {
      const headings = extractHeadings('# Title');
      expect(headings).toHaveLength(1);
      expect(headings[0].level).toBe(1);
      expect(headings[0].text).toBe('Title');
    });

    it('should extract multiple headings', () => {
      const text = '# Title\n\n## Section 1\n\n### Subsection\n\n## Section 2';
      const headings = extractHeadings(text);
      expect(headings).toHaveLength(4);
      expect(headings[0].level).toBe(1);
      expect(headings[1].level).toBe(2);
      expect(headings[2].level).toBe(3);
      expect(headings[3].level).toBe(2);
    });

    it('should not extract non-heading lines', () => {
      const text = '# Title\nThis is not a heading\n## Section';
      const headings = extractHeadings(text);
      expect(headings).toHaveLength(2);
    });

    it('should handle empty text', () => {
      expect(extractHeadings('')).toHaveLength(0);
    });

    it('should track position correctly', () => {
      const text = '# First\n\n## Second';
      const headings = extractHeadings(text);
      expect(headings[0].position).toBe(0);
      expect(headings[1].position).toBe(9); // '# First\n' = 8 chars + 1 for newline
    });
  });

  describe('detectLineEnding', () => {
    it('should detect LF', () => {
      expect(detectLineEnding('hello\nworld')).toBe('lf');
    });

    it('should detect CRLF', () => {
      expect(detectLineEnding('hello\r\nworld')).toBe('crlf');
    });

    it('should detect CR', () => {
      expect(detectLineEnding('hello\rworld')).toBe('cr');
    });
  });

  describe('normalizeLineEndings', () => {
    it('should normalize CRLF to LF', () => {
      expect(normalizeLineEndings('hello\r\nworld', 'lf')).toBe('hello\nworld');
    });

    it('should normalize CR to LF', () => {
      expect(normalizeLineEndings('hello\rworld', 'lf')).toBe('hello\nworld');
    });

    it('should convert LF to CRLF', () => {
      expect(normalizeLineEndings('hello\nworld', 'crlf')).toBe('hello\r\nworld');
    });
  });

  describe('stripYamlFrontmatter', () => {
    it('should extract frontmatter and content', () => {
      const text = '---\ntitle: Test\ndate: 2024-01-01\n---\n# Hello';
      const result = stripYamlFrontmatter(text);
      expect(result.frontmatter).toBe('title: Test\ndate: 2024-01-01');
      expect(result.content).toBe('# Hello');
    });

    it('should return null frontmatter when not present', () => {
      const result = stripYamlFrontmatter('# Hello');
      expect(result.frontmatter).toBeNull();
      expect(result.content).toBe('# Hello');
    });
  });

  describe('addYamlFrontmatter', () => {
    it('should add frontmatter to content', () => {
      const result = addYamlFrontmatter('# Hello', { title: 'Test', date: '2024-01-01' });
      expect(result).toContain('---');
      expect(result).toContain('title: Test');
      expect(result).toContain('date: 2024-01-01');
      expect(result).toContain('# Hello');
    });
  });
});
