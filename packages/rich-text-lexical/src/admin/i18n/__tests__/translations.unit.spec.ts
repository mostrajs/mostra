import en from "../json/en.json"
import pl from "../json/pl.json"

/** A value a text interpolates, such as `{{level}}`. */
const INTERPOLATION = /{{\s*[^}\s]+\s*}}/g

/**
 * Lists the texts of a translation tree with their keys as dotted paths.
 *
 * @param tree - The translations.
 * @param prefix - The path of the tree inside the whole.
 * @returns The keys and their texts.
 */
const listTexts = (tree: object, prefix = ""): [string, string][] =>
  Object.entries(tree).flatMap(([key, value]): [string, string][] =>
    typeof value === "object" && value !== null
      ? listTexts(value, `${prefix}${key}.`)
      : [[`${prefix}${key}`, String(value)]]
  )

/**
 * Lists each key of a translation tree with the values its text interpolates.
 *
 * @param tree - The translations.
 * @returns The values by key.
 */
const listInterpolations = (tree: object): Record<string, string[]> =>
  Object.fromEntries(
    listTexts(tree).map(([key, text]) => [key, text.match(INTERPOLATION) ?? []])
  )

describe("the editor's translations", () => {
  it("give Polish the same keys and interpolated values as English", () => {
    expect(listInterpolations(pl)).toEqual(listInterpolations(en))
  })
})
