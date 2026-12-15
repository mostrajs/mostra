import { Spinner } from "@medusajs/icons"
import { useState } from "react"
import { useParams } from "react-router-dom"
import { SINGLETON_ID } from "../../../../../../admin-extensions/constants/singleton-id"
import { useSingletonDocuments } from "../../../../../cms/common/hooks/use-singleton-documents"
import { DocumentDetailsSection } from "../../../../../cms/document-details-section"
import { DocumentEditForm } from "../../../../../cms/document-edit-form"
import { useRoute } from "../../../../../hooks/use-route"
import { useDocument } from "../../../../../hooks/api/documents/documents"

/**
 * A document's page, at `/cms/<route>/<collection>/<id>`: its fields in sections with **Save**, the
 * collection's sections in either column, and when and by whom it was created and changed on the side.
 *
 * With `SINGLETON_ID` in place of the id, the page edits a singleton edited on its page: its document, or
 * the empty values before its first save. Any other id names a document of a list. Both reads run on
 * every render, each turned off for the other case.
 *
 * The form stays open while the page reads the document again, as after a save. It opens anew for another
 * document, and when the form asks for it.
 *
 * An unknown document fails its request with a 404, which reaches the dashboard's error boundary.
 *
 * @throws The requests' errors, and an error for a collection the route does not show as a list, or as
 * a singleton edited on its page, for the dashboard's error boundary.
 */
const DocumentPage = () => {
  const { slug, collection: name, id } = useParams()
  const isSingleton = id === SINGLETON_ID
  // How many times the form asked to open anew, part of its key.
  const [reopened, setReopened] = useState(0)
  const onReopen = () => setReopened((count) => count + 1)
  const route = useRoute(slug!)
  const collection = route.data?.collections.find(
    (candidate) =>
      candidate.slug === name &&
      (isSingleton
        ? candidate.singleton && candidate.admin.edit === "page"
        : !candidate.singleton)
  )
  const list = useDocument(name!, id!, {
    enabled: Boolean(collection) && !isSingleton,
  })
  const singleton = useSingletonDocuments(
    collection && isSingleton ? [collection.slug] : []
  )

  if (route.isError) {
    throw route.error
  }

  if (route.isSuccess && !collection) {
    throw new Error(
      isSingleton
        ? `Page "${slug}" holds no singleton "${name}" edited on its page`
        : `Page "${slug}" holds no list "${name}"`
    )
  }

  if (list.isError) {
    throw list.error
  }

  if (singleton.isError) {
    throw singleton.error
  }

  if (!collection || (isSingleton ? !singleton.documents : !list.data)) {
    return (
      <div className="flex justify-center py-16">
        <Spinner className="text-ui-fg-interactive animate-spin" />
      </div>
    )
  }

  if (isSingleton) {
    const document = singleton.documents![collection.slug]

    return (
      <DocumentEditForm
        // Without the document's id, as the first save, which gives it, keeps the form open.
        key={`${collection.slug}-${reopened}`}
        collection={collection}
        document={document}
        latestVersion={null}
        onReopen={onReopen}
        aside={
          document && (
            <DocumentDetailsSection document={document} latestVersion={null} />
          )
        }
      />
    )
  }

  const { document, latest_version } = list.data!

  return (
    <DocumentEditForm
      // Without the version's number, as a save and a publish keep the form open.
      key={`${document.id}-${reopened}`}
      collection={collection}
      document={document}
      latestVersion={latest_version}
      onReopen={onReopen}
      aside={
        <DocumentDetailsSection
          document={document}
          latestVersion={latest_version}
        />
      }
    />
  )
}

export default DocumentPage
