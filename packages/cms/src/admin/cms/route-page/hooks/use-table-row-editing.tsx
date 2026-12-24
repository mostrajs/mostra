import { PencilSquare, Trash } from "@medusajs/icons"
import { useCallback } from "react"
import { useNavigate } from "react-router-dom"
import type { ClientCollection } from "../../../../lib/collection/admin-shared"
import { useAdminTranslation } from "../../../hooks/use-admin-translation"
import { buildPath } from "../../common/route/utils/build-path"
import type { DocumentRowAction } from "../../document-list-table/types/document-row-action"
import { buildTableRowPath } from "../utils/build-table-row-path"
import { useDeleteTableDocument } from "./use-delete-table-document"
import type { DocumentRow } from "../../../../workflows/cms/types/document"
import { EditMode } from "../../../../lib/config/admin-shared"

/**
 * Decides how the rows of a collection's table are edited, as its `admin.edit` says, wherever the table
 * stands: `"page"` opens a row's document page under the collection's route; `"drawer"` opens a drawer over
 * the page the table stands on, named by the table's key, from the row or its **Edit**, beside
 * **Delete** behind a confirmation.
 *
 * @param collection - The collection the table lists.
 * @param routeSlug - The slug of the route whose page shows the table.
 * @param tableKey - The table's key on the page.
 * @returns The path a row opens, and a row's menu for a drawer-edited collection.
 */
export const useTableRowEditing = (
  collection: ClientCollection,
  routeSlug: string | undefined,
  tableKey: string
) => {
  const { t } = useAdminTranslation()
  const navigate = useNavigate()
  const deleteDocument = useDeleteTableDocument(collection.slug)
  const isDrawer = collection.admin.edit === EditMode.DRAWER

  const buildRowPath = useCallback(
    (id: string) =>
      isDrawer
        ? buildTableRowPath(routeSlug, tableKey, id)
        : buildPath(collection.admin.route, collection.slug, id),
    [collection.admin.route, collection.slug, isDrawer, routeSlug, tableKey]
  )

  const listRowActions = useCallback(
    (document: DocumentRow): DocumentRowAction[] => [
      {
        icon: <PencilSquare />,
        label: t("actions.edit"),
        onClick: () => navigate(buildRowPath(document.id)),
      },
      {
        icon: <Trash />,
        label: t("actions.delete"),
        onClick: () => deleteDocument(document.id),
      },
    ],
    [deleteDocument, navigate, buildRowPath, t]
  )

  return { buildRowPath, listRowActions: isDrawer ? listRowActions : undefined }
}
