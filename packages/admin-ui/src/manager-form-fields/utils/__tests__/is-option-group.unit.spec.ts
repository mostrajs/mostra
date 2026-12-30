import { isOptionGroup } from "../is-option-group"

describe("isOptionGroup", () => {
  it("tells a group of options from an option", () => {
    expect(isOptionGroup({ groupName: "Fresh", options: [] })).toBe(true)
    expect(isOptionGroup({ value: "news", label: "News" })).toBe(false)
  })
})
