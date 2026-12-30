import { Select } from "@medusajs/ui"
import type {
  SelectGroupOption,
  SelectOption,
} from "../../../types/field-config"
import { isOptionGroup } from "../../../utils/is-option-group"

type SelectOptionsProps = {
  /** The field's options, or groups of them. */
  options: SelectOption[] | SelectGroupOption[]
}

/**
 * The options of a select, each group of them under its name.
 *
 * @param props - The options.
 */
export const SelectOptions = ({ options }: SelectOptionsProps) => (
  <>
    {options.map((option) =>
      isOptionGroup(option) ? (
        <Select.Group key={option.groupName}>
          <Select.Label>{option.groupName}</Select.Label>
          <SelectOptions options={option.options} />
        </Select.Group>
      ) : (
        <Select.Item key={option.value} value={option.value}>
          {option.label}
        </Select.Item>
      )
    )}
  </>
)
