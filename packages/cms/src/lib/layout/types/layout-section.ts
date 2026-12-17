import type { ClientText } from "../../config/types/text"
import type { EditMode } from "../../config/types/edit-mode"
import type { LayoutSectionConfig } from "../../config/types/layout"

/** A section of the Admin's form, with its position and how it is edited filled in. */
export type RegistryLayoutSection<TText = ClientText> =
  LayoutSectionConfig<TText> & {
    position: "main" | "side"
    /** Where the section is edited. A section of a list has its collection's mode, which nothing reads. */
    edit: EditMode
    /** Whether the section is edited on the singleton's page, together with the others that share it. */
    sharesPage: boolean
  }
