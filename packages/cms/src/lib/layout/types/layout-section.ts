import type { ClientText } from "../../config/types/text"
import type { LayoutSectionConfig } from "../../config/types/layout"
/** A section of the Admin's form, with its position filled in. */
export type RegistryLayoutSection<TText = ClientText> =
  LayoutSectionConfig<TText> & {
    position: "main" | "side"
  }
