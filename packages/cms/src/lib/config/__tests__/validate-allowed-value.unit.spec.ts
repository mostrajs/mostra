import { validateAllowedValue } from "../validate-allowed-value"

const WHERE = 'collection "page": admin "edit"'

describe("validateAllowedValue", () => {
  it("takes each allowed value, and a value the config leaves out", () => {
    for (const value of ["page", "drawer", undefined]) {
      expect(() =>
        validateAllowedValue(value, ["page", "drawer"], WHERE)
      ).not.toThrow()
    }
  })

  it("refuses any other value, an empty text included, and names the allowed ones", () => {
    for (const value of ["modal", ""]) {
      expect(() =>
        validateAllowedValue(value, ["page", "drawer"], WHERE)
      ).toThrow(
        'The CMS config is invalid: collection "page": admin "edit" needs "page" or "drawer"'
      )
    }
  })
})
