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

function EditorContent({
  initialValue,
  onChangeRef,
  getterRef,
}: {
  initialValue: string;
  onChangeRef: React.MutableRefObject<((markdown: string) => void) | undefined>;
  getterRef: React.MutableRefObject<(() => Editor | undefined) | null>;
}) {
  const { get } = useEditor(
    (root) => {
      return Editor.make()
        .config((ctx) => {
          ctx.set(rootCtx, root);
          ctx.set(defaultValueCtx, initialValue);

          ctx.get(listenerCtx).markdownUpdated((_, markdown) => {
            onChangeRef.current?.(markdown);
          });
        })
        .use(commonmark)
        .use(gfm)
        .use(history)
        .use(clipboard)
        .use(listener);
    },
    [] // Empty deps - editor created once
  );

  getterRef.current = get;

  return <Milkdown />;
}

export const MilkdownEditor = forwardRef<MilkdownEditorRef, MilkdownEditorProps>(
  ({ value, onChange, onFocus, onBlur, className }, ref) => {
    const getterRef = useRef<(() => Editor | undefined) | null>(null);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    // Track internal content to detect external changes
    const internalContentRef = useRef<string>(value);
    const isSettingContent = useRef(false);

    useImperativeHandle(ref, () => ({
      getMarkdown: () => {
        const editor = getterRef.current?.();
        if (!editor) return '';
        try {
          return getMarkdownUtil()(editor.ctx);
        } catch {
          return '';
        }
      },
      setMarkdown: (markdown: string) => {
        const editor = getterRef.current?.();
        if (!editor) return;
        isSettingContent.current = true;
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
          internalContentRef.current = markdown;
        } catch (e) {
          console.error('Failed to set markdown:', e);
        } finally {
          isSettingContent.current = false;
        }
      },
      focus: () => {
        const editor = getterRef.current?.();
        if (!editor) return;
        try {
          const view = editor.ctx.get(editorViewCtx);
          view.focus();
        } catch {
          // ignore
        }
      },
    }));

    // Handle external value changes (e.g., tab switch)
    useEffect(() => {
      if (value === internalContentRef.current || isSettingContent.current) return;

      const editor = getterRef.current?.();
      if (!editor) return;

      isSettingContent.current = true;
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
        internalContentRef.current = value;
      } catch (e) {
        console.error('Failed to update markdown from external change:', e);
      } finally {
        isSettingContent.current = false;
      }
    }, [value]);

    return (
      <div
        className={`milkdown-editor ${className || ''}`}
        onFocus={onFocus}
        onBlur={onBlur}
      >
        <MilkdownProvider>
          <EditorContent
            initialValue={value}
            onChangeRef={onChangeRef}
            getterRef={getterRef}
          />
        </MilkdownProvider>
      </div>
    );
  }
);

MilkdownEditor.displayName = 'MilkdownEditor';
