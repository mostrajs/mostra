import { createDataTableFilterHelper, type DataTableFilter } from "@medusajs/ui"
import { useMemo } from "react"
import type { Field } from "../../../lib/field/admin-shared"
import { useAdminTranslation } from "../../hooks/use-admin-translation"
import { buildFieldFilters } from "./utils/build-field-filters"
import type { DocumentRow } from "../../../workflows/cms/types/document"
import { DocumentStatus } from "../../../lib/collection/admin-shared"

const filterHelper = createDataTableFilterHelper<DocumentRow>()

/** What a table's filters are built from. */
export type DocumentFiltersInput = {
  /** Whether an editor filters the table by status. */
  hasStatusFilter: boolean
  /** The collection's fields. */
  fields: Field[]
  /** The fields the table's `filters` names. */
  names: string[]
}

/**
 * Filters of the documents table: the status, where the page lets an editor filter by it, then a
 * filter per field the table's `filters` names.
 *
 * @param input - The status switch, the fields and the table's filters.
 * @returns The filters, rebuilt when the language or the input changes.
 */
export const useDocumentFilters = ({
  hasStatusFilter,
  fields,
  names,
}: DocumentFiltersInput): DataTableFilter[] => {
  const { t } = useAdminTranslation()

  return useMemo(
    () => [
      ...(hasStatusFilter
        ? [
            filterHelper.accessor("mostra_status", {
              type: "radio",
              label: t("fields.status"),
              options: [
                {
                  label: t("documents.status.draft"),
                  value: DocumentStatus.DRAFT,
                },
                {
                  label: t("documents.status.published"),
                  value: DocumentStatus.PUBLISHED,
                },
              ],
            }),
          ]
        : []),
      ...buildFieldFilters(fields, names, {
        yes: t("documents.values.yes"),
        no: t("documents.values.no"),
      }),
    ],
    [t, hasStatusFilter, fields, names]
  )
}
