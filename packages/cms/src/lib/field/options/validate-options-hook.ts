import { buildConfigError } from "../../config/build-config-error"
import type { OptionsHookSource } from "../../config/types/field"
import type { ModelColumn } from "../../model/types/model-description"
import {
  PLUGIN_NAME_PREFIX,
  BUILT_IN_OPTIONS_HOOKS,
} from "../constants/built-in-options-hooks"

/**
 * Checks a hook name that starts with the plugin's prefix: the plugin ships it, and it sits on a
 * combobox, as a relationship takes its options from its target collection.
 *
 * @param hook - The hook name the config gives.
 * @param fieldType - The type of the field that names it.
 * @param where - The field's place in the config, for error messages.
 * @throws When the field is a relationship or the plugin ships no hook of that name.
 */
const validateBuiltInHook = (
  hook: string,
  fieldType: "combobox" | "relationship",
  where: string
): void => {
  if (fieldType === "relationship") {
    throw buildConfigError(
      `${where} takes its options from its relationTo collection, so it cannot name a built-in hook`
    )
  }

  if (!(BUILT_IN_OPTIONS_HOOKS as readonly string[]).includes(hook)) {
    throw buildConfigError(
      `${where} names "${hook}", which is no built-in hook. The plugin ships: ${BUILT_IN_OPTIONS_HOOKS.join(", ")}`
    )
  }
}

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
  field: { name: string; type: "combobox" | "relationship" },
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

  if (source.hook.startsWith(PLUGIN_NAME_PREFIX)) {
    validateBuiltInHook(source.hook, field.type, where)
  }

  if (column.choices) {
    throw buildConfigError(
      `${where} takes its options from a hook, so its column must be text, not an enum`
    )
  }
}
