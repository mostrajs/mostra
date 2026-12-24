import { buildDocumentGraphConfig } from "../build-document-graph-config"

describe("buildDocumentGraphConfig", () => {
  it("reads the collection's entity with the read's fields and the filters", () => {
    expect(
      buildDocumentGraphConfig(
        { key: "TestPost" },
        { fields: ["*"], withAreas: false },
        { id: "tpost_1" }
      )
    ).toEqual({
      entity: "test_post",
      fields: ["*"],
      filters: { id: "tpost_1" },
    })
  })

  it("adds the read's Query context when it has one", () => {
    const context = { tags: { mostra_status: "published" } }

    expect(
      buildDocumentGraphConfig(
        { key: "TestPost" },
        { fields: ["tags.name"], withAreas: false, context },
        {}
      ).context
    ).toEqual(context)
  })
})
