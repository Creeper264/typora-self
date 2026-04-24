import { useState, useRef, useEffect } from 'react';
import yaml from 'js-yaml';
import { FileText, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';

export interface FrontmatterData {
  [key: string]: unknown;
}

export interface FrontmatterBlockProps {
  content: string;
  onChange?: (content: string) => void;
  readOnly?: boolean;
}

export function FrontmatterBlock({ content, onChange, readOnly = false }: FrontmatterBlockProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(content);
  const [parsedData, setParsedData] = useState<FrontmatterData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setEditValue(content);
    parseYaml(content);
  }, [content]);

  const parseYaml = (yamlContent: string) => {
    if (!yamlContent.trim()) {
      setParsedData(null);
      setError(null);
      return;
    }

    try {
      const data = yaml.load(yamlContent) as FrontmatterData;
      setParsedData(data);
      setError(null);
    } catch (e) {
      const err = e as Error;
      setError(err.message);
      setParsedData(null);
    }
  };

  const handleToggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  const handleEdit = () => {
    if (!readOnly) {
      setIsEditing(true);
      setIsExpanded(true);
    }
  };

  const handleBlur = () => {
    setIsEditing(false);
    parseYaml(editValue);
    if (editValue !== content && onChange) {
      onChange(editValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setEditValue(content);
      setIsEditing(false);
    }
  };

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [isEditing]);

  const renderValue = (value: unknown): React.ReactNode => {
    if (value === null || value === undefined) {
      return <span className="text-muted">null</span>;
    }
    if (typeof value === 'boolean') {
      return <span className="text-blue-600 dark:text-blue-400">{value.toString()}</span>;
    }
    if (typeof value === 'number') {
      return <span className="text-green-600 dark:text-green-400">{value}</span>;
    }
    if (typeof value === 'string') {
      return <span className="text-orange-600 dark:text-orange-400">"{value}"</span>;
    }
    if (Array.isArray(value)) {
      return (
        <span className="text-purple-600 dark:text-purple-400">
          [{value.length} items]
        </span>
      );
    }
    if (typeof value === 'object') {
      const keys = Object.keys(value);
      return (
        <span className="text-purple-600 dark:text-purple-400">
          {'{' + keys.length + ' keys}'}
        </span>
      );
    }
    return <span>{String(value)}</span>;
  };

  const entries = parsedData ? Object.entries(parsedData) : [];

  return (
    <div className={`frontmatter-block ${isExpanded ? 'expanded' : ''} relative`}>
      <div
        className={`frontmatter-header flex items-center gap-2 px-4 py-2 rounded-t-lg cursor-pointer hover:bg-accent/5 ${isExpanded ? 'border-b border-border' : 'rounded-lg'}`}
        onClick={handleToggleExpand}
      >
        <FileText className="w-4 h-4 text-muted" />
        <span className="text-sm font-medium">Frontmatter</span>
        <span className="text-xs text-muted">
          {entries.length > 0 ? `${entries.length} ${entries.length === 1 ? 'field' : 'fields'}` : 'empty'}
        </span>
        {error && (
          <span className="text-xs text-red-500 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            Invalid YAML
          </span>
        )}
        <div className="flex-1" />
        {isExpanded ? (
          <ChevronUp className="w-4 h-4 text-muted" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted" />
        )}
      </div>

      {isExpanded && (
        <div className="frontmatter-content bg-[var(--editor-gutter-bg)] rounded-b-lg p-4">
          {isEditing ? (
            <div className="frontmatter-editor">
              <textarea
                ref={textareaRef}
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                className="w-full font-mono text-sm border border-border rounded px-3 py-2 bg-background focus:outline-none focus:border-accent resize-none"
                rows={Math.max(5, editValue.split('\n').length)}
                placeholder="title: My Document&#10;date: 2024-01-01&#10;tags:&#10;  - tag1&#10;  - tag2"
              />
              {error && (
                <div className="mt-2 text-xs text-red-500 bg-red-50 dark:bg-red-900/20 p-2 rounded">
                  {error}
                </div>
              )}
              <div className="mt-2 text-xs text-muted">
                Press <kbd className="px-1 py-0.5 bg-border rounded">Esc</kbd> to cancel,
                click outside to save
              </div>
            </div>
          ) : (
            <div
              className="frontmatter-display"
              onClick={handleEdit}
            >
              {!readOnly && (
                <div className="text-xs text-muted mb-2">
                  Click to edit raw YAML
                </div>
              )}
              {parsedData && entries.length > 0 ? (
                <div className="space-y-1">
                  {entries.map(([key, value]) => (
                    <div
                      key={key}
                      className="flex items-start gap-2 text-sm py-1 border-b border-border/50 last:border-b-0"
                    >
                      <span className="font-mono font-medium text-accent min-w-[100px]">
                        {key}:
                      </span>
                      <span className="font-mono break-all">
                        {renderValue(value)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-muted text-center py-4">
                  {!readOnly ? (
                    <span className="hover:text-foreground cursor-pointer">
                      + Add frontmatter properties
                    </span>
                  ) : (
                    'No frontmatter properties'
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <style>{`
        .frontmatter-block {
          margin-bottom: 1em;
          border-left: 3px solid var(--color-accent);
        }
      `}</style>
    </div>
  );
}

export function parseFrontmatter(markdown: string): { frontmatter: string; content: string } | null {
  const match = markdown.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) {
    return null;
  }
  return {
    frontmatter: match[1],
    content: match[2],
  };
}

export function composeFrontmatter(frontmatter: string, content: string): string {
  if (!frontmatter.trim()) {
    return content;
  }
  return `---\n${frontmatter}\n---\n${content}`;
}

export default FrontmatterBlock;
