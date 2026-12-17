import type { RegistryField } from "../../field/types/field"

/** A media field of a document or of one of its blocks, with the values it has. */
export type MediaSlot = {
  field: RegistryField
  /** The field's path in the document: `cover`, `sections.2.image`, `sections.2.tips.0.image`. */
  path: string
  /** The field's values, in their order: one for a single file, the texts only, none empty. */
  values: string[]
}
