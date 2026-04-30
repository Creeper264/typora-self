# Typora Self

> **For learning use.** An open-source, Typora-like Markdown desktop editor built with Tauri 2.0, React, and Milkdown.

![Version](https://img.shields.io/badge/version-0.1.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Platform](https://img.shields.io/badge/platform-Windows%20x64-lightgrey.svg)

---

## Features

- **WYSIWYG Editing** — Milkdown/ProseMirror-based instant rendering
- **Source Mode** — CodeMirror 6 with syntax highlighting, toggle with `Ctrl+/`
- **Multi-tab** — Open multiple files, drag to reorder
- **Math Formulas** — KaTeX rendering (`$...$` inline, `$$...$$` block)
- **Code Blocks** — Syntax highlighting with language picker & copy button
- **Mermaid Diagrams** — Flowcharts, sequences, Gantt, etc.
- **Image Blocks** — Inline preview with caption editing
- **Table Editing** — Enhanced table UI
- **YAML Frontmatter** — Parse and display document metadata
- **Outline Navigation** — Auto-generated heading tree, click to jump
- **Find & Replace** — Regex, case-sensitive, whole-word modes
- **Quick Open** — `Ctrl+P` fuzzy file search
- **Command Palette** — `Ctrl+Shift+P` for all commands
- **Auto Save** — Configurable interval, hybrid throttle/debounce
- **Crash Recovery** — Automatic backups, restore on restart
- **Themes** — Dark/Light/System + 3 content themes (GitHub, Newsprint, Pixyll)
- **Export** — HTML and PDF export
- **i18n** — English and Chinese (Simplified)
- **Drag & Drop** — Drop files onto the window to open
- **Auto Update** — Built-in updater (requires server configuration)
- **Window State** — Remembers window size and position

---

## Quick Start

### Download

Download the latest installer from [Releases](https://github.com/Creeper264/typora-self/releases):

- **Windows x64**: `Typora Self_0.1.0_x64-setup.exe` (NSIS installer, 4.1 MB)
- **Windows x64**: `Typora Self_0.1.0_x64_en-US.msi` (MSI installer, 5.0 MB)

> macOS and Linux are not yet supported. Contributions welcome.

### Requirements (for building from source)

- **Node.js** >= 18
- **Rust** >= 1.77
- **Windows**: [WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) (usually pre-installed on Windows 10/11)

---

## Build from Source

### 1. Clone

```bash
git clone https://github.com/Creeper264/typora-self.git
cd typora-self
```

### 2. Install dependencies

```bash
npm install
```

### 3. Development mode

```bash
npm run tauri:dev
```

This starts both the Vite dev server (frontend) and the Tauri window (backend) with hot reload.

### 4. Build Windows executable

```bash
npm run tauri:build
```

This will:
1. Compile the frontend (`tsc -b && vite build`)
2. Compile the Rust backend in release mode
3. Bundle into installers

**Output locations:**

```
src-tauri/target/release/bundle/
├── nsis/
│   └── Typora Self_0.1.0_x64-setup.exe    # NSIS installer (recommended)
└── msi/
    └── Typora Self_0.1.0_x64_en-US.msi    # MSI installer
```

**Build time:** ~3-5 minutes (first build, depends on hardware). Subsequent builds are faster due to Rust compilation cache.

**Disk usage:** The `src-tauri/target/` directory (Rust build cache) can grow to ~8GB. This is normal for Rust projects. It is excluded by `.gitignore`.

### 5. Other commands

```bash
npm run build          # Frontend only (tsc + vite)
npm run lint           # ESLint
npx tsc --noEmit       # TypeScript type check
npm test               # Run tests (103 tests)
npm run test:watch     # Watch mode
```

---

## Keyboard Shortcuts

| Function | Shortcut |
|----------|----------|
| New File | `Ctrl+N` |
| Open File | `Ctrl+O` |
| Save | `Ctrl+S` |
| Toggle Source Mode | `Ctrl+/` |
| Find & Replace | `Ctrl+F` |
| Quick Open | `Ctrl+P` |
| Command Palette | `Ctrl+Shift+P` |
| Settings | `Ctrl+,` |
| Focus Mode | `F8` |
| Bold | `Ctrl+B` |
| Italic | `Ctrl+I` |
| Link | `Ctrl+K` |
| Toggle Sidebar | `Ctrl+Shift+E` |
| Toggle Status Bar | `Ctrl+Shift+B` |

### Heading Shortcuts

| Level | Shortcut |
|-------|----------|
| Paragraph | `Ctrl+0` |
| H1 | `Ctrl+1` |
| H2 | `Ctrl+2` |
| H3 | `Ctrl+3` |
| H4 | `Ctrl+4` |
| H5 | `Ctrl+5` |
| H6 | `Ctrl+6` |

---

## Project Structure

```
typora-self/
├── src/                          # React frontend
│   ├── components/
│   │   ├── editor/               # MilkdownEditor, SourceModeEditor, rich content
│   │   ├── layout/               # Sidebar, StatusBar
│   │   ├── tabs/                 # TabBar with drag-drop
│   │   ├── file-explorer/        # File tree
│   │   ├── command-palette/      # CommandPalette, QuickOpen
│   │   ├── search/               # FindReplaceBar
│   │   ├── settings/             # SettingsDialog
│   │   ├── dialogs/              # CrashRecovery, Update
│   │   └── outline/              # OutlineView
│   ├── hooks/                    # Custom React hooks
│   ├── stores/                   # Zustand state management
│   ├── lib/                      # Utilities (tauri-bridge, export, text-utils)
│   ├── styles/                   # CSS (editor, themes, print)
│   ├── i18n/                     # Internationalization
│   └── types/                    # TypeScript type definitions
├── src-tauri/                    # Rust backend
│   ├── src/
│   │   ├── commands/             # Tauri commands (file ops, dialogs, export)
│   │   ├── services/             # Backup, recent files
│   │   └── utils/                # Path utilities
│   ├── tauri.conf.json           # Tauri configuration
│   └── Cargo.toml                # Rust dependencies
├── public/                       # Static assets
├── .github/workflows/            # CI/CD (typecheck, lint, build)
├── SPRINT-REPORT.md              # Development sprint report
├── AGENTS.md                     # AI agent development guide
└── BUGFIX-PLAN.md                # Historical bugfix documentation
```

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Desktop Framework | Tauri 2.0 (Rust) |
| Frontend | React 19 + TypeScript |
| Editor Core | Milkdown (ProseMirror) |
| Source Editor | CodeMirror 6 |
| State Management | Zustand |
| Styling | Tailwind CSS |
| Build Tool | Vite |
| Internationalization | i18next |
| Icons | Lucide React |
| Testing | Vitest + React Testing Library |

---

## Configuration

Settings are stored in the app's data directory and persist across sessions:

- **Theme**: Light / Dark / System
- **Content Theme**: GitHub / Newsprint / Pixyll
- **Font Size**: 12-24px
- **Auto Save**: On/Off, configurable interval (1-300 seconds)
- **Spell Check**: On/Off
- **Word Wrap**: On/Off
- **Line Numbers**: On/Off
- **Language**: System / English / Chinese

---

## Testing

```bash
npm test
```

103 tests covering:
- All Zustand stores (editor, file, UI, settings, command)
- Text utilities (word count, heading extraction, frontmatter parsing)
- HTML export (markdown to HTML conversion, theme application)

---

## Contributing

This project is for learning purposes. Feel free to fork, modify, and experiment.

---

## Acknowledgements

### Inspiration
- [Typora](https://typora.io/) — The excellent Markdown editor that inspired this project
- [Milkdown](https://milkdown.dev/) — Plugin-based WYSIWYG Markdown editor framework
- [Tauri](https://tauri.app/) — Build smaller, faster, and more secure desktop applications

### Development
- Built with [OpenCode](https://opencode.ai) CLI tool
- Powered by **MiMo v2.5 Pro** (mimo/mimo-v2.5-pro) language model by Xiaomi

### Libraries
- [ProseMirror](https://prosemirror.net/) — Rich text editing toolkit
- [CodeMirror 6](https://codemirror.net/) — Extensible code editor
- [KaTeX](https://katex.org/) — Fast math typesetting
- [Mermaid](https://mermaid.js.org/) — Diagram and chart generation
- [Shiki](https://shiki.style/) — Syntax highlighter
- [Zustand](https://zustand-demo.pmnd.rs/) — State management
- [Tailwind CSS](https://tailwindcss.com/) — Utility-first CSS framework
- [Lucide](https://lucide.dev/) — Icon library

---

## License

MIT License — see [LICENSE](LICENSE) for details.
