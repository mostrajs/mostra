import type { CSSProperties } from "react"
import type { RichTextTextFormatByKey } from "../../../../../../../shared/rich-text/types/text-format"
/** The key of a feature that adds a text format, which the toolbar toggles. */
export type TextFormatKey = keyof RichTextTextFormatByKey

/** A text format the toolbar toggles, and how its button shows it. */
export type TextFormatButtonSpec = {
  /** The feature that adds it. */
  key: TextFormatKey
  /** The translation key of the button's label. */
  labelKey: string
  /** The letters the button shows, as no icon exists for the format. */
  glyph: string
  /** The classes that draw the letters in their format, each one the dashboard holds. */
  glyphClassName?: string
  /** An inline style where the dashboard holds no class that draws the format. */
  glyphStyle?: CSSProperties
}
