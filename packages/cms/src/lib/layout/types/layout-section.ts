import type { ClientText } from "../../config/types/text"
import type { LayoutSectionConfig } from "../../config/types/layout"
/** A section of the Admin's form, with its position and how it is edited filled in. */
export type RegistryLayoutSection<TText = ClientText> =
  LayoutSectionConfig<TText> & {
    position: "main" | "side"
    /** What **Edit** of the section opens. A section of a list has its collection's mode, which nothing reads. */
    edit: "page" | "drawer"
    /** Whether the section is edited on the singleton's page, together with the others that share it. */
    sharesPage: boolean
  }
