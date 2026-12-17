import { buildEditedDocument } from "../build-edited-document"

describe("buildEditedDocument", () => {
  it("puts the latest content over the row, an emptied field included", () => {
    expect(
      buildEditedDocument(
        { id: "trec_1", title: "Soup", notes: "Simmer" },
        { title: "Stew", notes: null }
      )
    ).toEqual({ id: "trec_1", title: "Stew", notes: null })
  })

  it("is the row without versions, and empty before the document exists", () => {
    expect(buildEditedDocument({ id: "trec_1" }, undefined)).toEqual({
      id: "trec_1",
    })
    expect(buildEditedDocument(null, null)).toEqual({})
  })
})
