import type { RegistryArea } from "../../../../lib/area/types/area"
import type { Field } from "../../../../lib/field/types/field"
import type { DocumentFieldSection } from "../../common/layout/utils/build-document-field-sections"

/**
 * One card of a singleton on its route's page: a section of the singleton's form, and the fields and
 * areas it shows in order, read-only.
 */
export type SectionCard = {
  /** The section's `key`. */
  key: string
  /** The section's heading, which a singleton's section always has. */
  label?: string
  description?: string
  fields: Field[]
  areas: RegistryArea<string>[]
} & Pick<DocumentFieldSection, "edit" | "sharesPage">
