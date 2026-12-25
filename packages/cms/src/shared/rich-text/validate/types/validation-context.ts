import type { RichTextSettings } from "../../types/settings"
import type { RichTextError } from "./validation-error"

/** What checking one document reads at every node, and the errors it collects. */
export type ValidationContext = {
  settings: RichTextSettings
  /** The bits of `format` the field's features allow. */
  allowedFormatBits: number
  errors: RichTextError[]
}
