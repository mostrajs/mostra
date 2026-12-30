import type { ComboboxOption } from "../../../../types/combobox-option"
import { prepareHeldValueOptions } from "../prepare-held-value-options"

const OPTIONS: ComboboxOption[] = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
]

/**
 * Labels a value no option has, as a test can recognise it.
 *
 * @param value - The value.
 * @returns Its label.
 */
const formatUnknownLabel = (value: string) => `Unknown value: ${value}`

describe("prepareHeldValueOptions", () => {
  it("puts a held value no option has first, with its built label", () => {
    expect(prepareHeldValueOptions(OPTIONS, ["x"], formatUnknownLabel)).toEqual(
      [{ value: "x", label: "Unknown value: x" }, ...OPTIONS]
    )
  })

  it("adds only the held values that are missing, in their order", () => {
    expect(
      prepareHeldValueOptions(OPTIONS, ["y", "a", "x"], formatUnknownLabel).map(
        ({ value }) => value
      )
    ).toEqual(["y", "x", "a", "b"])
  })

  it("returns the same options when every held value has one", () => {
    expect(
      prepareHeldValueOptions(OPTIONS, ["a", "b"], formatUnknownLabel)
    ).toBe(OPTIONS)
  })

  it("returns the same options when nothing is held", () => {
    expect(prepareHeldValueOptions(OPTIONS, [], formatUnknownLabel)).toBe(
      OPTIONS
    )
  })
})
