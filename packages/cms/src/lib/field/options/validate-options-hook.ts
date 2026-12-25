import {
  buildConfigError,
  type FieldType,
  type OptionsHookSource,
} from "../../config"
import type { ModelColumn } from "../../model"
import { ADMIN_REGISTRATION_PREFIX } from "../admin-shared/constants/admin-registration-prefix"
import { validateBuiltInHook } from "./validate-built-in-hook"

/**
 * Checks a combobox or a relationship whose options a hook gives: it names the hook, a name with the
 * plugin's prefix is one the plugin ships, on a combobox, and its column is not an enum, whose values a
 * listed set of options states.
 *
 * @param column - The field's column.
 * @param source - The field's options source.
 * @param field - The field's name and type, for error messages.
 * @param path - Where the config sits, for error messages.
 * @throws When the hook has no name, names a built-in hook the plugin does not ship or on a
 * relationship, or the column is an enum.
 */
export const validateOptionsHook = (
  column: ModelColumn,
  source: OptionsHookSource,
  field: { name: string; type: FieldType.COMBOBOX | FieldType.RELATIONSHIP },
  path: string
): void => {
  const where = `${path}: ${field.type} "${field.name}"`

  if (
    !source ||
    typeof source !== "object" ||
    typeof source.hook !== "string" ||
    !source.hook.trim()
  ) {
    throw buildConfigError(`${where} needs a hook name`)
  }

  if (source.hook.startsWith(ADMIN_REGISTRATION_PREFIX)) {
    validateBuiltInHook(source.hook, field.type, where)
  }

  if (column.choices) {
    throw buildConfigError(
      `${where} takes its options from a hook, so its column must be text, not an enum`
    )
  }
}
