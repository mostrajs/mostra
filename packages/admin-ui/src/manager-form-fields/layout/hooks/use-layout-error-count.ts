import { useMemo } from "react"
import {
  type FieldPath,
  type FieldValues,
  type UseFormReturn,
  useFormState,
} from "react-hook-form"
import { countLayoutErrors } from "../utils/count-layout-errors"

/**
 * Counts the errors of the items a part of a form lays out, re-rendering only when the errors at their
 * paths change.
 *
 * @param form - The form.
 * @param basePath - The form path the items sit under.
 * @param itemNames - The items' names.
 * @returns The number of error messages under the items.
 */
export const useLayoutErrorCount = <TValues extends FieldValues>(
  form: UseFormReturn<TValues>,
  basePath: string,
  itemNames: string[]
): number => {
  const paths = useMemo(
    // The paths are built from the items' names at runtime, so their type is only a form path.
    () =>
      itemNames.map(
        (itemName) => `${basePath}.${itemName}` as FieldPath<TValues>
      ),
    [basePath, itemNames]
  )
  const { errors } = useFormState({ control: form.control, name: paths })

  return countLayoutErrors(errors, basePath, itemNames)
}
