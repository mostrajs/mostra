import { normalizeEmptyValue } from "../../field/utils/normalize-empty-value"

/**
 * Turns every emptied input of a document or of one block into `null`. An area stays a list, an empty one
 * included.
 *
 * @param owner - The document or the block.
 * @param areas - Its areas.
 * @returns The copy.
 */
export const normalizeOwnValues = (
  owner: Record<string, unknown>,
  areas: { name: string }[]
): Record<string, unknown> => {
  const areaNames = areas.map(({ name }) => name)

  return Object.fromEntries(
    Object.entries(owner).map(([name, value]) => [
      name,
      areaNames.includes(name) ? value : normalizeEmptyValue(value),
    ])
  )
}
