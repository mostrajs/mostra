import type { ClientCollection } from "../../../../lib/collection/types/collection"
import { buildDocumentFieldSections } from "../../common/layout/utils/build-document-field-sections"
import type { SectionCard } from "../types/section-card"
import { buildSectionCard } from "./build-section-card"

/**
 * Lays a collection's fields and areas out as cards, one per section of its form, each in its column. A
 * section of areas alone has its card too.
 *
 * @param collection - The collection.
 * @returns The cards of the main column and of the side column, in the sections' order.
 */
export const listSectionCards = (
  collection: ClientCollection
): { main: SectionCard[]; side: SectionCard[] } => {
  const { main, side } = buildDocumentFieldSections(
    collection,
    collection.fields,
    collection.areas
  )

  return {
    main: main.map((section) => buildSectionCard(collection, section)),
    side: side.map((section) => buildSectionCard(collection, section)),
  }
}
