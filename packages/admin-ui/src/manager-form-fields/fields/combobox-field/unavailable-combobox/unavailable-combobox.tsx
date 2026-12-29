import { Combobox } from "@medusajs/dashboard/components"
import { Text } from "@medusajs/ui"
import type { ManagerFormInputProps } from "../../types/input-props"
import { COMBOBOX_CLASS_NAME } from "../constants/combobox-class-name"
import { buildComboboxBinding } from "../utils/build-combobox-binding"
import { prepareHeldValueOptions } from "../utils/prepare-held-value-options"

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
export const UnavailableCombobox = ({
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
