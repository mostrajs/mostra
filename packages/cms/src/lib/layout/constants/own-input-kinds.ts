import { FieldType } from "../../config"
import type { FieldKind } from "../../field"

/**
 * The field kinds whose input carries behaviour the CMS owns, so no component draws it; a `richtext`
 * value is a document, not the plain value a component edits.
 */
export const OWN_INPUT_KINDS: FieldKind[] = [
  FieldType.SLUG,
  FieldType.MEDIA,
  FieldType.RICHTEXT,
]
