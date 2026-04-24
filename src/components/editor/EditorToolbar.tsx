import {
  Bold, Italic, Strikethrough, Code, Link, Image,
  List, ListOrdered, CheckSquare, Quote, Heading1, Heading2, Heading3,
  Table, Minus
} from 'lucide-react';

export interface EditorToolbarProps {
  onBold?: () => void;
  onItalic?: () => void;
  onStrikethrough?: () => void;
  onCode?: () => void;
  onLink?: () => void;
  onImage?: () => void;
  onHeading?: (level: number) => void;
  onBulletList?: () => void;
  onNumberedList?: () => void;
  onTaskList?: () => void;
  onQuote?: () => void;
  onTable?: () => void;
  onHorizontalRule?: () => void;
  className?: string;
}

export function EditorToolbar({
  onBold,
  onItalic,
  onStrikethrough,
  onCode,
  onLink,
  onImage,
  onHeading,
  onBulletList,
  onNumberedList,
  onTaskList,
  onQuote,
  onTable,
  onHorizontalRule,
  className,
}: EditorToolbarProps) {
  const buttonClass = "p-1.5 rounded hover:bg-[var(--color-border)] transition-colors text-[var(--color-muted)] hover:text-[var(--color-foreground)]";

  return (
    <div className={`flex items-center gap-0.5 px-2 py-1 border-b border-[var(--color-border)] bg-[var(--editor-bg)] ${className || ''}`}>
      {/* Headings */}
      <div className="flex items-center">
        <button className={buttonClass} onClick={() => onHeading?.(1)} title="Heading 1"><Heading1 size={18} /></button>
        <button className={buttonClass} onClick={() => onHeading?.(2)} title="Heading 2"><Heading2 size={18} /></button>
        <button className={buttonClass} onClick={() => onHeading?.(3)} title="Heading 3"><Heading3 size={18} /></button>
      </div>

      <div className="w-px h-5 bg-[var(--color-border)] mx-1" />

      {/* Text formatting */}
      <div className="flex items-center">
        <button className={buttonClass} onClick={onBold} title="Bold (Ctrl+B)"><Bold size={18} /></button>
        <button className={buttonClass} onClick={onItalic} title="Italic (Ctrl+I)"><Italic size={18} /></button>
        <button className={buttonClass} onClick={onStrikethrough} title="Strikethrough"><Strikethrough size={18} /></button>
        <button className={buttonClass} onClick={onCode} title="Inline Code"><Code size={18} /></button>
      </div>

      <div className="w-px h-5 bg-[var(--color-border)] mx-1" />

      {/* Links and images */}
      <div className="flex items-center">
        <button className={buttonClass} onClick={onLink} title="Link (Ctrl+K)"><Link size={18} /></button>
        <button className={buttonClass} onClick={onImage} title="Image (Ctrl+Shift+I)"><Image size={18} /></button>
      </div>

      <div className="w-px h-5 bg-[var(--color-border)] mx-1" />

      {/* Lists */}
      <div className="flex items-center">
        <button className={buttonClass} onClick={onBulletList} title="Bullet List"><List size={18} /></button>
        <button className={buttonClass} onClick={onNumberedList} title="Numbered List"><ListOrdered size={18} /></button>
        <button className={buttonClass} onClick={onTaskList} title="Task List"><CheckSquare size={18} /></button>
      </div>

      <div className="w-px h-5 bg-[var(--color-border)] mx-1" />

      {/* Other */}
      <div className="flex items-center">
        <button className={buttonClass} onClick={onQuote} title="Quote"><Quote size={18} /></button>
        <button className={buttonClass} onClick={onTable} title="Table"><Table size={18} /></button>
        <button className={buttonClass} onClick={onHorizontalRule} title="Horizontal Rule"><Minus size={18} /></button>
      </div>
    </div>
  );
}
