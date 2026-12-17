import { pickKeys } from "../pick-keys"

describe("pickKeys", () => {
  it("copies the keys the row has, an empty value included, and leaves the rest out", () => {
    const row = { id: "trec_1", title: null, rank: 2 }

    expect(pickKeys(row, ["id", "title", "slug"])).toEqual({
      id: "trec_1",
      title: null,
    })
    expect(row).toEqual({ id: "trec_1", title: null, rank: 2 })
  })
})
