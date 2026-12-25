import type { EditorThemeClasses } from "lexical"
import { isRecord } from "../../../../../../../../shared/object/is-record"
import { CORE_THEME } from "../../constants/editor-theme"
import { EDITOR_FEATURES } from "../editor-features"

/**
 * Tells whether a theme value is a group of classes, such as `heading` or `list`, rather than a class.
 *
 * @param value - The value.
 * @returns Whether it is an object.
 */
const isThemeGroup = (value: unknown): value is EditorThemeClasses =>
  isRecord(value)

/**
 * Merges one theme into another: a group both hold, such as `list`, is merged in turn, and any other
 * key is taken from the second.
 *
 * @param base - The theme so far.
 * @param added - The theme to merge in.
 * @returns The merged theme.
 */
const buildMergedTheme = (
  base: EditorThemeClasses,
  added: EditorThemeClasses
): EditorThemeClasses =>
  Object.entries(added).reduce<EditorThemeClasses>(
    (merged, [themeKey, classes]) => ({
      ...merged,
      [themeKey]:
        isThemeGroup(merged[themeKey]) && isThemeGroup(classes)
          ? buildMergedTheme(merged[themeKey], classes)
          : classes,
    }),
    base
  )

/**
 * Builds the classes Lexical gives what the editor renders: the core's, and those every registered
 * feature brings, whatever the field allows, so a stored document shows as it is.
 *
 * @returns The editor's theme.
 */
export const buildEditorTheme = (): EditorThemeClasses =>
  Object.values(EDITOR_FEATURES).reduce<EditorThemeClasses>(
    (theme, { theme: added }) =>
      added ? buildMergedTheme(theme, added) : theme,
    CORE_THEME
  )
