export type CmsVersionSnapshot = {
  /** The document's editable fields and its areas, as JSON stores them. */
  snapshot: Record<string, unknown>
  /** The fields and areas whose value differs from `previous`. */
  changed_fields: string[]
}
