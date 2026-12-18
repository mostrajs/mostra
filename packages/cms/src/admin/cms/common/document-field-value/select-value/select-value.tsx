import { isOptionsHookSource } from "../../../../../lib/field/utils/is-options-hook-source"
import { labelOptionValues } from "../utils/label-option-values"
import type { DocumentFieldValueProps } from "../types/document-field-value-props"

/**
 * The read-only view of a `select` field: its value by the label of the option its config lists.
 *
 * @param props - The field and its value.
 */
export const SelectValue = ({ field, value }: DocumentFieldValueProps) => (
  <>
    {labelOptionValues(
      value,
      isOptionsHookSource(field.options) ? [] : (field.options ?? [])
    )}
  </>
)
