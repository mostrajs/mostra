import type { SelectGroupOption, SelectOption } from "../types/field-config"

/**
 * Tells whether an item of a field's options is a group of them.
 *
 * @param option - The item.
 * @returns Whether it is a group.
 */
export const isOptionGroup = (
  option: SelectOption | SelectGroupOption
): option is SelectGroupOption => "groupName" in option
