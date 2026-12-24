import { buildConfigError, FieldType } from "../../config"
import { BUILT_IN_OPTIONS_HOOKS } from "../admin-shared/constants/built-in-options-hooks"

/**
 * Checks a hook name that starts with the plugin's prefix: the plugin ships it, and it sits on a
 * combobox, as a relationship takes its options from its target collection.
 *
 * @param hook - The hook name the config gives.
 * @param fieldType - The type of the field that names it.
 * @param where - The field's place in the config, for error messages.
 * @throws When the field is a relationship or the plugin ships no hook of that name.
 */
export const validateBuiltInHook = (
  hook: string,
  fieldType: FieldType.COMBOBOX | FieldType.RELATIONSHIP,
  where: string
): void => {
  if (fieldType === FieldType.RELATIONSHIP) {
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
