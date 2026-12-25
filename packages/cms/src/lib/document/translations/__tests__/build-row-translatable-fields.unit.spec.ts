import { buildRowTranslatableFields } from "../build-row-translatable-fields"

describe("buildRowTranslatableFields", () => {
  it("keys the translatable fields of each row's model by row id", () => {
    const rows = [
      { id: "tpost_1", reference: "test_post" },
      { id: "tcard_1", reference: "test_card" },
    ]

    expect(
      buildRowTranslatableFields(rows, { test_post: ["title", "excerpt"] })
    ).toEqual({ tpost_1: ["title", "excerpt"], tcard_1: [] })
  })
})
