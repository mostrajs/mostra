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

  it("fills a key of ids only when a store selection names it", () => {
    const row = { id: "trec_1", tags: [{ id: "ttag_1" }] }

    expect(
      prepareManyToManyRead(RELATIONS, row, {
        columns: ["id", "tag_ids"],
        relations: {},
      })
    ).toEqual({ id: "trec_1", tag_ids: ["ttag_1"] })
    expect(
      prepareManyToManyRead(RELATIONS, row, { columns: ["id"], relations: {} })
    ).toEqual({ id: "trec_1" })
  })

  it("keeps a relation's rows when a store selection names the relation", () => {
    const tags = [
      { id: "ttag_2", name: "Stew" },
      { id: "ttag_1", name: "Soup" },
    ]

    expect(
      prepareManyToManyRead(
        RELATIONS,
        { id: "trec_1", tags },
        { columns: ["id", "tag_ids"], relations: { tags: ["id", "name"] } }
      )
    ).toEqual({ id: "trec_1", tag_ids: ["ttag_1", "ttag_2"], tags })
  })

  it("leaves the row it was given unchanged", () => {
    const row = { id: "trec_1", tags: [{ id: "ttag_1" }] }

    prepareManyToManyRead(RELATIONS, row)

    expect(row).toEqual({ id: "trec_1", tags: [{ id: "ttag_1" }] })
  })
})
