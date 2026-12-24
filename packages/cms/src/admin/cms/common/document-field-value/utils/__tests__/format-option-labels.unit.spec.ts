import { EMPTY_FIELD_VALUE } from "../../../field/utils/format-field-value"
import { formatOptionLabels } from "../format-option-labels"

const options = [
  { value: "left", label: "Image on the left" },
  { value: "right", label: "Image on the right" },
]

describe("formatOptionLabels", () => {
  it("writes a stored value by its option's label", () => {
    expect(formatOptionLabels("left", options)).toBe("Image on the left")
  })

  it("joins several values' labels with commas", () => {
    expect(formatOptionLabels(["right", "left"], options)).toBe(
      "Image on the right, Image on the left"
    )
  })

  it("writes a value no option has as it is stored", () => {
    expect(formatOptionLabels("center", options)).toBe("center")
  })

  it.each([null, "", []])("writes %p as a dash", (value) => {
    expect(formatOptionLabels(value, options)).toBe(EMPTY_FIELD_VALUE)
  })
})
