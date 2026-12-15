import { RouteDrawer } from "@medusajs/dashboard/components"
import { Heading } from "@medusajs/ui"
import { useMemo } from "react"
import { useParams } from "react-router-dom"
import { listSectionCards } from "../../../../../../../cms/page-sections/utils/list-section-cards"
import { useSingletonDocuments } from "../../../../../../../cms/common/hooks/use-singleton-documents"
import { DocumentDrawerRouteForm } from "../../../../../../../cms/document-drawer-form"
import { buildPath } from "../../../../../../../cms/common/utils/build-path"
import { useRoute } from "../../../../../../../hooks/use-route"

/**
 * The drawer over a route's page that edits one section of a singleton the route shows and edits in
 * drawers, the singleton and the section named in its address. The page under it draws once its route
 * is known, so the singleton is known when the drawer opens.
 *
 * @throws The request's error, and an error for a singleton the route does not show, one edited on its
 * page, or a section it does not have, for the dashboard's error boundary.
 */
const SingletonSectionEditPage = () => {
  const { slug, singleton, section } = useParams()
  const route = useRoute(slug!)
  const collection = route.data?.collections.find(
    (candidate) =>
      candidate.slug === singleton &&
      candidate.singleton &&
      candidate.admin.edit === "drawer"
  )
  const { documents, isError, error } = useSingletonDocuments(
    collection ? [collection.slug] : []
  )
  const document = collection && documents?.[collection.slug]
  // The same array across renders, as the form builds its schema and defaults from it.
  const sections = useMemo(() => [section!], [section])
  const cards = collection && listSectionCards(collection)
  const card =
    cards && [...cards.main, ...cards.side].find(({ key }) => key === section)

  if (route.isError) {
    throw route.error
  }

  if (isError) {
    throw error
  }

  if (route.isSuccess && (!collection || !card)) {
    throw new Error(`No section "${section}" of "${singleton}" in "${slug}"`)
  }

  return (
    <RouteDrawer prev={buildPath(slug)}>
      <RouteDrawer.Header>
        <RouteDrawer.Title asChild>
          <Heading>{card?.label}</Heading>
        </RouteDrawer.Title>
        {card?.description && (
          <RouteDrawer.Description>{card.description}</RouteDrawer.Description>
        )}
      </RouteDrawer.Header>
      {collection && card && document !== undefined && (
        <DocumentDrawerRouteForm
          collection={collection}
          sections={sections}
          document={document}
          successPath={buildPath(slug)}
        />
      )}
    </RouteDrawer>
  )
}

export default SingletonSectionEditPage
