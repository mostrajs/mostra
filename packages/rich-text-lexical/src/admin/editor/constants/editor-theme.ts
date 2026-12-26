import type { EditorThemeClasses } from "lexical"

/**
 * The classes of what every field renders, whatever its features: the paragraph. The features bring
 * the rest (`buildEditorTheme`). Each is a class the dashboard's own styles hold, from Medusa's design
 * system, as the Admin's Tailwind never reads a plugin's built bundle; a `cms-rich-text-*` class is
 * the plugin's own, drawn by a rule of the editor's `style` element, where the dashboard holds none.
 * Lexical renders bold, inline code, subscript and superscript as `strong`, `code`, `sub` and `sup`,
 * which the dashboard's base styles draw.
 */
export const CORE_THEME: EditorThemeClasses = {
  paragraph: "cms-rich-text-paragraph mb-2",
}

/**
 * The rules of the core's own classes. The editor renders them in a `style` element, as the Admin's
 * Tailwind generates no class only the plugin uses. Each class is the plugin's own, so its rule reaches
 * nothing else on the page. The last paragraph drops its bottom margin; the dashboard holds no
 * `last:mb-0`.
 */
export const CORE_STYLES = [
  ".cms-rich-text-paragraph:last-child { margin-bottom: 0; }",
]
