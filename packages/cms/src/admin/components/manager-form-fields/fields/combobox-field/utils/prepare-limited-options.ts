/** An option of a combobox, as the dashboard's `Combobox` takes it. */
export type ComboboxOption = {
  value: string
  label: string
  disabled?: boolean
}

/**
 * Stops a combobox of several values from offering more once it holds its most: every option not held
 * is disabled, so the editor can only remove one first.
 *
 * @param options - The combobox's options.
 * @param heldValues - The values it holds.
 * @param maxItems - The most values it holds; no limit when left out.
 * @returns The options, the ones not held disabled when `heldValues` holds `maxItems`.
 */
export const prepareLimitedOptions = (
  options: ComboboxOption[],
  heldValues: string[],
  maxItems: number | undefined
): ComboboxOption[] =>
  maxItems === undefined || heldValues.length < maxItems
    ? options
    : options.map((option) =>
        heldValues.includes(option.value)
          ? option
          : { ...option, disabled: true }
      )
