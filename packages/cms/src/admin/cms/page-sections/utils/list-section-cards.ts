import { collectLayoutNames } from "../../../components/manager-form-fields/layout/utils/collect-layout-names"
import type { ClientCollection } from "../../../../lib/collection/types/collection"
import type { Field } from "../../../../lib/field/types/field"
import {
  type DocumentFieldSection,
  sectionDocumentFields,
} from "../../common/utils/section-document-fields"

/**
 * One card of a singleton on its route's page: a section of the singleton's form, and the fields it
 * shows in order, read-only.
 */
export type SectionCard = {
  /** The section's `key`. */
  key: string
  /** The section's heading, which a singleton's section always has. */
  label?: string
  description?: string
  fields: Field[]
}

/**
 * Lays a collection's fields out as cards, one per `details` section of its form, each in its column.
 *
 * @param collection - The collection.
 * @returns The cards of the main column and of the side column, in the sections' order.
 */
export const listSectionCards = (
  collection: ClientCollection
): { main: SectionCard[]; side: SectionCard[] } => {
  const { main, side } = sectionDocumentFields(collection, collection.fields)

  /**
   * Turns a section of the form into its card, with the fields its layout holds, in the order shown.
   *
   * @param section - The section.
   * @returns The card.
   */
  const toCard = (section: DocumentFieldSection): SectionCard => ({
    key: section.key,
    label: section.label,
    description: section.description,
    fields: collectLayoutNames(section.layout).flatMap((name) =>
      collection.fields.filter((field) => field.name === name)
    ),
  })

  return { main: main.map(toCard), side: side.map(toCard) }
}
