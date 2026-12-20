import { prepareManyToManyWrite } from "../prepare-many-to-many-write"

const RELATIONS = { tag_ids: "tags" }

describe("prepareManyToManyWrite", () => {
  it("writes a key of ids under its relation", () => {
    expect(
      prepareManyToManyWrite(RELATIONS, {
        title: "Soup",
        tag_ids: ["ttag_1", "ttag_2"],
      })
    ).toEqual({ title: "Soup", tags: ["ttag_1", "ttag_2"] })
  })

  it("clears the relation for an empty list or null", () => {
    expect(prepareManyToManyWrite(RELATIONS, { tag_ids: [] })).toEqual({
      tags: [],
    })
    expect(prepareManyToManyWrite(RELATIONS, { tag_ids: null })).toEqual({
      tags: [],
    })
  })

  it("leaves the relation out when the values leave its key out", () => {
    expect(prepareManyToManyWrite(RELATIONS, { title: "Soup" })).toEqual({
      title: "Soup",
    })
  })
})
