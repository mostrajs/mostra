import { RouteDrawer } from "@medusajs/dashboard/components"
import { Heading } from "@medusajs/ui"
import { useMemo } from "react"
import { useParams } from "react-router-dom"
import { useSingletonDocument } from "../../../../../../../cms/common/hooks/use-singleton-document"
import { DocumentDrawerRouteForm } from "../../../../../../../cms/document-drawer-form"
import { buildPath } from "../../../../../../../cms/common/utils/build-path"
import { useRoute } from "../../../../../../../hooks/use-route"

/**
 * The drawer over a route's page that edits one section of a singleton the route shows, the singleton
 * and the section named in its address. The page under it draws once its route is known, so the singleton
 * is known when the drawer opens.
 *
 * The form opens once the document was read after the drawer opened. It stays open while the document is read
 * again, as after a first save that another editor was ahead of.
 *
 * @throws The request's error, for the dashboard's error boundary. Also an error for a singleton the route
 * does not show, or a section it does not have or does not edit in a drawer.
 */
const SingletonSectionEditPage = () => {
  const { slug, singleton, section: key } = useParams()
  const route = useRoute(slug!)
  const collection = route.data?.collections.find(
    (candidate) => candidate.slug === singleton && candidate.singleton
  )
  const section = collection?.admin.sections.find(
    (candidate) => candidate.key === key && candidate.edit === "drawer"
  )
  const { document, isError, error } = useSingletonDocument(collection?.slug)
  // The same array across renders, as the form builds its schema and defaults from it.
  const sections = useMemo(() => [key!], [key])

  if (route.isError) {
    throw route.error
  }

  if (isError) {
    throw error
  }

  if (route.isSuccess && !section) {
    throw new Error(
      `No section "${key}" of "${singleton}" edited in a drawer in "${slug}"`
    )
  }

  return (
    <RouteDrawer prev={buildPath(slug)}>
      <RouteDrawer.Header>
        <RouteDrawer.Title asChild>
          <Heading>{section?.label}</Heading>
        </RouteDrawer.Title>
        {section?.description && (
          <RouteDrawer.Description>
            {section.description}
          </RouteDrawer.Description>
        )}
      </RouteDrawer.Header>
      {collection && section && document !== undefined && (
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
