import { buildPendingMediaValue } from "@mostrajs/admin-ui/shared"
import { pickChangedScopes } from "../pick-changed-scopes"
import { buildSavedValues } from "../build-saved-values"

describe("buildSavedValues", () => {
  it("takes the sent values in the form's shape, and keeps the saved ones of what was not sent", () => {
    expect(
      buildSavedValues(
        { title: "Soup", note: "Hot", slug: "" },
        { title: "Stew", note: "", slug: "stew" },
        { title: "Stew", note: null }
      )
    ).toEqual({ title: "Stew", note: "", slug: "" })
  })

  it("puts the stored value of an uploaded file in place of the chosen one, at any depth", () => {
    expect(
      buildSavedValues(
        {},
        {
          cover: buildPendingMediaValue(),
          gallery: ["a.png", buildPendingMediaValue()],
          sections: [{ heading: "", image: buildPendingMediaValue() }],
        },
        {
          cover: "cover.png",
          gallery: ["a.png", "b.png"],
          sections: [{ heading: null, image: "c.png" }],
        }
      )
    ).toEqual({
      cover: "cover.png",
      gallery: ["a.png", "b.png"],
      sections: [{ heading: "", image: "c.png" }],
    })
  })

  it("makes the next save send only what changed since", () => {
    const collection = {
      validationScopes: [{ names: ["title"] }, { names: ["days"] }],
      areas: [],
    }
    const opened = { title: "Soup", days: null }
    const first = { title: "Stew", days: null }
    const sent = pickChangedScopes(collection, first, opened, {})
    const saved = buildSavedValues(opened, first, sent)

    expect(
      pickChangedScopes(collection, { title: "Stew", days: 2 }, saved, {})
    ).toEqual({ days: 2 })
  })
})
