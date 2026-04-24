import { useState, useRef, useEffect, useCallback } from 'react';

let mermaidPromise: Promise<typeof import('mermaid').default> | null = null;

async function getMermaid() {
  if (mermaidPromise) {
    return mermaidPromise;
  }
  mermaidPromise = import('mermaid').then((m) => {
    m.default.initialize({
      startOnLoad: false,
      theme: 'default',
      securityLevel: 'loose',
    });
    return m.default;
  });
  return mermaidPromise;
}

export interface MermaidBlockProps {
  code: string;
  onChange?: (code: string) => void;
  readOnly?: boolean;
}

export function MermaidBlock({ code, onChange, readOnly = false }: MermaidBlockProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(code);
  const [renderedSvg, setRenderedSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const renderIdRef = useRef(0);

  useEffect(() => {
    setEditValue(code);
  }, [code]);

  const renderDiagram = useCallback(async (mermaidCode: string) => {
    if (!mermaidCode.trim()) {
      setRenderedSvg('');
      setError(null);
      return;
    }

    setIsLoading(true);
    const currentRenderId = ++renderIdRef.current;

    try {
      const mermaid = await getMermaid();
      const { svg } = await mermaid.render(`mermaid-${Date.now()}`, mermaidCode);
      
      if (currentRenderId === renderIdRef.current) {
        setRenderedSvg(svg);
        setError(null);
      }
    } catch (e) {
      if (currentRenderId === renderIdRef.current) {
        const err = e as Error;
        setError(err.message || 'Invalid Mermaid syntax');
        setRenderedSvg('');
      }
    } finally {
      if (currentRenderId === renderIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isEditing) {
      renderDiagram(editValue);
    }
  }, [editValue, isEditing, renderDiagram]);

  const handleClick = () => {
    if (!readOnly) {
      setIsEditing(true);
    }
  };

  const handleBlur = () => {
    setIsEditing(false);
    if (editValue !== code && onChange) {
      onChange(editValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setEditValue(code);
      setIsEditing(false);
    } else if (e.key === 'Enter' && e.ctrlKey) {
      handleBlur();
    }
  };

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  if (isEditing) {
    return (
      <div ref={containerRef} className="mermaid-editor">
        <div className="mermaid-editor-header text-xs text-muted mb-1 flex items-center gap-2">
          <span>Mermaid Diagram</span>
          <span className="text-accent">(Ctrl+Enter to apply)</span>
        </div>
        <textarea
          ref={inputRef}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="mermaid-input font-mono text-sm w-full resize-none border border-primary rounded px-3 py-2 bg-background focus:outline-none focus:border-accent"
          placeholder="graph TD&#10;    A[Start] --> B{Decision}&#10;    B -->|Yes| C[OK]"
          rows={10}
        />
        {error && (
          <div className="mermaid-error text-red-500 text-sm mt-2 bg-red-50 dark:bg-red-900/20 p-2 rounded">
            {error}
          </div>
        )}
      </div>
    );
  }

  if (!editValue.trim()) {
    return (
      <div
        onClick={handleClick}
        className={`mermaid-placeholder cursor-pointer border border-dashed border-border rounded-lg py-6 text-center ${!readOnly ? 'hover:bg-accent/5' : ''}`}
      >
        <div className="text-muted">+ Add Mermaid Diagram</div>
        <div className="text-xs text-muted/60 mt-1">flowchart, sequence, class, state, ER, Gantt, pie, gitgraph</div>
      </div>
    );
  }

  return (
    <div
      onClick={handleClick}
      className={`mermaid-rendered ${!readOnly ? 'cursor-pointer hover:bg-accent/5 rounded-lg' : ''} ${isLoading ? 'opacity-50' : ''}`}
    >
      {isLoading && (
        <div className="text-center text-muted py-4">Rendering diagram...</div>
      )}
      {error && !renderedSvg && (
        <div className="mermaid-error-container border border-red-300 rounded-lg p-4">
          <div className="text-red-500 text-sm">Invalid Mermaid syntax</div>
          <div className="text-xs text-red-400 mt-1">{error}</div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsEditing(true);
            }}
            className="mt-2 text-xs text-accent hover:underline"
          >
            Edit to fix
          </button>
        </div>
      )}
      {renderedSvg && (
        <div
          className="mermaid-svg-container overflow-x-auto"
          dangerouslySetInnerHTML={{ __html: renderedSvg }}
        />
      )}
    </div>
  );
}

export default MermaidBlock;
