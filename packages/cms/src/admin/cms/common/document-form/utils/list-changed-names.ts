import { isSameValue } from "../../../../../lib/field/admin-shared"
import { normalizeEmptyValue } from "../../field/utils/normalize-empty-value"

/**
 * Lists the fields and areas the editor changed since the form opened or was last saved. They are compared by
 * content, so a change the editor undid is none. Every empty value is the same one.
 *
 * A slug the form filled by itself is no change while none is stored, as the server fills it too.
 * Once one is stored, the editor emptied it first, and the new slug has to be sent.
 *
 * @param formValues - The form's values, or some of them.
 * @param savedValues - The values the form opened with or last saved.
 * @param autoFilled - Per field, the value the form wrote itself last.
 * @returns The names, in the values' order, empty when nothing changed.
 */
export const listChangedNames = (
  formValues: Record<string, unknown>,
  savedValues: Record<string, unknown>,
  autoFilled: Record<string, string>
): string[] =>
  Object.keys(formValues).filter((name) => {
    const value = normalizeEmptyValue(formValues[name]) ?? null
    const saved = normalizeEmptyValue(savedValues[name]) ?? null

    if (saved === null && value !== null && value === autoFilled[name]) {
      return false
    }

    return !isSameValue(value, saved)
  })
