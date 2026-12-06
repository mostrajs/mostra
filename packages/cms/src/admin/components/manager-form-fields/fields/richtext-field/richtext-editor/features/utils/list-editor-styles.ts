import { CORE_STYLES } from "../../constants/editor-theme"
import { EDITOR_FEATURES } from "../editor-features"

/**
 * Lists the CSS rules of the editor's own theme classes: the core's, and those every registered
 * feature brings, whatever the field allows, so a stored document shows as it is.
 *
 * @returns The rules, for the editor's `style` element.
 */
export const listEditorStyles = (): string[] => [
  ...CORE_STYLES,
  ...Object.values(EDITOR_FEATURES).flatMap(({ styles }) => styles ?? []),
]
