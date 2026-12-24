import { RouteFocusModal } from "@medusajs/dashboard/components"
import { useParams } from "react-router-dom"
import { DocumentCreateRouteForm } from "../../../../../../cms/document-create-form"
import { buildPath } from "../../../../../../cms/common/route/utils/build-path"
import { findPageTable } from "../../../../../../cms/common/route/utils/find-page-table"
import { useCollection } from "../../../../../../hooks/use-collection"
import { useRoute } from "../../../../../../hooks/use-route"
import { EditMode } from "../../../../../../../lib/config/admin-shared"

/**
 * The modal over a route's page that creates a document from **Add** of one of the page's tables, named
 * by its key, then comes back to the page for a collection edited in drawers, or opens the new
 * document's page.
 *
 * @throws The collection list's error, and an error for a key under which the page shows no table, for
 * the dashboard's error boundary.
 */
const TableDocumentCreatePage = () => {
  const { slug, table: key } = useParams()
  const route = useRoute(slug!)
  const tableSlug =
    route.data && findPageTable(route.data.route, route.data.collections, key!)
  const table = useCollection(tableSlug ?? "")

  if (route.isError) {
    throw route.error
  }

  if (route.isSuccess && !tableSlug) {
    throw new Error(`"${slug}" shows no table under "${key}"`)
  }

  return (
    <RouteFocusModal prev={buildPath(slug)}>
      {table.data && (
        <DocumentCreateRouteForm
          collection={table.data}
          successPath={
            table.data.admin.edit === EditMode.DRAWER
              ? buildPath(slug)
              : undefined
          }
        />
      )}
    </RouteFocusModal>
  )
}

export default TableDocumentCreatePage
