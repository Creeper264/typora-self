import { describe, it, expect } from 'vitest';
import { generateHtml } from '../export-html';

describe('export-html', () => {
  describe('generateHtml', () => {
    it('should generate valid HTML document', () => {
      const html = generateHtml({ content: '# Hello', theme: 'github' });
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('<html');
      expect(html).toContain('</html>');
    });

    it('should include the title', () => {
      const html = generateHtml({
        content: '# Test',
        theme: 'github',
        title: 'My Document',
      });
      expect(html).toContain('<title>My Document</title>');
    });

    it('should use default title when not provided', () => {
      const html = generateHtml({ content: '# Test', theme: 'github' });
      expect(html).toContain('<title>Exported Document</title>');
    });

    it('should convert headings to HTML', () => {
      const html = generateHtml({ content: '# Title\n## Section', theme: 'github' });
      expect(html).toContain('<h1>Title</h1>');
      expect(html).toContain('<h2>Section</h2>');
    });

    it('should convert bold and italic', () => {
      const html = generateHtml({ content: '**bold** and *italic*', theme: 'github' });
      expect(html).toContain('<strong>bold</strong>');
      expect(html).toContain('<em>italic</em>');
    });

    it('should convert links', () => {
      const html = generateHtml({ content: '[link](https://example.com)', theme: 'github' });
      expect(html).toContain('<a href="https://example.com">link</a>');
    });

    it('should convert images', () => {
      const html = generateHtml({ content: '![alt](image.png)', theme: 'github' });
      expect(html).toContain('<img src="image.png" alt="alt">');
    });

    it('should convert code blocks', () => {
      const html = generateHtml({ content: '```js\nconsole.log("hi")\n```', theme: 'github' });
      expect(html).toContain('<pre><code');
      expect(html).toContain('console.log');
    });

    it('should detect mermaid content and include script', () => {
      const html = generateHtml({
        content: '```mermaid\ngraph TD\n    A-->B\n```',
        theme: 'github',
      });
      expect(html).toContain('mermaid');
      expect(html).toContain('mermaid.min.js');
    });

    it('should not include mermaid script when not needed', () => {
      const html = generateHtml({ content: '# Hello', theme: 'github' });
      expect(html).not.toContain('mermaid.min.js');
    });

    it('should apply github theme CSS', () => {
      const html = generateHtml({ content: '# Test', theme: 'github' });
      expect(html).toContain('BlinkMacSystemFont');
    });

    it('should apply newsprint theme CSS', () => {
      const html = generateHtml({ content: '# Test', theme: 'newsprint' });
      expect(html).toContain('EB Garamond');
    });

    it('should apply pixyll theme CSS', () => {
      const html = generateHtml({ content: '# Test', theme: 'pixyll' });
      expect(html).toContain('Inter');
    });

    it('should handle empty content', () => {
      const html = generateHtml({ content: '', theme: 'github' });
      expect(html).toContain('<!DOCTYPE html>');
    });

    it('should convert blockquotes', () => {
      const html = generateHtml({ content: '> quote', theme: 'github' });
      expect(html).toContain('<blockquote>');
    });

    it('should convert strikethrough', () => {
      const html = generateHtml({ content: '~~deleted~~', theme: 'github' });
      expect(html).toContain('<del>deleted</del>');
    });

    it('should convert horizontal rules', () => {
      const html = generateHtml({ content: '---', theme: 'github' });
      expect(html).toContain('<hr>');
    });
  });
});
