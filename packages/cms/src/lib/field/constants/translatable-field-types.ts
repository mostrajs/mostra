import { FieldType } from "../../config"

/** The field types whose value is text a reader sees, the only ones a translatable column may hold. */
export const TRANSLATABLE_FIELD_TYPES: `${FieldType}`[] = [
  FieldType.TEXT,
  FieldType.TEXTAREA,
  FieldType.RICHTEXT,
  FieldType.URL,
]
