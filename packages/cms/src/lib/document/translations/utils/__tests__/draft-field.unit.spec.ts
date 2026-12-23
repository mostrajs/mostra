import { formatDraftField, parseDraftField } from "../draft-field"

describe("formatDraftField", () => {
  it("names a field by its row id and its name", () => {
    expect(formatDraftField("tpost_1", "title")).toBe("tpost_1.title")
  })
})

describe("parseDraftField", () => {
  it("gives back the row id and the field formatDraftField wrote", () => {
    expect(parseDraftField(formatDraftField("tpost_1", "title"))).toEqual([
      "tpost_1",
      "title",
    ])
  })

  it("ends the row id at the first dot", () => {
    expect(parseDraftField("tpost_1.seo.title")).toEqual([
      "tpost_1",
      "seo.title",
    ])
  })
})
