import { Combobox } from "@medusajs/dashboard/components"
import { Text } from "@medusajs/ui"
import { useState } from "react"
import { useManagerFormFieldsTranslation } from "../../../hooks/use-manager-form-fields-translation"
import type { FieldOptionsHook } from "../../../types/options-hook"
import type { ManagerFormInputProps } from "../../types/input-props"
import { COMBOBOX_CLASS_NAME } from "../constants/combobox-class-name"
import { UnavailableCombobox } from "../unavailable-combobox"
import { buildComboboxBinding } from "../utils/build-combobox-binding"
import { prepareHeldValueOptions } from "../utils/prepare-held-value-options"
import { prepareLimitedOptions } from "../utils/prepare-limited-options"

type HookComboboxProps = ManagerFormInputProps & {
  useOptions: FieldOptionsHook
}

/**
 * The combobox over the options its hook gives: search and more pages when the hook has them. A held
 * value the options lack shows as it is stored while nothing is typed, as the hook fetches its record
 * apart and does not say when.
 *
 * A hook that reports an error and has no options leaves the field unavailable. Once the editor has
 * searched, or while there are options, the field keeps working with the message under it, so the editor
 * can search again after a search or a next page that failed.
 *
 * @param props - The field, its binding to the form, what `Form.Control` hands it, and the hook.
 */
export const HookCombobox = ({
  config,
  field,
  useOptions,
  ...controlAttributes
}: HookComboboxProps) => {
  const { t } = useManagerFormFieldsTranslation()
  const [hasSearched, setHasSearched] = useState(false)
  const binding = buildComboboxBinding(config, field)
  const {
    options,
    isError,
    searchValue,
    onSearchValueChange,
    fetchNextPage,
    isFetchingNextPage,
  } = useOptions({ value: binding.hookValue })

  if (isError && !options.length && !hasSearched) {
    return (
      <UnavailableCombobox
        {...controlAttributes}
        config={config}
        field={field}
        message={t("combobox.loadFailed")}
      />
    )
  }

  /**
   * Hands the typed text to the hook, and remembers that the editor has searched. The hook still reports
   * the error of a failed search for a moment after its text is cleared.
   *
   * @param text - The typed text, empty when the list closes.
   */
  const handleSearchChange = (text: string) => {
    if (text) {
      setHasSearched(true)
    }

    onSearchValueChange?.(text)
  }

  const shownOptions = searchValue
    ? options
    : prepareHeldValueOptions(options, binding.heldValues)

  return (
    <div className="flex flex-col gap-y-2">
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
        onSearchValueChange={onSearchValueChange && handleSearchChange}
        fetchNextPage={fetchNextPage}
        isFetchingNextPage={isFetchingNextPage}
        disabled={config.disabled}
      />
      {isError && (
        <Text size="small" leading="compact" className="text-ui-fg-subtle">
          {t("combobox.loadFailed")}
        </Text>
      )}
    </div>
  )
}
