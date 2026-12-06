/** What the Admin hands an options hook. */
export type OptionsHookInput = {
  /**
   * The stored value, so that the hook can fetch its label: a text for a field of one value, a list for a
   * field of several, `null` when empty.
   */
  value: string | string[] | null
}

/** What an options hook returns: the options and the state of fetching them. */
export type OptionsHookResult = {
  options: { value: string; label: string }[]
  isPending: boolean
  isError: boolean
  /** With search: the text typed and its setter, as `useComboboxData` returns them. */
  searchValue?: string
  onSearchValueChange?: (value: string) => void
  /** With pages: loads the next page, called when the list is scrolled to its end. */
  fetchNextPage?: () => void
  isFetchingNextPage?: boolean
}

/**
 * A React hook of the host's Admin that gives a field its options, from any source it reads. The
 * result of the dashboard's `useComboboxData` fits it as it is.
 */
export type OptionsHook = (input: OptionsHookInput) => OptionsHookResult
