import { InputNote } from "../../../input-note"
import { StoredValueInput } from "../../../stored-value-input"
import type { ManagerFormInputProps } from "../../../types/input-props"

type UnavailableCustomFieldProps = Omit<ManagerFormInputProps, "config"> & {
  /** Why the field cannot draw its input. */
  message: string
}

/**
 * A custom field that cannot draw its input: its stored value, disabled, with the reason under it.
 *
 * @param props - The field's binding to the form, what `Form.Control` hands it, and the reason.
 */
export const UnavailableCustomField = ({
  message,
  ...inputProps
}: UnavailableCustomFieldProps) => (
  <div className="flex flex-col gap-y-2">
    <StoredValueInput {...inputProps} />
    <InputNote>{message}</InputNote>
  </div>
)
