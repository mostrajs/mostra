import { RouteDrawer } from "@medusajs/dashboard/components"
import { Heading } from "@medusajs/ui"
import { useParams } from "react-router-dom"
import { DocumentDrawerRouteForm } from "../../../../../../../cms/document-drawer-form"
import { useFreshRead } from "../../../../../../../cms/common/hooks/use-fresh-read"
import { buildPath } from "../../../../../../../cms/common/route/utils/build-path"
import { findTableCollectionSlug } from "../../../../../../../cms/common/route/utils/find-table-collection-slug"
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
  const routeQuery = useRoute(slug!)
  const collectionSlug =
    routeQuery.data &&
    findTableCollectionSlug(
      routeQuery.data.route,
      routeQuery.data.collections,
      key!
    )
  const collectionQuery = useCollection(collectionSlug ?? "")
  const documentQuery = useDocument(collectionSlug ?? "", id!, {
    enabled: Boolean(collectionSlug),
  })
  const read = useFreshRead(
    id,
    documentQuery.data,
    documentQuery.isFetchedAfterMount
  )

  if (routeQuery.isError) {
    throw routeQuery.error
  }

  if (documentQuery.isError && !read) {
    throw documentQuery.error
  }

  if (routeQuery.isSuccess && !collectionSlug) {
    throw new Error(`"${slug}" shows no table under "${key}"`)
  }

  if (
    collectionQuery.data &&
    collectionQuery.data.admin.edit !== EditMode.DRAWER
  ) {
    throw new Error(`"${collectionSlug}" is not edited in a drawer`)
  }

  return (
    <RouteDrawer prev={buildPath(slug)}>
      <RouteDrawer.Header>
        <RouteDrawer.Title asChild>
          <Heading>
            {collectionQuery.data &&
              t("documents.edit.title", {
                label: collectionQuery.data.labels.singular,
              })}
          </Heading>
        </RouteDrawer.Title>
      </RouteDrawer.Header>
      {collectionQuery.data && read && (
        <DocumentDrawerRouteForm
          collection={collectionQuery.data}
          document={read.document}
          successPath={buildPath(slug)}
        />
      )}
    </RouteDrawer>
  )
}

export default TableDocumentEditPage
