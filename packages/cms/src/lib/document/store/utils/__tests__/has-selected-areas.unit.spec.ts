import { hasSelectedAreas } from "../has-selected-areas"

describe("hasSelectedAreas", () => {
  it("is true for a selection that names an area, one without block types included", () => {
    expect(hasSelectedAreas({ areas: { sections: {} } })).toBe(true)
  })

  it("is false for a selection of columns alone", () => {
    expect(hasSelectedAreas({ areas: {} })).toBe(false)
  })
})
