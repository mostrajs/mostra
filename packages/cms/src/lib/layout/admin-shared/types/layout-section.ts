import type {
  ClientText,
  EditMode,
  LayoutSectionConfig,
} from "../../../config/admin-shared"
import { ColumnPosition } from "../../../../shared/layout/constants/column-position"

/** A section of the Admin's form, with its position and how it is edited filled in. */
export type RegistryLayoutSection<TText = ClientText> = Omit<
  LayoutSectionConfig<TText>,
  "position" | "edit"
> & {
  position: ColumnPosition
  /** Where the section is edited. A section of a list has its collection's mode, which nothing reads. */
  edit: EditMode
  /** Whether the section is edited on the singleton's page, together with the others that share it. */
  sharesPage: boolean
}
