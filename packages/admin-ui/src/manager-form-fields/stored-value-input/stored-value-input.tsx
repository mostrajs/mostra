import { Input } from "@medusajs/ui"
import type { FieldBinding, FormControlAttributes } from "../types/input-props"
import { formatStoredValue } from "../utils/format-stored-value"

type StoredValueInputProps = FormControlAttributes & {
  field: FieldBinding
}

/**
 * A disabled input with a field's stored value as text, for a field whose own input cannot be drawn. The
 * form keeps the value, so a save sends it unchanged.
 *
 * @param props - The field's binding to the form, and what ties the input to its label, hint and error.
 */
export const StoredValueInput = ({
  field,
  ...controlAttributes
}: StoredValueInputProps) => (
  <Input
    {...controlAttributes}
    ref={field.ref}
    name={field.name}
    value={formatStoredValue(field.value)}
    disabled
    readOnly
  />
)
