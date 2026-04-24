import { useRef, useCallback, forwardRef, useImperativeHandle } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { languages } from '@codemirror/language-data';
import { EditorView, lineNumbers, highlightActiveLine, highlightActiveLineGutter } from '@codemirror/view';
import { defaultHighlightStyle, syntaxHighlighting } from '@codemirror/language';
import type { Extension } from '@codemirror/state';

export interface SourceModeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onCursorChange?: (line: number, column: number) => void;
  isDark?: boolean;
  showLineNumber?: boolean;
  className?: string;
}

export interface SourceModeEditorRef {
  getValue: () => string;
  setValue: (value: string) => void;
  focus: () => void;
  getSelection: () => { from: number; to: number; text: string };
  setSelection: (from: number, to: number) => void;
  getCursor: () => { line: number; column: number };
  setCursor: (line: number, column: number) => void;
}

export const SourceModeEditor = forwardRef<SourceModeEditorRef, SourceModeEditorProps>(
  ({ value, onChange, onFocus, onBlur, onCursorChange, isDark = false, showLineNumber = true, className }, ref) => {
    const editorRef = useRef<EditorView | null>(null);

    // Cursor change handler
    const handleCursorChange = useCallback(() => {
      if (!editorRef.current || !onCursorChange) return;
      const { state } = editorRef.current;
      const pos = state.selection.main.head;
      const line = state.doc.lineAt(pos);
      onCursorChange(line.number, pos - line.from + 1);
    }, [onCursorChange]);

    // Expose methods via ref
    useImperativeHandle(ref, () => ({
      getValue: () => {
        if (!editorRef.current) return '';
        return editorRef.current.state.doc.toString();
      },
      setValue: (newValue: string) => {
        if (!editorRef.current) return;
        const { state, dispatch } = editorRef.current;
        dispatch(state.update({
          changes: { from: 0, to: state.doc.length, insert: newValue }
        }));
      },
      focus: () => {
        editorRef.current?.focus();
      },
      getSelection: () => {
        if (!editorRef.current) return { from: 0, to: 0, text: '' };
        const { state } = editorRef.current;
        const { from, to } = state.selection.main;
        return {
          from,
          to,
          text: state.doc.sliceString(from, to),
        };
      },
      setSelection: (from: number, to: number) => {
        if (!editorRef.current) return;
        const { state, dispatch } = editorRef.current;
        dispatch(state.update({
          selection: { anchor: from, head: to },
          scrollIntoView: true,
        }));
      },
      getCursor: () => {
        if (!editorRef.current) return { line: 1, column: 1 };
        const { state } = editorRef.current;
        const pos = state.selection.main.head;
        const line = state.doc.lineAt(pos);
        return {
          line: line.number,
          column: pos - line.from + 1,
        };
      },
      setCursor: (line: number, column: number) => {
        if (!editorRef.current) return;
        const { state, dispatch } = editorRef.current;
        const targetLine = state.doc.line(line);
        const pos = targetLine.from + column - 1;
        dispatch(state.update({
          selection: { anchor: pos },
          scrollIntoView: true,
        }));
      },
    }));

    // Build extensions
    const extensions: Extension[] = [
      markdown({ base: markdownLanguage, codeLanguages: languages }),
      syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
      highlightActiveLine(),
      highlightActiveLineGutter(),
      EditorView.lineWrapping,
      EditorView.updateListener.of((update) => {
        if (update.selectionSet) {
          handleCursorChange();
        }
      }),
    ];

    if (showLineNumber) {
      extensions.push(lineNumbers());
    }

    // Custom theme
    const editorTheme = EditorView.theme({
      '&': {
        height: '100%',
        fontSize: '14px',
      },
      '.cm-scroller': {
        fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
        overflow: 'auto',
      },
      '.cm-content': {
        padding: '20px 40px',
        caretColor: 'var(--editor-cursor)',
      },
      '.cm-line': {
        padding: '0 4px',
        lineHeight: '1.6',
      },
      '.cm-gutters': {
        backgroundColor: 'var(--editor-gutter-bg)',
        border: 'none',
        paddingRight: '8px',
      },
      '.cm-lineNumbers .cm-gutterElement': {
        color: 'var(--editor-line-number)',
        padding: '0 8px',
        minWidth: '40px',
      },
    });

    extensions.push(editorTheme);

    return (
      <div className={`source-mode-editor h-full w-full ${className || ''}`}>
        <CodeMirror
          value={value}
          height="100%"
          extensions={extensions}
          theme={isDark ? 'dark' : 'light'}
          onChange={(val) => onChange?.(val)}
          onFocus={onFocus}
          onBlur={onBlur}
          onCreateEditor={(view) => {
            editorRef.current = view;
          }}
          basicSetup={{
            lineNumbers: showLineNumber,
            highlightActiveLineGutter: true,
            highlightSelectionMatches: true,
            foldGutter: true,
            dropCursor: true,
            allowMultipleSelections: true,
            indentOnInput: true,
            bracketMatching: true,
            closeBrackets: true,
            autocompletion: true,
            rectangularSelection: true,
            crosshairCursor: true,
            highlightActiveLine: true,
            history: true,
          }}
        />
      </div>
    );
  }
);

SourceModeEditor.displayName = 'SourceModeEditor';
