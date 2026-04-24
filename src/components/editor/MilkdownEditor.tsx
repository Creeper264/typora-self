import { useRef, useEffect, forwardRef, useImperativeHandle, useCallback } from 'react';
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
  getterRef,
}: {
  initialValue: string;
  getterRef: React.MutableRefObject<(() => Editor | undefined) | null>;
}) {
  const { get } = useEditor(
    (root) => {
      return Editor.make()
        .config((ctx) => {
          ctx.set(rootCtx, root);
          ctx.set(defaultValueCtx, initialValue);
        })
        .use(commonmark)
        .use(gfm)
        .use(history)
        .use(clipboard)
        .use(listener);
    },
    [] // Empty deps - editor created once
  );

  // Keep the getter ref updated
  getterRef.current = get;

  return <Milkdown />;
}

export const MilkdownEditor = forwardRef<MilkdownEditorRef, MilkdownEditorProps>(
  ({ value, onChange, onFocus, onBlur, className }, ref) => {
    const getterRef = useRef<(() => Editor | undefined) | null>(null);
    // Track internal content to detect external changes
    const internalContentRef = useRef<string>(value);
    // Track if we're setting content programmatically
    const isSettingContentRef = useRef(false);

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
        isSettingContentRef.current = true;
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
          isSettingContentRef.current = false;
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
      // Skip if value matches internal content or we're setting it
      if (value === internalContentRef.current || isSettingContentRef.current) return;

      const editor = getterRef.current?.();
      if (!editor) return;

      isSettingContentRef.current = true;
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
        isSettingContentRef.current = false;
      }
    }, [value]);

    const handleChange = useCallback((markdown: string) => {
      internalContentRef.current = markdown;
      onChange?.(markdown);
    }, [onChange]);

    // Set up the listener after editor is created
    useEffect(() => {
      const editor = getterRef.current?.();
      if (!editor) return;

      try {
        const ctx = editor.ctx;
        ctx.get(listenerCtx).markdownUpdated((_, markdown) => {
          if (!isSettingContentRef.current) {
            internalContentRef.current = markdown;
            onChange?.(markdown);
          }
        });
      } catch {
        // Editor not ready yet
      }
    }, [onChange]);

    return (
      <div
        className={`milkdown-editor ${className || ''}`}
        onFocus={onFocus}
        onBlur={onBlur}
      >
        <MilkdownProvider>
          <EditorContent
            initialValue={value}
            getterRef={getterRef}
          />
        </MilkdownProvider>
      </div>
    );
  }
);

MilkdownEditor.displayName = 'MilkdownEditor';
