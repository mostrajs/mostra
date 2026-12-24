import { RouteDrawer } from "@medusajs/dashboard/components"
import { Heading } from "@medusajs/ui"
import { useParams } from "react-router-dom"
import { useSingletonDocument } from "../../../../../../../cms/common/hooks/use-singleton-document"
import { DocumentDrawerRouteForm } from "../../../../../../../cms/document-drawer-form"
import { buildPath } from "../../../../../../../cms/common/route/utils/build-path"
import { useSingletonSection } from "../../../../../../../cms/common/hooks/use-singleton-section"
import { EditMode } from "../../../../../../../../lib/config/admin-shared"

/**
 * The drawer over a route's page that edits one section of a singleton the route shows, the singleton
 * and the section named in its address. The page under it draws once its route is known, so the singleton
 * is known when the drawer opens.
 *
 * The form opens once the document was read after the drawer opened. It stays open while the document is read
 * again, as after a first save that another editor was ahead of, and when that read fails.
 *
 * @throws The request's error while there is no document to show, for the dashboard's error boundary. Also an error for a singleton the route
 * does not show, or a section it does not have or does not edit in a drawer.
 */
const SingletonSectionEditPage = () => {
  const { slug, singleton, section: key } = useParams()
  const { collection, section, sectionKeys, isMissing } = useSingletonSection({
    route: slug!,
    singleton,
    section: key!,
    edit: EditMode.DRAWER,
  })
  const { document, isError, error } = useSingletonDocument(collection?.slug)

  if (isError && document === undefined) {
    throw error
  }

  if (isMissing) {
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
          sectionKeys={sectionKeys}
          document={document}
          successPath={buildPath(slug)}
        />
      )}
    </RouteDrawer>
  )
}

export default SingletonSectionEditPage
