import { Combobox } from "@medusajs/dashboard/components"
import { useManagerFormFieldsTranslation } from "../../../i18n/hooks/use-manager-form-fields-translation"
import { ExtensionErrorBoundary } from "../../extension-error-boundary"
import type { ManagerFormInputProps } from "../../types/input-props"
import { COMBOBOX_CLASS_NAME } from "./constants/combobox-class-name"
import { HookCombobox } from "./hook-combobox"
import { UnavailableCombobox } from "./unavailable-combobox"
import { buildComboboxBinding } from "./utils/build-combobox-binding"
import { prepareLimitedOptions } from "./utils/prepare-limited-options"
import { buildComboboxOptions } from "../../utils/build-combobox-options"
import { prepareHeldValueOptions } from "./utils/prepare-held-value-options"

type ComboboxFieldProps = ManagerFormInputProps

/**
 * The input of a `combobox` field, bound to the form's value: one value, or several shown as chips with
 * `multiple`, no more than `maxItems`. Its options are the ones its config lists, which the combobox
 * searches itself, or the ones the hook its config gives. A held value the listed options lack shows as
 * an unknown value the editor can remove. With a source named and no hook for it, or a hook that throws or
 * cannot load any option, the field is disabled, shows what it holds and says why. The hook's combobox is
 * keyed by its source, so the hook it calls never changes between renders. One value can be cleared unless
 * `clearable` is `false`.
 *
 * @param props - The field, its binding to the form, and what `Form.Control` hands it.
 */
export const ComboboxField = ({
  config,
  field,
  ...controlAttributes
}: ComboboxFieldProps) => {
  const { t } = useManagerFormFieldsTranslation()

  if (config.optionsHook) {
    return (
      <ExtensionErrorBoundary
        key={config.optionsHookName}
        extensionName={config.optionsHookName}
        fallback={
          <UnavailableCombobox
            {...controlAttributes}
            config={config}
            field={field}
            message={t("combobox.loadFailed")}
          />
        }
      >
        <HookCombobox
          {...controlAttributes}
          config={config}
          field={field}
          useOptions={config.optionsHook}
        />
      </ExtensionErrorBoundary>
    )
  }

  if (config.optionsHookName) {
    return (
      <UnavailableCombobox
        {...controlAttributes}
        config={config}
        field={field}
        message={t("combobox.unavailable", {
          name: config.optionsHookName,
        })}
      />
    )
  }

  const binding = buildComboboxBinding(config, field)
  const listedOptions = prepareHeldValueOptions(
    buildComboboxOptions(config.options),
    binding.heldValues,
    (value) => t("combobox.unknownValue", { value })
  )

  return (
    <Combobox
      {...controlAttributes}
      {...binding.props}
      ref={field.ref}
      className={COMBOBOX_CLASS_NAME}
      name={field.name}
      onBlur={field.onBlur}
      options={prepareLimitedOptions(
        listedOptions,
        binding.heldValues,
        config.maxItems
      )}
      disabled={config.disabled}
    />
  )
}
