import type { ClientCollection } from "../../../../../lib/collection/admin-shared"
import { listCheckedNames } from "../../../../../lib/document/admin-shared"
import { listChangedNames } from "./list-changed-names"

/**
 * Picks the part of a form's values a save checks and sends: the fields of each validation scope the editor
 * changed. The empty ones are included, so the server sees what the editor sees. When nothing changed, it
 * picks every field the form shows, so an untouched form with an empty required field does not pass.
 *
 * An area is picked only when its own blocks changed, so the server keeps the rows of any other.
 *
 * @param collection - The collection, reduced to what the form edits.
 * @param formValues - The form's values.
 * @param savedValues - The values the form opened with or last saved.
 * @param autoFilled - Per field, the value the form wrote itself last.
 * @returns The picked values, by name.
 */
export const pickChangedScopes = (
  {
    validationScopes,
    areas,
  }: Pick<ClientCollection, "validationScopes" | "areas">,
  formValues: Record<string, unknown>,
  savedValues: Record<string, unknown>,
  autoFilled: Record<string, string>
): Record<string, unknown> => {
  const changed = listChangedNames(formValues, savedValues, autoFilled)
  const checked = changed.length
    ? listCheckedNames(validationScopes, changed)
    : Object.keys(formValues)

  return Object.fromEntries(
    Object.entries(formValues).filter(
      ([name]) =>
        checked.includes(name) &&
        (changed.includes(name) || !areas.some((area) => area.name === name))
    )
  )
}
