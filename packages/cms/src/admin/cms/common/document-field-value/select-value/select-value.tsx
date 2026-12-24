import { isOptionsHookSource } from "../../../../../lib/field/admin-shared"
import { formatOptionLabels } from "../utils/format-option-labels"
import type { DocumentFieldValueProps } from "../types/document-field-value-props"

/**
 * The read-only view of a `select` field: its value by the label of the option its config lists.
 *
 * @param props - The field and its value.
 */
export const SelectValue = ({ field, value }: DocumentFieldValueProps) => (
  <>
    {formatOptionLabels(
      value,
      isOptionsHookSource(field.options) ? [] : (field.options ?? [])
    )}
  </>
)
