import type { Field } from "../../../../../lib/field/admin-shared"
import { FieldType } from "../../../../../lib/config/admin-shared"

/**
 * Picks the slugs the server filled in a save: those the form saved empty or left out, and the saved
 * document has.
 *
 * @param fields - The form's fields.
 * @param savedValues - The form's values as it saved them.
 * @param document - The document the save answered.
 * @returns The slugs, by field name.
 */
export const pickFilledSlugs = (
  fields: Field[],
  savedValues: Record<string, unknown>,
  document: Record<string, unknown>
): Record<string, string> =>
  Object.fromEntries(
    fields.flatMap(({ name, kind }) => {
      const slug = document[name]

      return kind === FieldType.SLUG &&
        !savedValues[name] &&
        typeof slug === "string" &&
        slug
        ? [[name, slug]]
        : []
    })
  )
