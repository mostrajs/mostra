import { prepareManyToManyRead } from "../prepare-many-to-many-read"

const RELATIONS = { tag_ids: "tags" }

describe("prepareManyToManyRead", () => {
  it("answers a relation's ids under its key of ids, sorted", () => {
    expect(
      prepareManyToManyRead(RELATIONS, {
        id: "trec_1",
        tags: [{ id: "ttag_2" }, { id: "ttag_1" }],
      })
    ).toEqual({ id: "trec_1", tag_ids: ["ttag_1", "ttag_2"] })
  })

  it("answers an empty list for a relation without rows", () => {
    expect(
      prepareManyToManyRead(RELATIONS, { id: "trec_1", tags: [] })
    ).toEqual({ id: "trec_1", tag_ids: [] })
  })

  it("leaves a document whose read did not load the relation as it is", () => {
    const row = { id: "trec_1", title: "Soup" }

    expect(prepareManyToManyRead(RELATIONS, row)).toEqual(row)
  })

  it("leaves the row it was given unchanged", () => {
    const row = { id: "trec_1", tags: [{ id: "ttag_1" }] }

    prepareManyToManyRead(RELATIONS, row)

    expect(row).toEqual({ id: "trec_1", tags: [{ id: "ttag_1" }] })
  })
})
