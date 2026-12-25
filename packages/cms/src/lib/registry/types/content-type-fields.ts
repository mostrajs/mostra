import type { RegistryField } from "../../field"

/** A collection's or a block type's fields, with the path of its config for an error's message. */
export type ContentTypeFields = {
  path: string
  fields: RegistryField[]
}
