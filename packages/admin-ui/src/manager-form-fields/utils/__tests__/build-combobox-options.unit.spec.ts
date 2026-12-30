import { buildComboboxOptions } from "../build-combobox-options"

const NEWS = { value: "news", label: "News" }
const GUIDES = { value: "guides", label: "Guides" }

describe("buildComboboxOptions", () => {
  it("keeps options without groups as they are", () => {
    expect(buildComboboxOptions([NEWS, GUIDES])).toEqual([NEWS, GUIDES])
  })

  it("puts the options of every group in one list, in their order", () => {
    expect(
      buildComboboxOptions([
        { groupName: "Fresh", options: [NEWS] },
        { groupName: "Empty", options: [] },
        { groupName: "Lasting", options: [GUIDES] },
      ])
    ).toEqual([NEWS, GUIDES])
  })

  it("returns an empty list for a field without options", () => {
    expect(buildComboboxOptions()).toEqual([])
    expect(buildComboboxOptions([])).toEqual([])
  })
})
