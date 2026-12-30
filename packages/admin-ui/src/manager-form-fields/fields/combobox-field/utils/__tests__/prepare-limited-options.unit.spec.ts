import type { ComboboxOption } from "../../../../types/combobox-option"
import { prepareLimitedOptions } from "../prepare-limited-options"

const OPTIONS: ComboboxOption[] = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
  { value: "c", label: "C" },
]

describe("prepareLimitedOptions", () => {
  it("disables nothing while fewer values than the most are chosen", () => {
    expect(prepareLimitedOptions(OPTIONS, ["a"], 2)).toEqual(OPTIONS)
  })

  it("disables the options not chosen once the most are chosen", () => {
    expect(prepareLimitedOptions(OPTIONS, ["a", "c"], 2)).toEqual([
      { value: "a", label: "A" },
      { value: "b", label: "B", disabled: true },
      { value: "c", label: "C" },
    ])
  })

  it("disables nothing without a limit", () => {
    expect(prepareLimitedOptions(OPTIONS, ["a", "b", "c"], undefined)).toEqual(
      OPTIONS
    )
  })
})
