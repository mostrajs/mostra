import { buildSlug } from "../build-slug"

const collection = {
  slugTransforms: { slug: (text: string) => text.toLowerCase() },
}

describe("buildSlug", () => {
  it("builds the slug from the source by the field's own transform", () => {
    expect(
      buildSlug(collection, { name: "slug", from: "title" }, { title: "Soup" })
    ).toBe("soup")
  })

  it.each([{}, { title: null }, { title: "" }])(
    "gives an empty slug for a source without text: %j",
    (document) => {
      expect(
        buildSlug(collection, { name: "slug", from: "title" }, document)
      ).toBe("")
    }
  )

  it("gives an empty slug for a field without a source", () => {
    expect(buildSlug(collection, { name: "slug" }, { title: "Soup" })).toBe("")
  })
})
