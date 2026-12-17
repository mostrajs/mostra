import { omitKeys } from "../omit-keys"

describe("omitKeys", () => {
  it("copies a row without the given keys, the ones it does not have included", () => {
    const row = { id: "trec_1", title: "Soup", notes: undefined }

    expect(omitKeys(row, ["id", "slug"])).toStrictEqual({
      title: "Soup",
      notes: undefined,
    })
    expect(row).toHaveProperty("id", "trec_1")
  })
})
