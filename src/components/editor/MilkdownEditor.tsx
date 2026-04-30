import { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { useEditor, Milkdown, MilkdownProvider } from '@milkdown/react';
import { Editor, rootCtx, defaultValueCtx, editorViewCtx, parserCtx } from '@milkdown/kit/core';
import { commonmark } from '@milkdown/kit/preset/commonmark';
import { gfm } from '@milkdown/kit/preset/gfm';
import { history } from '@milkdown/kit/plugin/history';
import { clipboard } from '@milkdown/kit/plugin/clipboard';
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener';
import { getMarkdown as getMarkdownUtil } from '@milkdown/kit/utils';
import { math } from '@milkdown/plugin-math';
import { codeBlockComponent } from '@milkdown/components/code-block';
import { imageBlockComponent } from '@milkdown/components/image-block';
import { tableBlock } from '@milkdown/components/table-block';

import '../../styles/editor.css';
import 'katex/dist/katex.min.css';

export interface MilkdownEditorProps {
  value: string;
  onChange?: (markdown: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  className?: string;
}

export interface MilkdownEditorRef {
  getMarkdown: () => string;
  setMarkdown: (markdown: string) => void;
  focus: () => void;
}

/**
 * Inner component that initializes the Milkdown editor.
 * Must be rendered inside <MilkdownProvider> because it calls useEditor().
 *
 * Rich content plugins integrated:
 * - math: KaTeX rendering for $...$ and $$...$$
 * - codeBlockComponent: Syntax-highlighted code blocks with language picker
 * - imageBlockComponent: Image blocks with caption support
 * - tableBlockComponent: Enhanced table editing
 */
function MilkdownEditorInner({
  value,
  onChange,
  editorRef,
  isExternalUpdate,
}: {
  value: string;
  onChange?: (markdown: string) => void;
  editorRef: React.MutableRefObject<Editor | null>;
  isExternalUpdate: React.MutableRefObject<boolean>;
}) {
  const onChangeRef = useRef(onChange);
  
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const { get, loading } = useEditor(
    (root) => {
      const editor = Editor.make()
        .config((ctx) => {
          ctx.set(rootCtx, root);
          ctx.set(defaultValueCtx, value);

          ctx.get(listenerCtx).markdownUpdated((_, markdown) => {
            if (!isExternalUpdate.current) {
              onChangeRef.current?.(markdown);
            }
          });
        })
        // Core presets
        .use(commonmark)
        .use(gfm)
        // Plugins
        .use(history)
        .use(clipboard)
        .use(listener)
        // Rich content: math formulas ($...$ and $$...$$)
        .use(math)
        // Rich content: code blocks with language picker & copy button
        .use(codeBlockComponent)
        // Rich content: image blocks with caption
        .use(imageBlockComponent)
        // Rich content: enhanced table editing
        .use(tableBlock);
      
      return editor;
    },
    [] // Only create once
  );

  // Store editor reference when loaded
  useEffect(() => {
    if (!loading) {
      const editor = get();
      if (editor) {
        editorRef.current = editor;
      }
    }
  }, [loading, get]);

  // Handle external value changes (e.g., when switching tabs)
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || loading) return;
    
    try {
      const currentMarkdown = getMarkdownUtil()(editor.ctx);
      if (currentMarkdown === value) return;
    } catch {
      // Editor not ready yet, proceed with update
    }

    isExternalUpdate.current = true;
    try {
      const ctx = editor.ctx;
      const view = ctx.get(editorViewCtx);
      const parser = ctx.get(parserCtx);
      const doc = parser(value);
      if (doc) {
        const state = view.state;
        view.dispatch(
          state.tr.replaceWith(0, state.doc.content.size, doc.content)
        );
      }
    } catch (e) {
      console.error('Failed to update content:', e);
    } finally {
      setTimeout(() => {
        isExternalUpdate.current = false;
      }, 50);
    }
  }, [value, loading]);

  return (
    <>
      <Milkdown />
      {loading && <div className="milkdown-loading">Loading editor...</div>}
    </>
  );
}

/**
 * MilkdownEditor - WYSIWYG Markdown editor component.
 *
 * Wraps Milkdown/ProseMirror with React and exposes imperative methods
 * via ref: getMarkdown(), setMarkdown(), focus().
 *
 * Rich content support:
 * - Math formulas via KaTeX (inline $...$ and block $$...$$)
 * - Code blocks with syntax highlighting and language picker
 * - Image blocks with caption editing
 * - Table editing with enhanced UI
 */
export const MilkdownEditor = forwardRef<MilkdownEditorRef, MilkdownEditorProps>(
  ({ value, onChange, onFocus, onBlur, className }, ref) => {
    const editorRef = useRef<Editor | null>(null);
    const isExternalUpdate = useRef(false);

    // Expose imperative methods to parent components
    useImperativeHandle(ref, () => ({
      getMarkdown: () => {
        const editor = editorRef.current;
        if (!editor) return value;
        try {
          return getMarkdownUtil()(editor.ctx);
        } catch {
          return value;
        }
      },
      setMarkdown: (markdown: string) => {
        const editor = editorRef.current;
        if (!editor) return;
        
        isExternalUpdate.current = true;
        try {
          const ctx = editor.ctx;
          const view = ctx.get(editorViewCtx);
          const parser = ctx.get(parserCtx);
          const doc = parser(markdown);
          if (doc) {
            const state = view.state;
            view.dispatch(
              state.tr.replaceWith(0, state.doc.content.size, doc.content)
            );
          }
        } catch (e) {
          console.error('Failed to set markdown:', e);
        } finally {
          setTimeout(() => {
            isExternalUpdate.current = false;
          }, 50);
        }
      },
      focus: () => {
        const editor = editorRef.current;
        if (!editor) return;
        try {
          const view = editor.ctx.get(editorViewCtx);
          view.focus();
        } catch {
          // Editor not ready, ignore
        }
      },
    }));

    return (
      <div
        className={`milkdown-editor ${className || ''}`}
        onFocus={onFocus}
        onBlur={onBlur}
      >
        <MilkdownProvider>
          <MilkdownEditorInner
            value={value}
            onChange={onChange}
            editorRef={editorRef}
            isExternalUpdate={isExternalUpdate}
          />
        </MilkdownProvider>
      </div>
    );
  }
);

MilkdownEditor.displayName = 'MilkdownEditor';
