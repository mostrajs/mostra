import type { RegistryField } from "../../admin-shared/types/field"
import { FieldType } from "../../../config"

/**
 * Lists the JSON Schema types a schema of a field may describe: the type of the value the plugin hands
 * it, a date as its ISO text and a field of several values as a list.
 *
 * @param field - The field.
 * @returns The types, the first of them named in an error message.
 */
export const listSchemaTypes = (field: RegistryField): string[] => {
  switch (field.kind) {
    case FieldType.NUMBER:
      return ["number", "integer"]
    case FieldType.BOOLEAN:
      return ["boolean"]
    case FieldType.TEXT_LIST:
      return ["array"]
    case FieldType.COMBOBOX:
    case FieldType.MEDIA:
    case FieldType.RELATIONSHIP:
      return field.multiple ? ["array"] : ["string"]
    case FieldType.TEXT:
    case FieldType.URL:
    case FieldType.SLUG:
    case FieldType.DATE:
    case FieldType.SELECT:
      return ["string"]
    case FieldType.RICHTEXT:
      return ["object"]
  }
}
