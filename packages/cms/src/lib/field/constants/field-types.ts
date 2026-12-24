import type { FieldKind } from "../admin-shared/types/field"
import type { FieldConfig } from "../../config"

/** Per field type, the kind of field it makes and the column data types it may sit on. */
export const FIELD_TYPES: Record<
  FieldConfig["type"],
  { kind: FieldKind; dataTypes: string[] }
> = {
  text: { kind: "text", dataTypes: ["text"] },
  textarea: { kind: "text", dataTypes: ["text"] },
  slug: { kind: "slug", dataTypes: ["text"] },
  media: { kind: "media", dataTypes: ["text", "array"] },
  number: { kind: "number", dataTypes: ["number", "float", "bigNumber"] },
  boolean: { kind: "boolean", dataTypes: ["boolean"] },
  date: { kind: "date", dataTypes: ["dateTime"] },
  select: { kind: "select", dataTypes: ["text", "enum"] },
  combobox: { kind: "combobox", dataTypes: ["text", "enum", "array"] },
  text_list: { kind: "text_list", dataTypes: ["array"] },
  url: { kind: "url", dataTypes: ["text"] },
  richtext: { kind: "richtext", dataTypes: ["text"] },
  // A `belongsTo`'s foreign key, which the model's description gives as a text column, or a
  // `manyToMany`'s key of ids, which it gives as an array column.
  relationship: { kind: "relationship", dataTypes: ["text", "array"] },
}

/** The field types that take a `defaultValue`. */
export const DEFAULT_VALUE_FIELD_TYPES: FieldConfig["type"][] = [
  "text",
  "textarea",
  "number",
  "boolean",
  "date",
  "select",
  "combobox",
  "text_list",
  "url",
]

/** The field types that hold free text and take a recommended length and a placeholder source. */
export const TEXT_FIELD_TYPES: FieldConfig["type"][] = ["text", "textarea"]
