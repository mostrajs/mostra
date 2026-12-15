import type { ClientCollection } from "../../../../../lib/collection/types/collection"
import { pickChangedScopes } from "../pick-changed-scopes"

/** Two scopes: the basics with an area, and the delivery with the slug. */
const collection = {
  validationScopes: [
    { names: ["title", "note", "cover", "sections"] },
    { names: ["slug", "days"] },
  ],
  areas: [{ name: "sections" }],
} as unknown as ClientCollection

const saved = {
  title: "Soup",
  note: "",
  cover: "",
  slug: "",
  days: null,
  sections: [{ id: "blk_1", mostra_block_type: "step", heading: "Cut" }],
}

/**
 * Picks the changed scopes of the saved values with some changed.
 *
 * @param changes - The editor's changes.
 * @param autoFilled - The values the form wrote itself.
 * @returns The picked values.
 */
const pick = (
  changes: Partial<Record<keyof typeof saved, unknown>>,
  autoFilled: Record<string, string> = {}
) => pickChangedScopes(collection, { ...saved, ...changes }, saved, autoFilled)

describe("pickChangedScopes", () => {
  it("picks the changed scope whole, its empty fields included, and no other", () => {
    expect(pick({ title: "Stew" })).toEqual({
      title: "Stew",
      note: "",
      cover: "",
    })
  })

  it("picks each changed scope", () => {
    expect(Object.keys(pick({ title: "Stew", days: 2 }))).toEqual([
      "title",
      "note",
      "cover",
      "slug",
      "days",
    ])
  })

  it("picks every field and no unchanged area when nothing changed or a change was undone", () => {
    const fields = { title: "Soup", note: "", cover: "", slug: "", days: null }

    expect(pick({})).toEqual(fields)
    expect(pick({ title: "Soup" })).toEqual(fields)
  })

  it("counts a chosen file as a change", () => {
    expect(pick({ cover: "pending:1" })).toEqual({
      title: "Soup",
      note: "",
      cover: "pending:1",
    })
  })

  it("picks a changed area with the fields of its scope", () => {
    const sections = [{ ...saved.sections[0], heading: "Chop" }]

    expect(pick({ sections })).toEqual({
      title: "Soup",
      note: "",
      cover: "",
      sections,
    })
  })

  it("leaves the scope of a slug the form filled out of a change of its source", () => {
    expect(pick({ title: "Stew", slug: "stew" }, { slug: "stew" })).toEqual({
      title: "Stew",
      note: "",
      cover: "",
    })
  })

  it("picks the scope of a slug the editor typed", () => {
    expect(pick({ slug: "my-stew" }, { slug: "stew" })).toEqual({
      slug: "my-stew",
      days: null,
    })
  })

  it("picks only the names the form holds of a scope that goes beyond it", () => {
    expect(
      pickChangedScopes(collection, { title: "Stew" }, { title: "Soup" }, {})
    ).toEqual({ title: "Stew" })
  })
})
