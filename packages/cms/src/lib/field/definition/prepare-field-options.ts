import {
  type FieldOption,
  type OptionsHookSource,
  type ClientText,
  prepareConfigText,
} from "../../config"
import { isOptionsHookSource } from "../admin-shared/utils/is-options-hook-source"

/**
 * Prepares the labels of a select's or a combobox's listed options; a hook's options are the host's to
 * translate.
 *
 * @param options - The field's options.
 * @param translationNs - The config's `admin.translationNs`.
 * @param where - The field's place, for error messages.
 * @returns The options, their labels prepared.
 */
export const prepareFieldOptions = (
  options: FieldOption[] | OptionsHookSource,
  translationNs: string | undefined,
  where: string
): FieldOption<ClientText>[] | OptionsHookSource =>
  isOptionsHookSource(options)
    ? options
    : options.map((option) => ({
        ...option,
        label: prepareConfigText(
          option.label,
          translationNs,
          `${where} option "${option.value}" label`
        ),
      }))
