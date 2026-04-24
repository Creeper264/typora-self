# Typora Self - 类 Typora 的 Markdown 桌面编辑器

<div align="center">

![Version](https://img.shields.io/badge/version-0.1.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)

**一款开源、免费的 Typora 风格 Markdown 编辑器**

[English](#english) | [中文文档](#中文文档)

</div>

---

## 中文文档

### 简介

Typora Self 是一款仿照 Typora 设计的桌面端 Markdown 编辑器，采用即时渲染（WYSIWYG）技术，让用户在编辑 Markdown 时获得所见即所得的体验。

### 核心特性

#### 编辑器功能
- **即时渲染编辑** - 基于 Milkdown/ProseMirror 的 WYSIWYG 编辑体验，Markdown 语法在输入后即时渲染
- **源码模式切换** - 按 `Ctrl+/` 在 WYSIWYG 和源码模式间切换，保留光标位置
- **多标签编辑** - 支持同时打开多个文件，标签可拖拽排序
- **自动保存** - 混合节流+防抖策略，防止数据丢失
- **崩溃恢复** - 自动备份，重启后可恢复未保存内容

#### 富内容支持
- **数学公式** - 支持 KaTeX 渲染，行内 `$...$` 和块级 `$$...$$`
- **Mermaid 图表** - 流程图、序列图、甘特图等
- **代码高亮** - 基于 Shiki 的语法高亮，支持 100+ 语言
- **图片处理** - 本地图片预览、拖拽调整大小、标题编辑
- **表格编辑** - 可视化表格操作
- **YAML Frontmatter** - 解析显示文档元数据

#### 导航与搜索
- **大纲导航** - 自动生成目录树，点击跳转
- **查找替换** - 支持正则、大小写敏感、全词匹配
- **快速打开** - `Ctrl+P` 快速搜索打开文件

#### 主题与导出
- **深色/浅色主题** - 跟随系统或手动切换
- **多种内容主题** - GitHub、Newsprint、Pixyll 风格
- **导出 HTML** - 生成独立 HTML 文件
- **导出 PDF** - 通过打印对话框导出

### 技术栈

| 层级 | 技术 |
|------|------|
| 桌面框架 | Tauri 2.0 (Rust) |
| 前端框架 | React 18 + TypeScript |
| 编辑器核心 | Milkdown (ProseMirror) |
| 源码编辑器 | CodeMirror 6 |
| 状态管理 | Zustand |
| 样式方案 | Tailwind CSS |
| 构建工具 | Vite |
| 国际化 | i18next |

### 项目结构

```
typora-self/
├── src/                          # 前端源码
│   ├── components/               # React 组件
│   │   ├── editor/               # 编辑器组件
│   │   ├── layout/               # 布局组件
│   │   ├── file-explorer/        # 文件浏览器
│   │   ├── tabs/                 # 标签系统
│   │   ├── command-palette/      # 命令面板
│   │   └── search/               # 搜索组件
│   ├── hooks/                    # React Hooks
│   ├── stores/                   # Zustand 状态管理
│   ├── lib/                      # 工具函数
│   ├── styles/                   # 样式文件
│   ├── i18n/                     # 国际化
│   └── types/                    # TypeScript 类型
├── src-tauri/                    # Rust 后端
│   ├── src/
│   │   ├── commands/             # Tauri 命令
│   │   └── services/             # 业务服务
│   └── tauri.conf.json           # Tauri 配置
└── .github/workflows/            # CI/CD 配置
```

---

## 快速开始

### 环境要求

- **Node.js** >= 18.x
- **Rust** >= 1.77 (Tauri 需要)
- **pnpm** 或 **npm**

### Windows 环境准备

1. **安装 Node.js**
   - 下载: https://nodejs.org/
   - 选择 LTS 版本，安装时勾选 "Add to PATH"

2. **安装 Rust**
   - 下载: https://rustup.rs/
   - 运行 `rustup-init.exe`，选择默认安装

3. **安装 WebView2** (Windows 10/11 通常已预装)
   - 下载: https://developer.microsoft.com/en-us/microsoft-edge/webview2/

### 安装步骤

```bash
# 1. 克隆项目 (或解压下载的压缩包)
git clone https://github.com/your-username/typora-self.git
cd typora-self

# 2. 安装前端依赖
npm install

# 3. 开发模式运行
npm run tauri:dev
```

### 构建生产版本

```bash
# 构建安装包
npm run tauri:build
```

构建完成后，安装包位于:
- **Windows**: `src-tauri/target/release/bundle/nsis/`
- **macOS**: `src-tauri/target/release/bundle/dmg/`
- **Linux**: `src-tauri/target/release/bundle/appimage/`

---

## 快捷键

| 功能 | Windows/Linux | macOS |
|------|---------------|-------|
| 新建文件 | `Ctrl+N` | `Cmd+N` |
| 打开文件 | `Ctrl+O` | `Cmd+O` |
| 保存 | `Ctrl+S` | `Cmd+S` |
| 另存为 | `Ctrl+Shift+S` | `Cmd+Shift+S` |
| 关闭标签 | `Ctrl+W` | `Cmd+W` |
| 源码模式 | `Ctrl+/` | `Cmd+/` |
| 查找 | `Ctrl+F` | `Cmd+F` |
| 快速打开 | `Ctrl+P` | `Cmd+P` |
| 命令面板 | `Ctrl+Shift+P` | `Cmd+Shift+P` |
| 粗体 | `Ctrl+B` | `Cmd+B` |
| 斜体 | `Ctrl+I` | `Cmd+I` |
| 链接 | `Ctrl+K` | `Cmd+K` |
| 专注模式 | `F8` | `F8` |
| 切换侧边栏 | `Ctrl+Shift+E` | `Cmd+Shift+E` |
| 切换状态栏 | `Ctrl+Shift+B` | `Cmd+Shift+B` |

### 标题快捷键

| 标题级别 | 快捷键 |
|----------|--------|
| 正文 | `Ctrl+0` |
| 一级标题 | `Ctrl+1` |
| 二级标题 | `Ctrl+2` |
| 三级标题 | `Ctrl+3` |
| 四级标题 | `Ctrl+4` |
| 五级标题 | `Ctrl+5` |
| 六级标题 | `Ctrl+6` |

---

## 开发指南

### 开发命令

```bash
# 启动开发服务器 (热重载)
npm run tauri:dev

# 仅构建前端
npm run build

# 类型检查
npx tsc --noEmit

# Rust 代码检查
cd src-tauri && cargo check
```

### 添加新功能

1. **前端组件**: 在 `src/components/` 下创建
2. **状态管理**: 在 `src/stores/` 下添加 Zustand store
3. **Rust 命令**: 在 `src-tauri/src/commands/` 下添加
4. **注册命令**: 在 `src-tauri/src/lib.rs` 的 `invoke_handler` 中注册

### 国际化

翻译文件位于 `src/i18n/locales/`:
- `en.json` - 英文
- `zh-CN.json` - 简体中文

---

## 发布流程

### 1. 更新版本号

```bash
# 更新 package.json 版本
npm version patch  # 或 minor / major
```

### 2. 创建 Git 标签

```bash
git tag v0.1.0
git push origin v0.1.0
```

### 3. GitHub Actions 自动构建

推送标签后，GitHub Actions 会自动:
- 构建 Windows/macOS/Linux 安装包
- 创建 GitHub Release
- 上传安装包和更新清单

### 4. 配置自动更新

```bash
# 生成签名密钥
tauri signer generate

# 将公钥添加到 tauri.conf.json
# 将私钥添加到 GitHub Secrets (TAURI_SIGNING_PRIVATE_KEY)
```

---

## 常见问题

### Q: 启动时提示 "WebView2 not found"

**A**: Windows 需要安装 WebView2 运行时:
- 下载: https://developer.microsoft.com/en-us/microsoft-edge/webview2/

### Q: Rust 编译失败

**A**: 确保 Rust 工具链正确安装:
```bash
rustup update stable
rustc --version
```

### Q: Milkdown 编辑器不显示

**A**: 检查浏览器控制台错误，通常是插件配置问题。确保 `@milkdown/kit` 版本一致。

---

## 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

---

## 致谢

本项目灵感来源于:
- [Typora](https://typora.io/) - 优秀的 Markdown 编辑器
- [MarkBun](https://github.com/xiaochong/markbun) - Tauri + Milkdown 参考
- [Milkup](https://github.com/Auto-Plugin/milkup) - 即时渲染实现参考
- [Vditor](https://github.com/Vanessa219/vditor) - WYSIWYG 编辑器

---

<div align="center">

**[⬆ 回到顶部](#typora-self---类-typora-的-markdown-桌面编辑器)**

</div>
