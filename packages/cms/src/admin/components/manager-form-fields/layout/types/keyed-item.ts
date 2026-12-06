/** An item a component node edits, and the key its component reads it under. */
export type KeyedItem<TItem> = {
  key: string
  item: TItem
}
