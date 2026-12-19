/**
 * The related rows a read loads, by relation: each relation's condition in MikroORM's object form of
 * `populateWhere`, such as `{ recipes: { mostra_status: "published" } }`. It filters the loaded rows only and
 * changes no root row.
 */
export type PopulateWhere = Record<string, Record<string, unknown>>

/** The plugin's part of a Query context, under `MOSTRA_QUERY_CONTEXT_KEY`, which `MostraService` reads. */
export type MostraQueryContext = {
  populateWhere: PopulateWhere
}
