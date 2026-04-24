import { useState, useRef, useEffect, useCallback } from 'react';
import { AlertCircle, Edit2, Check, X } from 'lucide-react';

export interface ImageBlockProps {
  src: string;
  alt?: string;
  width?: number;
  height?: number;
  onChange?: (props: { src: string; alt?: string; width?: number; height?: number }) => void;
  readOnly?: boolean;
  basePath?: string;
}

export function ImageBlock({
  src,
  alt = '',
  width,
  height,
  onChange,
  readOnly = false,
  basePath,
}: ImageBlockProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editAlt, setEditAlt] = useState(alt);
  const [hasError, setHasError] = useState(false);
  const [isSelected, setIsSelected] = useState(false);
  const [imageSize, setImageSize] = useState({ width: width || 0, height: height || 0 });
  const [isResizing, setIsResizing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const resizeRef = useRef<{ startX: number; startY: number; startWidth: number; startHeight: number } | null>(null);

  useEffect(() => {
    setEditAlt(alt);
  }, [alt]);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!width || !height) {
      setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
    }
    setHasError(false);
  };

  const handleImageError = () => {
    setHasError(true);
  };

  const handleMouseDown = useCallback((e: React.MouseEvent, handle: string) => {
    if (readOnly) return;
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);

    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = imageSize.width || 300;
    const startHeight = imageSize.height || 200;

    resizeRef.current = { startX, startY, startWidth, startHeight };

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!resizeRef.current) return;

      const deltaX = moveEvent.clientX - resizeRef.current.startX;
      const deltaY = moveEvent.clientY - resizeRef.current.startY;

      let newWidth = resizeRef.current.startWidth;
      let newHeight = resizeRef.current.startHeight;

      if (handle.includes('e')) {
        newWidth = Math.max(50, resizeRef.current.startWidth + deltaX);
      }
      if (handle.includes('s')) {
        newHeight = Math.max(50, resizeRef.current.startHeight + deltaY);
      }
      if (handle.includes('w')) {
        newWidth = Math.max(50, resizeRef.current.startWidth - deltaX);
      }
      if (handle.includes('n')) {
        newHeight = Math.max(50, resizeRef.current.startHeight - deltaY);
      }

      setImageSize({ width: newWidth, height: newHeight });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      resizeRef.current = null;

      if (onChange) {
        onChange({
          src,
          alt: editAlt,
          width: imageSize.width,
          height: imageSize.height,
        });
      }

      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [readOnly, imageSize, src, editAlt, onChange]);

  const handleDoubleClick = () => {
    if (!readOnly) {
      setIsEditing(true);
    }
  };

  const handleAltConfirm = () => {
    setIsEditing(false);
    if (onChange) {
      onChange({ src, alt: editAlt, width: imageSize.width, height: imageSize.height });
    }
  };

  const handleAltCancel = () => {
    setEditAlt(alt);
    setIsEditing(false);
  };

  const resolvePath = (path: string): string => {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
      return path;
    }
    if (basePath && !path.startsWith('/')) {
      return `${basePath}/${path}`.replace(/\/+/g, '/');
    }
    return path;
  };

  const actualWidth = width || imageSize.width;
  const actualHeight = height || imageSize.height;

  if (hasError) {
    return (
      <div className="image-block-error flex flex-col items-center justify-center py-8 px-4 border border-dashed border-border rounded-lg bg-red-50 dark:bg-red-900/10">
        <AlertCircle className="w-8 h-8 text-red-500 mb-2" />
        <div className="text-red-600 dark:text-red-400 text-sm font-medium">Failed to load image</div>
        <div className="text-muted text-xs mt-1 truncate max-w-full" title={src}>
          {src}
        </div>
        {!readOnly && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsEditing(true);
            }}
            className="mt-2 text-sm text-accent hover:underline"
          >
            Edit path
          </button>
        )}
      </div>
    );
  }

  return (
    <figure
      ref={containerRef}
      className={`image-block relative inline-block ${isSelected && !readOnly ? 'ring-2 ring-accent ring-offset-2' : ''}`}
      onClick={() => setIsSelected(true)}
      onBlur={() => setIsSelected(false)}
    >
      <div className="image-container relative">
        <img
          src={resolvePath(src)}
          alt={alt}
          width={actualWidth}
          height={actualHeight}
          onLoad={handleImageLoad}
          onError={handleImageError}
          onDoubleClick={handleDoubleClick}
          className={`block rounded ${!readOnly ? 'cursor-pointer' : ''}`}
          style={isResizing ? {} : undefined}
        />

        {isSelected && !readOnly && !isEditing && (
          <>
            <div
              className="resize-handle absolute w-2 h-2 bg-accent border border-white rounded-sm cursor-se-resize"
              style={{ right: -4, bottom: -4 }}
              onMouseDown={(e) => handleMouseDown(e, 'se')}
            />
            <div
              className="resize-handle absolute w-2 h-2 bg-accent border border-white rounded-sm cursor-sw-resize"
              style={{ left: -4, bottom: -4 }}
              onMouseDown={(e) => handleMouseDown(e, 'sw')}
            />
            <div
              className="resize-handle absolute w-2 h-2 bg-accent border border-white rounded-sm cursor-ne-resize"
              style={{ right: -4, top: -4 }}
              onMouseDown={(e) => handleMouseDown(e, 'ne')}
            />
            <div
              className="resize-handle absolute w-2 h-2 bg-accent border border-white rounded-sm cursor-nw-resize"
              style={{ left: -4, top: -4 }}
              onMouseDown={(e) => handleMouseDown(e, 'nw')}
            />
          </>
        )}
      </div>

      <figcaption className="mt-2">
        {isEditing ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={editAlt}
              onChange={(e) => setEditAlt(e.target.value)}
              placeholder="Image caption"
              className="flex-1 text-sm border border-border rounded px-2 py-1 bg-background focus:outline-none focus:border-accent"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAltConfirm();
                if (e.key === 'Escape') handleAltCancel();
              }}
            />
            <button
              onClick={handleAltConfirm}
              className="p-1 hover:bg-accent/10 rounded"
              title="Save"
            >
              <Check className="w-4 h-4 text-green-500" />
            </button>
            <button
              onClick={handleAltCancel}
              className="p-1 hover:bg-accent/10 rounded"
              title="Cancel"
            >
              <X className="w-4 h-4 text-red-500" />
            </button>
          </div>
        ) : (
          <div
            className={`text-sm text-center text-muted ${!readOnly ? 'hover:bg-accent/5 rounded cursor-pointer' : ''}`}
            onClick={() => !readOnly && setIsEditing(true)}
          >
            {alt || (!readOnly && (
              <span className="flex items-center justify-center gap-1 text-muted/50">
                <Edit2 className="w-3 h-3" />
                Add caption
              </span>
            ))}
          </div>
        )}
      </figcaption>
    </figure>
  );
}

export default ImageBlock;
