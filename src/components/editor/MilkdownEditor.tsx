import { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { useEditor, Milkdown, MilkdownProvider } from '@milkdown/react';
import { Editor, rootCtx, defaultValueCtx, editorViewCtx, parserCtx } from '@milkdown/kit/core';
import { commonmark } from '@milkdown/kit/preset/commonmark';
import { gfm } from '@milkdown/kit/preset/gfm';
import { history } from '@milkdown/kit/plugin/history';
import { clipboard } from '@milkdown/kit/plugin/clipboard';
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener';
import { getMarkdown as getMarkdownUtil } from '@milkdown/kit/utils';

import '../../styles/editor.css';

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

// Inner component that uses useEditor - must be inside MilkdownProvider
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
        .use(commonmark)
        .use(gfm)
        .use(history)
        .use(clipboard)
        .use(listener);
      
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

  // Handle external value changes
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || loading) return;
    
    try {
      const currentMarkdown = getMarkdownUtil()(editor.ctx);
      if (currentMarkdown === value) return;
    } catch {
      // proceed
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

  if (loading) {
    return <div className="p-4 text-[var(--color-muted)]">Loading editor...</div>;
  }

  return <Milkdown />;
}

export const MilkdownEditor = forwardRef<MilkdownEditorRef, MilkdownEditorProps>(
  ({ value, onChange, onFocus, onBlur, className }, ref) => {
    const editorRef = useRef<Editor | null>(null);
    const isExternalUpdate = useRef(false);

    // Expose methods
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
          // ignore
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
