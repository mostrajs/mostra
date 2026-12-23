import { prepareTranslatableFields } from "../prepare-translatable-fields"

describe("prepareTranslatableFields", () => {
  const fields = [
    { name: "title", translatable: true },
    { name: "subtitle", translatable: true },
    { name: "slug", translatable: false },
  ]

  it("keeps a field translatable only when the settings list it", () => {
    expect(
      prepareTranslatableFields("post", fields, {
        post: ["title", "slug"],
      }).map(({ name, translatable }) => [name, translatable])
    ).toEqual([
      ["title", true],
      ["subtitle", false],
      ["slug", false],
    ])
  })

  it("marks no field of a model without settings", () => {
    expect(
      prepareTranslatableFields("post", fields, {}).some(
        ({ translatable }) => translatable
      )
    ).toBe(false)
  })
})
