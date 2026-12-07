import type { ConfigText } from "./text"
/** A column of a collection's documents table in the Admin. */
export type TableColumn<TText = ConfigText> =
  /**
   * A field's value, drawn by its type: a select by its option's label, a relationship by its target's
   * title. `label` defaults to the field's; the column sorts unless `sortable` is `false`.
   */
  | { field: string; label?: TText; sortable?: boolean }
  /** A column of the plugin's own; `label` defaults to the plugin's. */
  | {
      system:
        | "id"
        | "mostra_status"
        | "mostra_published_version"
        | "created_at"
        | "updated_at"
      label?: TText
    }

/** A collection's documents table in the Admin: exactly its columns, in order. */
export type TableConfig<TText = ConfigText> = {
  /** Exactly the columns shown, in order, each once. */
  columns: TableColumn<TText>[]
  /** The order the table opens in: one of its columns that sorts. */
  defaultSort?: { column: string; direction: "asc" | "desc" }
  /** How many documents a page shows, from 1 to 100; the page's own size when left out. */
  pageSize?: number
  /**
   * The fields an editor may filter the table by, besides the status: `select` and `boolean` fields,
   * each once. A field named `q`, `order` or `offset` cannot be one, as the table keeps those
   * parameters in the URL beside its filters.
   *
   * @example
   * filters: ["vegan", "difficulty"]
   */
  filters?: string[]
}
