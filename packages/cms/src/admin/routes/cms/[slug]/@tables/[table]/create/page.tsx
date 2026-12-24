import { RouteFocusModal } from "@medusajs/dashboard/components"
import { useParams } from "react-router-dom"
import { DocumentCreateRouteForm } from "../../../../../../cms/document-create-form"
import { buildPath } from "../../../../../../cms/common/route/utils/build-path"
import { findTableCollectionSlug } from "../../../../../../cms/common/route/utils/find-table-collection-slug"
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
  const routeQuery = useRoute(slug!)
  const collectionSlug =
    routeQuery.data &&
    findTableCollectionSlug(
      routeQuery.data.route,
      routeQuery.data.collections,
      key!
    )
  const collectionQuery = useCollection(collectionSlug ?? "")

  if (routeQuery.isError) {
    throw routeQuery.error
  }

  if (routeQuery.isSuccess && !collectionSlug) {
    throw new Error(`"${slug}" shows no table under "${key}"`)
  }

  return (
    <RouteFocusModal prev={buildPath(slug)}>
      {collectionQuery.data && (
        <DocumentCreateRouteForm
          collection={collectionQuery.data}
          successPath={
            collectionQuery.data.admin.edit === EditMode.DRAWER
              ? buildPath(slug)
              : undefined
          }
        />
      )}
    </RouteFocusModal>
  )
}

export default TableDocumentCreatePage
