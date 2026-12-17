import { buildUpdatePayload } from "../build-update-payload"

describe("buildUpdatePayload", () => {
  it("sends the values with the number of the version the form edits", () => {
    expect(buildUpdatePayload({ title: "Stew", sidebar: [] }, 3)).toEqual({
      title: "Stew",
      sidebar: [],
      mostra_base_version: 3,
    })
  })

  it("sends no version for a document without versions", () => {
    expect(buildUpdatePayload({ title: "Stew" }, null)).toEqual({
      title: "Stew",
      mostra_base_version: null,
    })
  })
})
