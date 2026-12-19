import { mapRelatedDocuments } from "../map-related-documents"

/**
 * Turns a related document into its id alone.
 *
 * @param document - The related document.
 * @returns Its id.
 */
const pickId = (document: Record<string, unknown>) => ({ id: document.id })

describe("mapRelatedDocuments", () => {
  it("turns the one document of a belongsTo", () => {
    expect(mapRelatedDocuments({ id: "ttag_1", name: "Soup" }, pickId)).toEqual(
      { id: "ttag_1" }
    )
  })

  it("turns each document of a list", () => {
    expect(
      mapRelatedDocuments(
        [
          { id: "ttag_1", name: "Soup" },
          { id: "ttag_2", name: "Stew" },
        ],
        pickId
      )
    ).toEqual([{ id: "ttag_1" }, { id: "ttag_2" }])
  })

  it("leaves null as it is", () => {
    expect(mapRelatedDocuments(null, pickId)).toBeNull()
  })
})
