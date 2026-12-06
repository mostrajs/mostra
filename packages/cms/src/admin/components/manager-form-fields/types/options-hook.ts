/**
 * A React hook that gives a `combobox` its options and the state of fetching them. Its result fits the
 * dashboard's `Combobox`, and `useComboboxData` returns it as it is.
 */
export type FieldOptionsHook = (input: { value: string | string[] | null }) => {
  options: { value: string; label: string }[]
  isPending: boolean
  isError: boolean
  /** With search: the text typed and its setter. */
  searchValue?: string
  onSearchValueChange?: (value: string) => void
  /** With pages: loads the next page, called when the list is scrolled to its end. */
  fetchNextPage?: () => void
  isFetchingNextPage?: boolean
}
