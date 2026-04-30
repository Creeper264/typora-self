# AGENTS.md

## Project Overview

Tauri 2.0 desktop app: React + TypeScript frontend, Rust backend. Markdown editor with WYSIWYG (Milkdown/ProseMirror) and source mode (CodeMirror 6).

## Key Commands

```bash
npm run tauri:dev      # Dev mode with hot reload (starts Vite + Tauri)
npm run build          # Frontend only: tsc -b && vite build
npm run tauri:build    # Full desktop app build (frontend + Rust + installer)
npm run lint           # ESLint
npx tsc --noEmit       # TypeScript type check
npm test               # Vitest (103 tests)
npm run test:watch     # Vitest watch mode
```

CI runs: typecheck → lint → build-frontend (in parallel jobs).

## Architecture

- `src/` — React frontend (components, hooks, stores, styles, i18n)
- `src-tauri/` — Rust backend (commands, services, utils)
- `src-tauri/src/lib.rs` — Registers all Tauri commands in `invoke_handler`
- `src/stores/` — Zustand state management (editorStore, fileStore, uiStore, settingsStore, commandStore)
- `src/hooks/` — Custom hooks (useOutline, useAutoSave, useSearch, useTheme, useCrashRecovery, useCommandPaletteShortcuts)
- `src/i18n/locales/` — Translation files (en.json, zh-CN.json)

## Critical: Editor Initialization

See `BUGFIX-PLAN.md`. The Milkdown editor requires `<Milkdown />` to render for initialization. Never conditionally prevent its mount—use overlay for loading states instead.

## Milkdown Rich Content

The editor uses Milkdown's built-in plugins for rich content (not custom React node views):
- `@milkdown/plugin-math` — KaTeX math formulas ($...$ and $$...$$)
- `@milkdown/components/code-block` — Code blocks with language picker & copy
- `@milkdown/components/image-block` — Image blocks with caption
- `@milkdown/components/table-block` — Enhanced table editing

Standalone rich content components exist in `src/components/editor/` (MathBlock, MermaidBlock, etc.) but are NOT used in the Milkdown editor — they're available for other contexts.

## Tauri Commands

All file operations go through Rust commands (not direct `@tauri-apps/plugin-fs`). Commands are in `src-tauri/src/commands/`:
- `file_ops.rs` — read/write/exists/delete/list_directory
- `file_dialog.rs` — open/save/folder pickers
- `export.rs` — HTML export

## Frontend Stack

- Milkdown (ProseMirror) for WYSIWYG editing
- CodeMirror 6 for source mode
- Zustand for state
- Tailwind CSS (dark mode via `class` strategy)
- i18next for internationalization
- Lucide React for icons

## Disk Usage Warning

The `src-tauri/target/` directory (Rust build cache) can grow to **8GB+**:
- `target/debug/` ~6.5GB (debug symbols)
- `target/release/` ~1.7GB

This is normal for Rust projects. Clean with:
```bash
Remove-Item -Path "src-tauri/target" -Recurse -Force   # Windows
rm -rf src-tauri/target                                  # Unix
```

The directory is excluded by `src-tauri/.gitignore` and won't be committed.

`node_modules` is ~360MB. Largest packages: mermaid (72MB), lucide-react (29MB), @rolldown (23MB).

## Build Notes

- Rust >= 1.77 required
- Node >= 18 required
- Windows needs WebView2 runtime
- Release builds: `src-tauri/target/release/bundle/`
- Lint has 25 remaining issues (pre-existing React hooks patterns, not blocking)
