import type { TextFormatType } from "lexical"
import { FEATURE_DEFINITIONS } from "../../../../../../../shared/rich-text/features/feature-definitions"
import type { TextFormatKey } from "../types/text-format"

/**
 * Gets Lexical's name of the format a format feature adds, which is not always its key: `inlineCode`
 * adds `code`.
 *
 * @param key - The format feature's key.
 * @returns Lexical's name of the format.
 * @throws When the feature's definition names no format, which every format feature does.
 */
export const getTextFormat = (key: TextFormatKey): TextFormatType => {
  const { textFormat } = FEATURE_DEFINITIONS[key]

  if (!textFormat) {
    throw new Error(`The rich text feature "${key}" names no text format`)
  }

  return textFormat
}
