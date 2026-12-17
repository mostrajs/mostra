import type { ClientCollection } from "../../../../lib/collection/types/collection"
import { listSectionNames } from "./list-section-names"

/**
 * Reduces a collection to the sections a form edits, with the fields and areas they hold. So the form's
 * defaults, schema and body leave every other section out.
 *
 * @param collection - The collection.
 * @param keys - The keys of the sections the form edits, or every section when left out.
 * @returns The reduced collection, or the collection itself without `keys`.
 */
export const pickFormSections = (
  collection: ClientCollection,
  keys?: string[]
): ClientCollection => {
  if (!keys) {
    return collection
  }

  const sections = collection.admin.sections.filter(({ key }) =>
    keys.includes(key)
  )
  const names = sections.flatMap((section) => listSectionNames(section))

  return {
    ...collection,
    admin: { ...collection.admin, sections },
    fields: collection.fields.filter(({ name }) => names.includes(name)),
    areas: collection.areas.filter(({ name }) => names.includes(name)),
  }
}
