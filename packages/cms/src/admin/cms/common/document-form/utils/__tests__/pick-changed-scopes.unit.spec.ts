import type { ClientCollection } from "../../../../../../lib/collection/admin-shared/types/collection"
import { pickChangedScopes } from "../pick-changed-scopes"

/** Three scopes: the basics with an area, the delivery, and the slug. */
const collection = {
  validationScopes: [
    { names: ["title", "note", "cover", "sections"] },
    { names: ["days"] },
    { names: ["slug"] },
  ],
  areas: [{ name: "sections" }],
} as unknown as ClientCollection

const saved = {
  title: "Hello",
  note: "",
  cover: "",
  slug: "",
  days: null,
  sections: [{ id: "blk_1", mostra_block_type: "card_grid", title: "Intro" }],
}

/**
 * Picks the changed scopes of the saved values with some changed.
 *
 * @param changes - The editor's changes.
 * @param autoFilled - The values the form wrote itself.
 * @returns The picked values.
 */
const pickScopes = (
  changes: Partial<Record<keyof typeof saved, unknown>>,
  autoFilled: Record<string, string> = {}
) => pickChangedScopes(collection, { ...saved, ...changes }, saved, autoFilled)

describe("pickChangedScopes", () => {
  it("picks the changed scope whole, its empty fields included, and no other", () => {
    expect(pickScopes({ title: "Welcome" })).toEqual({
      title: "Welcome",
      note: "",
      cover: "",
    })
  })

  it("picks each changed scope", () => {
    expect(Object.keys(pickScopes({ title: "Welcome", days: 2 }))).toEqual([
      "title",
      "note",
      "cover",
      "days",
    ])
  })

  it("picks every field and no unchanged area when nothing changed or a change was undone", () => {
    const fields = { title: "Hello", note: "", cover: "", slug: "", days: null }

    expect(pickScopes({})).toEqual(fields)
    expect(pickScopes({ title: "Hello" })).toEqual(fields)
  })

  it("counts a chosen file as a change", () => {
    expect(pickScopes({ cover: "pending:1" })).toEqual({
      title: "Hello",
      note: "",
      cover: "pending:1",
    })
  })

  it("picks a changed area with the fields of its scope", () => {
    const sections = [{ ...saved.sections[0], title: "Outro" }]

    expect(pickScopes({ sections })).toEqual({
      title: "Hello",
      note: "",
      cover: "",
      sections,
    })
  })

  it("leaves a slug the form filled out of a change of its source", () => {
    expect(
      pickScopes({ title: "Welcome", slug: "welcome" }, { slug: "welcome" })
    ).toEqual({
      title: "Welcome",
      note: "",
      cover: "",
    })
  })

  it("picks a slug the editor typed alone", () => {
    expect(pickScopes({ slug: "my-welcome" }, { slug: "welcome" })).toEqual({
      slug: "my-welcome",
    })
  })

  it("picks only the names the form holds of a scope that goes beyond it", () => {
    expect(
      pickChangedScopes(
        collection,
        { title: "Welcome" },
        { title: "Hello" },
        {}
      )
    ).toEqual({ title: "Welcome" })
  })
})
