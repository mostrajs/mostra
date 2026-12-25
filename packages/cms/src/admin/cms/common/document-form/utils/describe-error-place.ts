import type { ClientCollection } from "../../../../../lib/collection/admin-shared"
import { listNamesInSection } from "./list-names-in-section"

/**
 * Names the place of a document's error by the labels an editor knows: its section's, when it has one,
 * then its field's or its area's. A label the two share is named once. An error in a block is placed at
 * the document's area, as its path gives the block's index and not its type.
 *
 * @param collection - The whole collection, so a field the form does not show is found too.
 * @param path - The error's path, such as `title` or `sections.2.heading`.
 * @returns The labels, such as `SEO, Address`, or `undefined` for a path no field or area has.
 */
export const describeErrorPlace = (
  collection: ClientCollection,
  path: string
): string | undefined => {
  const [name] = path.split(".")
  const fieldOrArea = [...collection.fields, ...collection.areas].find(
    (candidate) => candidate.name === name
  )

  if (!fieldOrArea) {
    return undefined
  }

  const section = collection.admin.sections.find((candidate) =>
    listNamesInSection(candidate).includes(name)
  )

  return section?.label && section.label !== fieldOrArea.label
    ? `${section.label}, ${fieldOrArea.label}`
    : fieldOrArea.label
}
