import { formatSuffixedValue } from "./suffixed-value"

/**
 * Formats the first of `<base>`, `<base>-2`, `<base>-3` that live documents do not hold.
 *
 * @param base - The value wanted, such as a slug built from a title.
 * @param takenValues - The values live documents hold among the base and its suffixed forms.
 * @returns The base when it is free, otherwise the first free suffixed form.
 */
export const formatFreeValue = (
  base: string,
  takenValues: string[]
): string => {
  let candidate = base

  for (let suffix = 2; takenValues.includes(candidate); suffix++) {
    candidate = formatSuffixedValue(base, suffix)
  }

  return candidate
}
