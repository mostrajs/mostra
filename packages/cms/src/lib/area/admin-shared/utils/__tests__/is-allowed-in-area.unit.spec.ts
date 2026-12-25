import { isAllowedInArea } from "../is-allowed-in-area"

describe("isAllowedInArea", () => {
  const area = { blocks: ["test_card", "test_quote"] }

  it("allows a block type the area lists", () => {
    expect(isAllowedInArea(area, "test_quote")).toBe(true)
  })

  it("refuses a block type the area does not list", () => {
    expect(isAllowedInArea(area, "test_gallery")).toBe(false)
  })
})
