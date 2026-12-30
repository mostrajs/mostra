import type { ManagerFormFieldConfig } from "../../../../types/field-config"
import type { FieldBinding } from "../../../../types/input-props"
import { buildComboboxBinding } from "../build-combobox-binding"

/**
 * Builds the binding of a combobox to a form's field.
 *
 * @param value - The field's value.
 * @param config - What the field's config sets.
 * @returns The binding, and the mock that gets the changes.
 */
const buildBinding = (
  value: unknown,
  config: Partial<ManagerFormFieldConfig> = {}
) => {
  const onChange = jest.fn()
  const field = { name: "taste", value, onChange } as unknown as FieldBinding
  const binding = buildComboboxBinding(config as ManagerFormFieldConfig, field)

  return { binding, onChange }
}

describe("buildComboboxBinding", () => {
  it("binds one value as a text, and writes a cleared one as an empty text", () => {
    const { binding, onChange } = buildBinding("sour")
    binding.props.onChange!(undefined)

    expect(binding).toMatchObject({
      heldValues: ["sour"],
      hookValue: "sour",
      props: { value: "sour", allowClear: true },
    })
    expect(onChange).toHaveBeenCalledWith("")
  })

  it("binds an empty field as no value", () => {
    const { binding } = buildBinding("")

    expect(binding).toMatchObject({
      heldValues: [],
      hookValue: null,
      props: { value: "" },
    })
  })

  it("binds several values as a list of its texts, and writes a cleared one as an empty list", () => {
    const { binding, onChange } = buildBinding(["sour", 7], { multiple: true })
    binding.props.onChange!(undefined)

    expect(binding).toMatchObject({
      heldValues: ["sour"],
      hookValue: ["sour"],
      props: { value: ["sour"], displayMode: "chips" },
    })
    expect(onChange).toHaveBeenCalledWith([])
  })

  it("takes no change and shows no clear button when it is disabled", () => {
    const one = buildBinding("sour", { disabled: true }).binding
    const several = buildBinding(["sour"], { disabled: true, multiple: true })

    expect(one.props.onChange).toBeUndefined()
    expect(one.props.allowClear).toBe(false)
    expect(several.binding.props.onChange).toBeUndefined()
  })
})
