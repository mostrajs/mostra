import { ManagerFormFieldType } from "../../../../shared/field/constants/manager-form-field-type"
import { prepareShownConfig } from "../prepare-shown-config"

const FIELD = {
  type: ManagerFormFieldType.TEXT,
  name: "meta_title",
  label: "Meta title",
  placeholder: "Title",
}

describe("prepareShownConfig", () => {
  it("shows another field's text as the placeholder, and the config's own without one", () => {
    expect(prepareShownConfig(FIELD, "Soup", false).placeholder).toBe("Soup")

    for (const value of ["", undefined, null, 3]) {
      expect(prepareShownConfig(FIELD, value, false).placeholder).toBe("Title")
    }
  })

  it("disables a field that its config disables, and every field of a locked form", () => {
    expect(prepareShownConfig(FIELD, "", false).disabled).toBe(false)
    expect(prepareShownConfig(FIELD, "", true).disabled).toBe(true)
    expect(
      prepareShownConfig({ ...FIELD, disabled: true }, "", false).disabled
    ).toBe(true)
  })
})
