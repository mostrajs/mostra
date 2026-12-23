import { formatAreaBlockPath } from "../format-area-block-path"

describe("formatAreaBlockPath", () => {
  it("reads a block type's column through the area rows", () => {
    expect(formatAreaBlockPath("test_cards", "title")).toBe(
      "mostra_areas.test_cards.title"
    )
  })
})
