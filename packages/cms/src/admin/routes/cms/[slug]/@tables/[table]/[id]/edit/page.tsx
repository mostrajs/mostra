import { RouteDrawer } from "@medusajs/dashboard/components"
import { Heading } from "@medusajs/ui"
import { useParams } from "react-router-dom"
import { DocumentDrawerRouteForm } from "../../../../../../../cms/document-drawer-form"
import { useFreshRead } from "../../../../../../../cms/common/hooks/use-fresh-read"
import { buildPath } from "../../../../../../../cms/common/route/utils/build-path"
import { findPageTable } from "../../../../../../../cms/common/route/utils/find-page-table"
import { useDocument } from "../../../../../../../hooks/api/documents/documents"
import { useCollection } from "../../../../../../../hooks/use-collection"
import { useRoute } from "../../../../../../../hooks/use-route"
import { useAdminTranslation } from "../../../../../../../hooks/use-admin-translation"
import { EditMode } from "../../../../../../../../lib/config/admin-shared"

/**
 * The drawer over a route's page that edits a row of one of the page's tables, named by its key, of a
 * drawer-edited collection. It has the collection's whole form, every section of it. A save is live and goes
 * back to the page. The form opens once the row was read after the drawer opened, and stays open when a later
 * read fails.
 *
 * @throws The requests' errors while there is no row to show, and an error for a key under which the page shows no table or for a
 * collection that is not edited in a drawer, for the dashboard's error boundary.
 */
const TableDocumentEditPage = () => {
  const { slug, table: key, id } = useParams()
  const { t } = useAdminTranslation()
  const route = useRoute(slug!)
  const tableSlug =
    route.data && findPageTable(route.data.route, route.data.collections, key!)
  const table = useCollection(tableSlug ?? "")
  const document = useDocument(tableSlug ?? "", id!, {
    enabled: Boolean(tableSlug),
  })
  const read = useFreshRead(id, document.data, document.isFetchedAfterMount)

  if (route.isError) {
    throw route.error
  }

  if (document.isError && !read) {
    throw document.error
  }

  if (route.isSuccess && !tableSlug) {
    throw new Error(`"${slug}" shows no table under "${key}"`)
  }

  if (table.data && table.data.admin.edit !== EditMode.DRAWER) {
    throw new Error(`"${tableSlug}" is not edited in a drawer`)
  }

  return (
    <RouteDrawer prev={buildPath(slug)}>
      <RouteDrawer.Header>
        <RouteDrawer.Title asChild>
          <Heading>
            {table.data &&
              t("documents.edit.title", { label: table.data.labels.singular })}
          </Heading>
        </RouteDrawer.Title>
      </RouteDrawer.Header>
      {table.data && read && (
        <DocumentDrawerRouteForm
          collection={table.data}
          document={read.document}
          successPath={buildPath(slug)}
        />
      )}
    </RouteDrawer>
  )
}

export default TableDocumentEditPage
