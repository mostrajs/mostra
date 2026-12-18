import { isEmptyValue } from "../is-empty-value"

describe("isEmptyValue", () => {
  it.each([undefined, null, "", []])("takes %p as empty", (value) => {
    expect(isEmptyValue(value)).toBe(true)
  })

  it.each([0, false, " ", [""], {}])("takes %p as a value", (value) => {
    expect(isEmptyValue(value)).toBe(false)
  })
})
