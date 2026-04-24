import type { ContentTheme } from '../types/settings';

/**
 * Trigger the browser's print dialog for PDF export.
 * This uses the window.print() API approach for v1.
 * The print.css stylesheet will handle proper formatting.
 */
export async function exportPdf(): Promise<void> {
  // Add a print class to the body to activate print-specific styles
  document.body.classList.add('printing');

  // Wait for layout to settle
  await new Promise((resolve) => requestAnimationFrame(resolve));

  try {
    window.print();
  } finally {
    // Remove print class after dialog closes
    document.body.classList.remove('printing');
  }
}

/**
 * Get the content theme class currently applied to the editor.
 */
function getActiveContentTheme(): ContentTheme {
  const editor = document.querySelector('.milkdown-editor');
  if (!editor) return 'github';

  const themes: ContentTheme[] = ['github', 'newsprint', 'pixyll'];
  for (const theme of themes) {
    if (editor.classList.contains(`${theme}-theme`)) {
      return theme;
    }
  }
  return 'github';
}

/**
 * Prepare the page for printing by ensuring the editor content
 * is properly formatted for the print view.
 */
export function preparePrintContent(): void {
  const theme = getActiveContentTheme();
  document.body.setAttribute('data-content-theme', theme);
}

/**
 * Export to PDF by triggering print.
 * This is a convenience function that prepares content and triggers the print dialog.
 */
export async function exportToPdf(): Promise<void> {
  preparePrintContent();
  await exportPdf();
}
