import type { RichTextFormat } from "../../config"

/** The functions every `RichTextFormat` has. */
export const FORMAT_FUNCTIONS = [
  "parse",
  "isDocument",
  "isEmpty",
  "findError",
  "formatPlainText",
] as const satisfies (keyof RichTextFormat)[]
