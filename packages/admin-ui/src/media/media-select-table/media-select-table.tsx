import { useDebouncedSearch } from "@medusajs/dashboard/hooks"
import {
  createDataTableColumnHelper,
  DataTable,
  type DataTablePaginationState,
  type DataTableRowSelectionState,
  Text,
  useDataTable,
} from "@medusajs/ui"
import { useMemo, useState } from "react"
import { useManagerFormFieldsTranslation } from "../../i18n/hooks/use-manager-form-fields-translation"
import { useMediaSource } from "../media-fields-provider"
import { MediaThumbnail } from "../media-thumbnail"
import { formatMediaName } from "../utils/format-media-name"
import { formatMimeTypeLabel } from "../utils/format-mime-type-label"
import type { MediaRecord } from "../types/media-record"

const columnHelper = createDataTableColumnHelper<MediaRecord>()

type MediaSelectTableProps = {
  /** The MIME types the library lists, the field's `accept`. Any type when empty. */
  accept: string[]
  /** Called with the row the editor ticks, or `null` when the tick is cleared. */
  onSelectionChange: (media: MediaRecord | null) => void
}

/**
 * The media source's records as a table to choose one from: a select column, a preview, the name and
 * the type, with search and pages in local state, so it never writes to the page URL. Lists only the
 * field's MIME types, a page of the source's size at a time.
 *
 * @param props - The MIME types and the selection handler.
 */
export const MediaSelectTable = ({
  accept,
  onSelectionChange,
}: MediaSelectTableProps) => {
  const { t } = useManagerFormFieldsTranslation()
  const source = useMediaSource()
  const { searchValue, onSearchValueChange, query } = useDebouncedSearch()
  const [pagination, setPagination] = useState<DataTablePaginationState>({
    pageIndex: 0,
    pageSize: source.pageSize,
  })
  const [selection, setSelection] = useState<DataTableRowSelectionState>({})

  const { data, isPending, error } = source.useList({
    q: query || undefined,
    mime_type: accept.length ? accept : undefined,
    limit: pagination.pageSize,
    offset: pagination.pageIndex * pagination.pageSize,
  })

  const columns = useMemo(
    () => [
      // One file is chosen, so the header has no "select all".
      columnHelper.select({ header: () => null }),
      columnHelper.display({
        id: "preview",
        header: t("media.columns.preview"),
        cell: ({ row }) => <MediaThumbnail media={row.original} />,
      }),
      columnHelper.display({
        id: "name",
        header: t("media.columns.name"),
        cell: ({ row }) => (
          <Text size="small" leading="compact" className="truncate">
            {formatMediaName(row.original)}
          </Text>
        ),
      }),
      columnHelper.display({
        id: "type",
        header: t("media.columns.type"),
        cell: ({ row }) =>
          row.original.mime_type
            ? formatMimeTypeLabel(row.original.mime_type)
            : "-",
      }),
    ],
    [t]
  )

  /**
   * Keeps one row selected: the one the editor just ticked. The row itself is handed on, so the caller
   * can confirm it after the table has paged away from it.
   *
   * @param proposedSelection - The selection the table proposes.
   */
  const handleSelectionChange = (
    proposedSelection: DataTableRowSelectionState
  ) => {
    const addedId = Object.keys(proposedSelection).find(
      (id) => proposedSelection[id] && !selection[id]
    )

    const addedMedia = data?.media.find((media) => media.id === addedId)

    setSelection(addedId ? { [addedId]: true } : {})
    onSelectionChange(addedMedia ?? null)
  }

  /**
   * Starts again from the first page with nothing ticked whenever the search changes, so the editor never
   * confirms a file that the new search hides.
   *
   * @param searchText - The new search text.
   */
  const handleSearchChange = (searchText: string) => {
    onSearchValueChange(searchText)
    setPagination((current) => ({ ...current, pageIndex: 0 }))
    setSelection({})
    onSelectionChange(null)
  }

  const failedState = error
    ? { heading: t("media.modal.loadFailed") }
    : undefined

  const table = useDataTable({
    data: error ? [] : (data?.media ?? []),
    columns,
    getRowId: (media) => media.id,
    rowCount: data?.count ?? 0,
    isLoading: isPending,
    rowSelection: {
      state: selection,
      onRowSelectionChange: handleSelectionChange,
    },
    search: { state: searchValue, onSearchChange: handleSearchChange },
    pagination: { state: pagination, onPaginationChange: setPagination },
  })

  return (
    <DataTable instance={table} className="flex-1 overflow-hidden">
      <DataTable.Toolbar className="flex items-center justify-end">
        <div className="w-full md:w-auto">
          <DataTable.Search placeholder={t("media.modal.searchPlaceholder")} />
        </div>
      </DataTable.Toolbar>
      <DataTable.Table
        emptyState={{
          empty: failedState ?? {
            heading: t("media.modal.emptyTitle"),
            description: t("media.modal.emptyDescription"),
          },
          // The table takes this state whenever there is a search text, a failed search included.
          filtered: failedState ?? {
            heading: t("media.noResults.title"),
            description: t("media.noResults.description"),
          },
        }}
      />
      <DataTable.Pagination />
    </DataTable>
  )
}
