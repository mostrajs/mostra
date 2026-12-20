import type { RegistryField } from "../../admin-shared/types/field"

/**
 * Lists the JSON Schema types a schema of a field may describe: the type of the value the plugin hands
 * it, a date as its ISO text and a field of several values as a list.
 *
 * @param field - The field.
 * @returns The types, the first of them named in an error message.
 */
export const listSchemaTypes = (field: RegistryField): string[] => {
  switch (field.kind) {
    case "number":
      return ["number", "integer"]
    case "boolean":
      return ["boolean"]
    case "text_list":
      return ["array"]
    case "combobox":
    case "media":
    case "relationship":
      return field.multiple ? ["array"] : ["string"]
    case "text":
    case "url":
    case "slug":
    case "date":
    case "select":
      return ["string"]
    case "richtext":
      return ["object"]
  }
}
