import { isOptionsHookSource } from "../../../../../lib/field/admin-shared"
import { formatOptionLabels } from "../utils/format-option-labels"
import type { FieldValueViewProps } from "../types/field-value-view-props"

type SelectValueProps = FieldValueViewProps

/**
 * The read-only view of a `select` field: its value by the label of the option its config lists.
 *
 * @param props - The field and its value.
 */
export const SelectValue = ({ field, value }: SelectValueProps) => (
  <>
    {formatOptionLabels(
      value,
      isOptionsHookSource(field.options) ? [] : (field.options ?? [])
    )}
  </>
)
