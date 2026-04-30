// Rich content components for standalone use outside the Milkdown editor.
// The Milkdown editor uses built-in plugins for rich content:
// - @milkdown/plugin-math for math formulas
// - @milkdown/components/code-block for code blocks
// - @milkdown/components/image-block for image blocks
// - @milkdown/components/table-block for tables

export { MathBlock, type MathBlockProps } from './MathBlock';
export { MermaidBlock, type MermaidBlockProps } from './MermaidBlock';
export { CodeBlock, type CodeBlockProps } from './CodeBlock';
export { ImageBlock, type ImageBlockProps } from './ImageBlock';
export { FrontmatterBlock, type FrontmatterBlockProps, type FrontmatterData } from './FrontmatterBlock';
export { parseFrontmatter, composeFrontmatter } from '../../lib/frontmatter-utils';
