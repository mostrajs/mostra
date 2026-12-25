import type { FieldKind } from "../admin-shared/types/field"
import { FieldType } from "../../config"

/** Per field type, the kind of field it makes and the column data types it may sit on. */
export const FIELD_TYPES: Record<
  FieldType,
  { kind: FieldKind; dataTypes: string[] }
> = {
  [FieldType.TEXT]: { kind: FieldType.TEXT, dataTypes: ["text"] },
  [FieldType.TEXTAREA]: { kind: FieldType.TEXT, dataTypes: ["text"] },
  [FieldType.SLUG]: { kind: FieldType.SLUG, dataTypes: ["text"] },
  [FieldType.MEDIA]: { kind: FieldType.MEDIA, dataTypes: ["text", "array"] },
  [FieldType.NUMBER]: {
    kind: FieldType.NUMBER,
    dataTypes: ["number", "float", "bigNumber"],
  },
  [FieldType.BOOLEAN]: { kind: FieldType.BOOLEAN, dataTypes: ["boolean"] },
  [FieldType.DATE]: { kind: FieldType.DATE, dataTypes: ["dateTime"] },
  [FieldType.SELECT]: { kind: FieldType.SELECT, dataTypes: ["text", "enum"] },
  [FieldType.COMBOBOX]: {
    kind: FieldType.COMBOBOX,
    dataTypes: ["text", "enum", "array"],
  },
  [FieldType.TEXT_LIST]: { kind: FieldType.TEXT_LIST, dataTypes: ["array"] },
  [FieldType.URL]: { kind: FieldType.URL, dataTypes: ["text"] },
  [FieldType.RICHTEXT]: { kind: FieldType.RICHTEXT, dataTypes: ["text"] },
  // A `belongsTo`'s foreign key, which the model's description gives as a text column, or a
  // `manyToMany`'s key of ids, which it gives as an array column.
  [FieldType.RELATIONSHIP]: {
    kind: FieldType.RELATIONSHIP,
    dataTypes: ["text", "array"],
  },
}

/** The field types that take a `defaultValue`. */
export const DEFAULT_VALUE_FIELD_TYPES: `${FieldType}`[] = [
  FieldType.TEXT,
  FieldType.TEXTAREA,
  FieldType.NUMBER,
  FieldType.BOOLEAN,
  FieldType.DATE,
  FieldType.SELECT,
  FieldType.COMBOBOX,
  FieldType.TEXT_LIST,
  FieldType.URL,
]

/** The field types that hold free text and take a recommended length and a placeholder source. */
export const TEXT_FIELD_TYPES: `${FieldType}`[] = [
  FieldType.TEXT,
  FieldType.TEXTAREA,
]
