import { lazy, type LazyExoticComponent } from "react"
import type { RichTextEditorRegistration } from "../../../../../admin-extensions/types/rich-text-editor"

type EditorLoader = RichTextEditorRegistration["load"]
type LazyEditor = LazyExoticComponent<
  Awaited<ReturnType<EditorLoader>>["default"]
>

/**
 * The lazy component made for each loader. One per loader, as a component made anew on each render would load
 * and mount again, and lose what was typed.
 */
const lazyEditors = new WeakMap<EditorLoader, LazyEditor>()

/**
 * Adds the lazy component of an editor's loader on its first call, and gives it back on every call.
 *
 * @param load - The loader the editor is registered with.
 * @returns The lazy component, the same for every call with the same loader.
 */
export const addLazyEditor = (load: EditorLoader): LazyEditor => {
  const known = lazyEditors.get(load)

  if (known) {
    return known
  }

  const editor = lazy(load)

  lazyEditors.set(load, editor)

  return editor
}
