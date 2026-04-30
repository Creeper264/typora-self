# Editor Startup Bugfix

## 问题现象

启动应用后点击 New 或 Open 可以创建标签页，但 WYSIWYG editor 一直停在 `Loading editor...`，无法输入或编辑内容。

## 根因

`@milkdown/react` 的初始化需要先渲染 `<Milkdown />`，它内部的 `useGetEditor()` 才会拿到 DOM 节点并调用 `editor.create()`。

原实现中 `MilkdownProvider` 初始状态为 `loading=true`，`MilkdownEditorInner` 在 loading 时直接返回 loading 文案，导致 `<Milkdown />` 没有被渲染。结果初始化所需的 DOM 节点永远不存在，Milkdown 也就永远无法完成创建，形成启动死锁。

## 修复内容

- `src/components/editor/MilkdownEditor.tsx`
  - 始终渲染 `<Milkdown />`，保证 Milkdown 能挂载 DOM 并执行初始化。
  - 将 loading 文案改为覆盖提示层，不再阻塞 editor 根节点渲染。

- `src/styles/editor.css`
  - 为 `.milkdown-editor` 增加 `position: relative`，给 loading 覆盖层提供定位上下文。
  - 新增 `.milkdown-loading` 样式。
  - 将 checkbox 勾号改为 ASCII CSS 转义 `\2713`，避免编码显示问题污染样式。

## 验证

已运行：

```bash
npm.cmd run build
```

结果：构建通过。

备注：在当前沙箱内运行 Vite 会触发 `spawn EPERM`，已在沙箱外重新运行并通过。构建过程中仅出现 chunk size warning，与本次 editor 初始化问题无关。

## 回归检查建议

1. 启动应用后点击 New，确认 WYSIWYG editor 不再卡在 loading。
2. 在 WYSIWYG 模式输入内容，确认标签页变为 dirty 状态。
3. 使用 `Ctrl+/` 切到源码模式再切回 WYSIWYG，确认内容仍可编辑。
4. 打开已有 Markdown 文件，确认内容能显示并继续编辑。

## 后续 UI 补充

- 标签栏末尾新增 `+` 按钮，复用现有新建文件逻辑创建一个新的未命名标签页。
- 标签栏右侧新增 Save 按钮，复用现有保存逻辑；未命名文件会先弹出保存路径。
- 标签栏右侧新增 Export 菜单，当前包含 HTML 和 PDF 两种导出入口。
- 标签页和标题栏的 dirty 标记统一为 `*`，避免编码异常导致乱码显示。

## 文件访问修补

- App 主流程的打开/保存改用项目已有的 Rust bridge 命令，不再直接使用 `@tauri-apps/plugin-fs` 读写绝对路径，避免 Tauri fs scope 导致本地文件读写失败。
- 保存和 HTML 导出会直接从当前编辑器 ref 读取最新内容，避免 Milkdown 内容回写 store 的 debounce 导致刚输入的内容没有落盘。
- HTML 导出会自动补 `.html` 后缀，并通过 Rust `save_html_file` 写入目标路径。
- 欢迎页和标签栏新增 Open Folder/Folder 入口。选择文件夹后会写入 FileExplorer 的 workspace，并通知已挂载的文件树刷新。
