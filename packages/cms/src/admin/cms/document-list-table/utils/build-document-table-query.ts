import type { AdminDocumentsQuery } from "../../../hooks/api/documents/documents"
import type { TableConfig } from "../../../../lib/config/admin-shared"

/** A documents table's state as the dashboard's `DataTable` keeps it in the URL. */
export type DocumentTableParams = {
  q?: string
  order?: string
  /** The status filter's value, which the table writes as JSON. */
  mostra_status?: string
  offset?: string
  /**
   * The field filters' values, by field: a select's as a JSON list, a boolean's as the text the
   * table was given, `true` or `false`.
   */
  filters?: Record<string, string | undefined>
}

/**
 * Parses the values an editor picked in one field's filter, as `DataTable` keeps them: a select's as a
 * JSON list of texts, a boolean's as the text `true` or `false`.
 *
 * @param raw - The value in the URL.
 * @returns The values for the list's `filters`, or `undefined` when none can be read.
 */
const parsePickedValues = (raw: string): string[] | boolean | undefined => {
  if (raw === "true" || raw === "false") {
    return raw === "true"
  }

  try {
    const parsed: unknown = JSON.parse(raw)

    return Array.isArray(parsed) &&
      parsed.length &&
      parsed.every((value) => typeof value === "string")
      ? parsed
      : undefined
  } catch {
    return undefined
  }
}

/**
 * Builds the list's `filters` from the values an editor picked, leaving out a filter with no value it
 * can read.
 *
 * @param picked - The editor's filters, as the URL holds them.
 * @returns The filters, or `undefined` when there are none.
 */
const buildTableFilters = (
  picked: Record<string, string | undefined> = {}
): AdminDocumentsQuery["filters"] => {
  const pickedFilters = Object.entries(picked).flatMap(([name, raw]) => {
    const pickedValues = raw === undefined ? undefined : parsePickedValues(raw)

    return pickedValues === undefined ? [] : [[name, pickedValues] as const]
  })

  return pickedFilters.length ? Object.fromEntries(pickedFilters) : undefined
}

/**
 * Builds the documents query of the page a table shows from its state in the URL, its first order
 * the table's `defaultSort` until the editor sorts it, and its filters the editor's picks.
 *
 * @param params - The table's parameters, read under its prefix.
 * @param pageSize - How many documents a page of the table shows.
 * @param defaultSort - The table's first order; the list's own when left out.
 * @returns The query.
 */
export const buildDocumentTableQuery = (
  { q, order, mostra_status, offset, filters }: DocumentTableParams,
  pageSize: number,
  defaultSort?: TableConfig["defaultSort"]
): AdminDocumentsQuery => {
  const tableFilters = buildTableFilters(filters)

  return {
    q,
    order:
      order ??
      (defaultSort &&
        `${defaultSort.direction === "desc" ? "-" : ""}${defaultSort.column}`),
    mostra_status: mostra_status ? JSON.parse(mostra_status) : undefined,
    limit: pageSize,
    offset: offset ? Number(offset) : 0,
    ...(tableFilters && { filters: tableFilters }),
  }
}
