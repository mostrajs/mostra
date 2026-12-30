import type {
  SelectGroupOption,
  SelectOption,
} from "../../../types/field-config"
import { isOptionGroup } from "../../../utils/is-option-group"

/**
 * Tells whether a select offers a value, on its own or in a group.
 *
 * @param options - The select's options, or groups of them.
 * @param value - The value.
 * @returns Whether an option has the value.
 */
export const hasOption = (
  options: SelectOption[] | SelectGroupOption[],
  value: string
): boolean =>
  options.some((option) =>
    isOptionGroup(option)
      ? hasOption(option.options, value)
      : option.value === value
  )
