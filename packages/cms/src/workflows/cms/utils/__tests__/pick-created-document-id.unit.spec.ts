import { pickCreatedDocumentId } from "../pick-created-document-id"

describe("pickCreatedDocumentId", () => {
  it("picks the id of the first row the create writes, the document's", () => {
    expect(
      pickCreatedDocumentId({
        create: [
          { serviceKey: "testPost", rows: [{ id: "tpost_1" }] },
          { serviceKey: "mostraArea", rows: [{ id: "area_1" }] },
        ],
        update: [],
        delete: [],
      })
    ).toBe("tpost_1")
  })
})
