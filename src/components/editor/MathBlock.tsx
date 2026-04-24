import { useState, useRef, useEffect, useCallback } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export interface MathBlockProps {
  latex: string;
  isBlock?: boolean;
  onChange?: (latex: string) => void;
  readOnly?: boolean;
}

export function MathBlock({ latex, isBlock = false, onChange, readOnly = false }: MathBlockProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(latex);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setEditValue(latex);
  }, [latex]);

  const renderLatex = useCallback((tex: string, block: boolean): string => {
    try {
      const html = katex.renderToString(tex, {
        displayMode: block,
        throwOnError: true,
        strict: false,
      });
      setError(null);
      return html;
    } catch (e) {
      const err = e as Error;
      setError(err.message);
      return '';
    }
  }, []);

  const handleClick = () => {
    if (!readOnly) {
      setIsEditing(true);
    }
  };

  const handleBlur = () => {
    setIsEditing(false);
    if (editValue !== latex && onChange) {
      onChange(editValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setEditValue(latex);
      setIsEditing(false);
    } else if (e.key === 'Enter' && !isBlock) {
      handleBlur();
    }
  };

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const renderedHtml = renderLatex(editValue, isBlock);
  const hasContent = editValue.trim().length > 0;

  if (isEditing) {
    return (
      <div
        ref={containerRef}
        className={`math-editor ${isBlock ? 'math-block-editor' : 'math-inline-editor'}`}
      >
        <textarea
          ref={inputRef}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="math-input font-mono resize-none border border-primary rounded px-2 py-1 bg-background focus:outline-none focus:border-accent"
          placeholder={isBlock ? '$$...$$' : '$...$'}
          rows={isBlock ? 4 : 1}
        />
        {error && (
          <div className="math-error text-red-500 text-sm mt-1 bg-red-50 dark:bg-red-900/20 p-2 rounded">
            {error}
          </div>
        )}
      </div>
    );
  }

  if (!hasContent) {
    return (
      <div
        ref={containerRef}
        onClick={handleClick}
        className={`math-placeholder cursor-pointer ${isBlock ? 'text-center py-4' : 'inline'}`}
      >
        <span className="text-muted border border-dashed border-border px-2 py-1 rounded">
          {isBlock ? '+ Add block math' : '+ Add inline math'}
        </span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      className={`math-rendered ${isBlock ? 'math-block' : 'math-inline'} ${error ? 'math-has-error' : ''} ${!readOnly ? 'cursor-pointer hover:bg-accent/5 rounded' : ''}`}
      dangerouslySetInnerHTML={{ __html: renderedHtml || `<span class="text-red-500">${error}</span>` }}
    />
  );
}

export default MathBlock;
