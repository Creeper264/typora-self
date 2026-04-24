import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { useEditor, Milkdown, MilkdownProvider } from '@milkdown/react';
import { Editor, rootCtx, defaultValueCtx, editorViewCtx, parserCtx } from '@milkdown/kit/core';
import { commonmark } from '@milkdown/kit/preset/commonmark';
import { gfm } from '@milkdown/kit/preset/gfm';
import { history } from '@milkdown/kit/plugin/history';
import { clipboard } from '@milkdown/kit/plugin/clipboard';
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener';
import { getMarkdown } from '@milkdown/kit/utils';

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

function InnerEditor({
  value,
  onChange,
  editorRef
}: {
  value: string;
  onChange?: (markdown: string) => void;
  editorRef: React.MutableRefObject<Editor | null>;
}) {
  const onChangeRef = useRef(onChange);
  const isInternalChange = useRef(false);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEditor((root) => {
    const editor = Editor.make()
      .config((ctx) => {
        ctx.set(rootCtx, root);
        ctx.set(defaultValueCtx, value);

        ctx.get(listenerCtx).markdownUpdated((_, markdown) => {
          isInternalChange.current = true;
          onChangeRef.current?.(markdown);
          isInternalChange.current = false;
        });
      })
      .use(commonmark)
      .use(gfm)
      .use(history)
      .use(clipboard)
      .use(listener);
    
    editor.create();
    editorRef.current = editor;
    
    return editor;
  }, []);

  return <Milkdown />;
}

export const MilkdownEditor = forwardRef<MilkdownEditorRef, MilkdownEditorProps>(
  ({ value, onChange, onFocus, onBlur, className }, ref) => {
    const editorRef = useRef<Editor | null>(null);

    useImperativeHandle(ref, () => ({
      getMarkdown: () => {
        if (!editorRef.current) return '';
        try {
          return getMarkdown()(editorRef.current.ctx);
        } catch {
          return '';
        }
      },
      setMarkdown: (markdown: string) => {
        if (!editorRef.current) return;
        try {
          const ctx = editorRef.current.ctx;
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
        }
      },
      focus: () => {
        if (!editorRef.current) return;
        try {
          const view = editorRef.current.ctx.get(editorViewCtx);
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
          <InnerEditor value={value} onChange={onChange} editorRef={editorRef} />
        </MilkdownProvider>
      </div>
    );
  }
);

MilkdownEditor.displayName = 'MilkdownEditor';
