import { useState, useRef, useEffect } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { useEditorStore } from '../../stores/editorStore';

interface AppLayoutProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
  tabBar?: React.ReactNode;
  statusBar?: React.ReactNode;
  findReplaceBar?: React.ReactNode;
  overlays?: React.ReactNode;
}

export function AppLayout({
  children,
  sidebar,
  tabBar,
  statusBar,
  findReplaceBar,
  overlays,
}: AppLayoutProps) {
  const showSidebar = useUIStore((s) => s.showSidebar);
  const showStatusBar = useUIStore((s) => s.showStatusBar);
  const isFocusMode = useEditorStore((s) => s.isFocusMode);
  const isTypewriterMode = useEditorStore((s) => s.isTypewriterMode);

  // Chrome reveal on hover (for chromeless mode)
  const [hoverTop, setHoverTop] = useState(false);
  const [hoverBottom, setHoverBottom] = useState(false);

  // In chromeless mode, UI elements are hidden by default but reveal on hover
  const isChromeless = !showSidebar && !showStatusBar;
  const showTabBar = isFocusMode ? false : isChromeless ? hoverTop : true;
  const shouldShowSidebar = isFocusMode ? false : showSidebar;
  const shouldShowStatusBar = isFocusMode ? false : isChromeless ? hoverBottom : showStatusBar;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden">
      {/* Tab bar area with hover detection */}
      <div
        className="relative"
        onMouseEnter={() => setHoverTop(true)}
        onMouseLeave={() => setHoverTop(false)}
      >
        {/* Focus mode gradient overlay at top */}
        {isFocusMode && (
          <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-[var(--editor-bg)] to-transparent pointer-events-none z-10" />
        )}

        {/* Tab bar */}
        {showTabBar && tabBar}
      </div>

      {/* Main content area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar area with hover detection */}
        {shouldShowSidebar && (
          <div className="flex">
            {sidebar}
          </div>
        )}

        {/* Editor area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Find & Replace Bar */}
          {findReplaceBar}

          {/* Editor content */}
          <div
            className={`flex-1 overflow-hidden bg-[var(--editor-bg)] ${
              isTypewriterMode ? 'typewriter-mode' : ''
            } ${isFocusMode ? 'focus-mode' : ''}`}
          >
            {children}
          </div>
        </div>
      </div>

      {/* Status bar area with hover detection */}
      <div
        className="relative"
        onMouseEnter={() => setHoverBottom(true)}
        onMouseLeave={() => setHoverBottom(false)}
      >
        {/* Focus mode gradient overlay at bottom */}
        {isFocusMode && (
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[var(--editor-bg)] to-transparent pointer-events-none z-10" />
        )}

        {/* Status bar */}
        {shouldShowStatusBar && statusBar}
      </div>

      {/* Overlays (Command Palette, Quick Open, etc.) */}
      {overlays}
    </div>
  );
}

/**
 * Typewriter Mode wrapper component.
 * Centers the cursor vertically in the viewport.
 */
export function TypewriterModeWrapper({
  children,
  enabled,
}: {
  children: React.ReactNode;
  enabled: boolean;
}) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled || !editorRef.current) return;

    const handleScroll = () => {
      // Keep cursor centered - this would need integration with the actual editor
      // For now, this is a placeholder that can be enhanced later
    };

    const editor = editorRef.current;
    editor.addEventListener('scroll', handleScroll);
    return () => editor.removeEventListener('scroll', handleScroll);
  }, [enabled]);

  return (
    <div
      ref={editorRef}
      className={`h-full overflow-auto ${enabled ? 'typewriter-mode-active' : ''}`}
    >
      {children}
    </div>
  );
}
