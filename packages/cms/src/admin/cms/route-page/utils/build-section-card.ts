import { collectLayoutNames } from "../../../components/manager-form-fields/layout/utils/collect-layout-names"
import type { ClientCollection } from "../../../../lib/collection/types/collection"
import type { DocumentFieldSection } from "../../common/layout/utils/build-document-field-sections"
import type { SectionCard } from "../types/section-card"

/**
 * Builds the card of a section of the form, with the fields of its layout and its areas in the order shown.
 *
 * @param collection - The collection.
 * @param section - The section.
 * @returns The card.
 */
export const buildSectionCard = (
  collection: ClientCollection,
  {
    key,
    label,
    description,
    layout,
    areas,
    edit,
    sharesPage,
  }: DocumentFieldSection
): SectionCard => {
  const fields = collectLayoutNames(layout).flatMap((name) =>
    collection.fields.filter((field) => field.name === name)
  )

  return { key, label, description, fields, areas, edit, sharesPage }
}
