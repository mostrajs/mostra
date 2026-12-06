export const STATUSES = ["draft", "published"]

/** The columns the plugin writes on every document, with the DML type each must have. */
export const DOCUMENT_COLUMN_TYPES: Record<string, string> = {
  status: "enum",
  published_at: "dateTime",
  created_by: "text",
  updated_by: "text",
}

/** The columns the plugin writes on every document, kept out of the fields. */
export const DOCUMENT_COLUMNS = Object.keys(DOCUMENT_COLUMN_TYPES)

/** The columns every document has and the store answers, beside its fields. */
export const DOCUMENT_STORE_COLUMNS = ["id", "published_at", "updated_at"]

/** The columns of the plugin's own a table may list. */
export const DOCUMENT_SYSTEM_COLUMNS = [
  "id",
  "status",
  "published_version",
  "created_at",
  "updated_at",
]

/** The system columns the list orders by: the model's columns, which leave `id` and the version out. */
export const SORTABLE_SYSTEM_COLUMNS = ["status", "created_at", "updated_at"]
