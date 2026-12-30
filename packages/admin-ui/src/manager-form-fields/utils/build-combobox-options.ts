import type { SelectGroupOption, SelectOption } from "../types/field-config"
import type { ComboboxOption } from "../types/combobox-option"
import { isOptionGroup } from "./is-option-group"

/**
 * Turns a field's listed options into the combobox's, groups flattened.
 *
 * @param options - The options its config lists, or groups of them.
 * @returns The combobox's options.
 */
export const buildComboboxOptions = (
  options: SelectOption[] | SelectGroupOption[] = []
): ComboboxOption[] =>
  options.flatMap((option) =>
    isOptionGroup(option) ? option.options : [option]
  )
