import { Combobox } from "@medusajs/dashboard/components"
import { Text } from "@medusajs/ui"
import { useManagerFormFieldsTranslation } from "../../hooks/use-manager-form-fields-translation"
import { ExtensionErrorBoundary } from "../../extension-error-boundary"
import type { ManagerFormInputProps } from "../types/input-props"
import { buildComboboxBinding } from "./utils/build-combobox-binding"
import { prepareLimitedOptions } from "./utils/prepare-limited-options"
import { buildComboboxOptions } from "./utils/build-combobox-options"
import { prepareHeldValueOptions } from "./utils/prepare-held-value-options"
import type { FieldOptionsHook } from "../../types/options-hook"

type ComboboxFieldProps = ManagerFormInputProps

/**
 * The class every combobox takes. `isolate` gives it a stacking context of its own, so its clear button,
 * which the dashboard lifts with `z-[1]`, stays under a prompt's overlay, which takes no z-index.
 */
const COMBOBOX_CLASS_NAME = "isolate"

type HookComboboxProps = ManagerFormInputProps & {
  useOptions: FieldOptionsHook
}

type UnavailableComboboxProps = ManagerFormInputProps & {
  /** Why the field has no options. */
  message: string
}

/**
 * A combobox that cannot offer its options: disabled, showing the values it holds as they are stored,
 * with the reason under it. The form keeps the values, so a save sends them unchanged.
 *
 * @param props - The field, its binding to the form, what `Form.Control` hands it, and the reason.
 */
const UnavailableCombobox = ({
  config,
  field,
  message,
  ...controlAttributes
}: UnavailableComboboxProps) => {
  const binding = buildComboboxBinding(config, field)

  return (
    <div className="flex flex-col gap-y-2">
      <Combobox
        {...controlAttributes}
        value={binding.props.value}
        displayMode={binding.props.displayMode}
        ref={field.ref}
        className={COMBOBOX_CLASS_NAME}
        name={field.name}
        options={prepareHeldValueOptions([], binding.heldValues)}
        disabled
      />
      <Text size="small" leading="compact" className="text-ui-fg-subtle">
        {message}
      </Text>
    </div>
  )
}

/**
 * The combobox over the options its hook gives: search and more pages when the hook has them. A held
 * value the options lack shows as it is stored while nothing is typed, as the hook fetches its record
 * apart and does not say when; a hook that reports an error leaves the field unavailable.
 *
 * @param props - The field, its binding to the form, what `Form.Control` hands it, and the hook.
 */
const HookCombobox = ({
  config,
  field,
  useOptions,
  ...controlAttributes
}: HookComboboxProps) => {
  const { t } = useManagerFormFieldsTranslation()
  const binding = buildComboboxBinding(config, field)
  const {
    options,
    isError,
    searchValue,
    onSearchValueChange,
    fetchNextPage,
    isFetchingNextPage,
  } = useOptions({ value: binding.hookValue })

  if (isError) {
    return (
      <UnavailableCombobox
        {...controlAttributes}
        config={config}
        field={field}
        message={t("combobox.loadFailed")}
      />
    )
  }

  const shownOptions = searchValue
    ? options
    : prepareHeldValueOptions(options, binding.heldValues)

  return (
    <Combobox
      {...controlAttributes}
      {...binding.props}
      ref={field.ref}
      className={COMBOBOX_CLASS_NAME}
      name={field.name}
      onBlur={field.onBlur}
      options={prepareLimitedOptions(
        shownOptions,
        binding.heldValues,
        config.maxItems
      )}
      searchValue={searchValue}
      onSearchValueChange={onSearchValueChange}
      fetchNextPage={fetchNextPage}
      isFetchingNextPage={isFetchingNextPage}
      disabled={config.disabled}
    />
  )
}

/**
 * The input of a `combobox` field, bound to the form's value: one value, or several shown as chips with
 * `multiple`, no more than `maxItems`. Its options are the ones its config lists, which the combobox
 * searches itself, or the ones the hook its config gives. A held value the listed options lack shows as
 * an unknown value the editor can remove. With a source named and no hook for it, or a hook that fails
 * or throws, the field is disabled, shows what it holds and says why. The hook's combobox is keyed by
 * its source, so the hook it calls never changes between renders. One value can be cleared unless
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
