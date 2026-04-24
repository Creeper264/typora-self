# Bug Fix Plan - Milkdown Editor "Loading Editor" Issue

## Problem
After launching `npm run tauri:dev`, the app window appears but clicking "New" or "Open" shows "Loading editor..." indefinitely. The Milkdown editor never initializes.

## Current State
- Commit: 5fe2fc0 (fix: resolve app crash and blank content issues)
- Frontend builds successfully (`npm run build` passes)
- Rust backend compiles successfully (`cargo check` passes)
- App launches and shows welcome screen
- Clicking "New" or "Open" creates a tab but editor stays at "Loading editor..."

## Root Cause Analysis (to investigate)

### Most Likely: Milkdown `useEditor` API mismatch
The `useEditor` hook from `@milkdown/react` v7 expects a callback that returns `Editor | CrepeBuilder | undefined`, and it handles calling `.create()` internally. However:

1. **Possible issue**: `Editor.make()` returns a builder, not an Editor instance. The callback may need to call `.create()` before returning, or return the builder differently.

2. **Possible issue**: The `MilkdownProvider` + `useEditor` pattern may not be correct for v7. Need to check the official example for `@milkdown/react` v7.

3. **Possible issue**: `defaultValueCtx` may not work as expected - the editor might not have content injected properly.

### Debug Steps
1. Add `console.log` in `useEditor` callback to verify it's being called
2. Check browser DevTools console for errors when editor loads
3. Verify `get()` returns an Editor after `loading` becomes false
4. Test with a minimal Milkdown setup (no plugins except commonmark)

### Alternative Approach (if Milkdown API is wrong)
If the React integration is fundamentally broken, consider:
- Using `@milkdown/crepe` which provides a higher-level API
- Using vanilla JS Milkdown with a React ref wrapper
- Falling back to a simple contenteditable div as MVP

## Files to Modify
- `src/components/editor/MilkdownEditor.tsx` - Main editor component
- `src/App.tsx` - Editor integration
- `src/main.tsx` - Check CSS imports

## Reference Links to Check
- https://milkdown.dev/docs/guide/react
- https://github.com/Milkdown/milkdown/tree/main/packages/react
- https://milkdown.dev/docs/guide/getting-started

## Related Issues
- File open/save now uses Tauri plugins directly (working)
- Tab system creates tabs properly (working)
- The issue is purely in Milkdown editor initialization
