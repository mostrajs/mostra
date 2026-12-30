import type { ComboboxOption } from "../../../types/combobox-option"

/**
 * Keeps a combobox showing what it holds: every held value no option has is put first as an option of
 * its own, so the input is not empty over a value the form still holds, and the editor can remove it.
 *
 * @param options - The combobox's options.
 * @param heldValues - The values it holds.
 * @param formatMissingLabel - Builds the label of a value no option has. The value itself when left out.
 * @returns The options, with the missing values first. The same list when none is missing.
 */
export const prepareHeldValueOptions = (
  options: ComboboxOption[],
  heldValues: string[],
  formatMissingLabel: (value: string) => string = (value) => value
): ComboboxOption[] => {
  const missingValues = heldValues.filter(
    (value) => !options.some((option) => option.value === value)
  )

  return missingValues.length
    ? [
        ...missingValues.map((value) => ({
          value,
          label: formatMissingLabel(value),
        })),
        ...options,
      ]
    : options
}
