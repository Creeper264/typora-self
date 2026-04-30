/**
 * Utility functions for parsing and composing YAML frontmatter in Markdown.
 */

/**
 * Parse YAML frontmatter from a markdown string.
 * Returns the frontmatter content and the body, or null if no frontmatter found.
 */
export function parseFrontmatter(markdown: string): { frontmatter: string; content: string } | null {
  const match = markdown.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) {
    return null;
  }
  return {
    frontmatter: match[1],
    content: match[2],
  };
}

/**
 * Compose a markdown string with YAML frontmatter prepended.
 * Returns just the content if frontmatter is empty.
 */
export function composeFrontmatter(frontmatter: string, content: string): string {
  if (!frontmatter.trim()) {
    return content;
  }
  return `---\n${frontmatter}\n---\n${content}`;
}
