/** The choices of a document's `mostra_status`. */
export const STATUSES = ["draft", "published"] as const

/** The columns the plugin writes on every document, with the DML type each must have. */
export const DOCUMENT_COLUMN_TYPES: Record<string, string> = {
  mostra_status: "enum",
  mostra_published_at: "dateTime",
  mostra_created_by: "text",
  mostra_updated_by: "text",
}

/** The columns the plugin writes on every document, kept out of the fields. */
export const DOCUMENT_COLUMNS = Object.keys(DOCUMENT_COLUMN_TYPES)

/** The columns every document has and the store answers by default, beside its fields. */
export const DOCUMENT_STORE_COLUMNS = [
  "id",
  "mostra_status",
  "mostra_published_at",
  "updated_at",
]

/** The columns every document has that the store answers only when `fields` names them: its authorship. */
export const DOCUMENT_AUTHORSHIP_COLUMNS = [
  "mostra_created_by",
  "mostra_updated_by",
]

/** The columns of the plugin's own a table may list. */
export const DOCUMENT_SYSTEM_COLUMNS = [
  "id",
  "mostra_status",
  "mostra_published_version",
  "created_at",
  "updated_at",
]

/** The system columns the list orders by: the model's columns, which leave `id` and the version out. */
export const SORTABLE_SYSTEM_COLUMNS = [
  "mostra_status",
  "created_at",
  "updated_at",
]
