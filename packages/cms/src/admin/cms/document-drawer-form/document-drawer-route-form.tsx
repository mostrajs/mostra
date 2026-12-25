import { RouteDrawer, useRouteModal } from "@medusajs/dashboard/components"
import type { ClientCollection } from "../../../lib/collection/admin-shared"
import { DocumentDrawerForm } from "./document-drawer-form"
import type { AdminDocument } from "../../../workflows/cms/types/admin-document"

type DocumentDrawerRouteFormProps = {
  collection: ClientCollection
  /**
   * The keys of the sections the form edits, the same array across renders. Left out, the form edits
   * every section.
   */
  sectionKeys?: string[]
  /** The document, `null` before a singleton's first save. */
  document: AdminDocument | null
  /** The page the drawer closes to after a save. */
  successPath: string
}

/**
 * The drawer form on a route of the plugin, inside a `RouteDrawer`: the route's form asks before unsaved
 * changes are dropped, and a save closes the drawer to the page the route names.
 *
 * @param props - The collection, the sections' keys, the document, and the page closed to.
 */
export const DocumentDrawerRouteForm = ({
  collection,
  sectionKeys,
  document,
  successPath,
}: DocumentDrawerRouteFormProps) => {
  const { handleSuccess } = useRouteModal()

  return (
    <DocumentDrawerForm
      collection={collection}
      sectionKeys={sectionKeys}
      document={document}
      Frame={RouteDrawer.Form}
      onSaved={() => handleSuccess(successPath)}
    />
  )
}
