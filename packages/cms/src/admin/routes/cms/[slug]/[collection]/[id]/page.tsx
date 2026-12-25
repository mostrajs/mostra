import { useMemo, useState } from "react"
import { useParams } from "react-router-dom"
import { SINGLETON_ID } from "../../../../../../admin-extensions/constants/singleton-id"
import { useFreshRead } from "../../../../../cms/common/hooks/use-fresh-read"
import { DocumentDetailsSection } from "../../../../../cms/document-details-section"
import { DocumentEditForm } from "../../../../../cms/document-edit-form"
import { SingletonEditForm } from "../../../../../cms/singleton-edit-form"
import { useRoute } from "../../../../../hooks/use-route"
import { useDocument } from "../../../../../hooks/api/documents/documents"
import { PageLoader } from "../../../../../cms/common/page-loader"

/**
 * A document's page, at `/cms/<route>/<collection>/<id>`: its fields in sections with **Save**, the
 * collection's sections in either column, and when and by whom it was created and changed on the side.
 *
 * With `SINGLETON_ID` in place of the id, the page edits the sections of a singleton that share it. Any
 * other id names a document of a list, which is read only then.
 *
 * The form opens once the document was read after the page opened. It stays open while the page reads the
 * document again, as after a save, and when that read fails. It opens anew for another document, and when the
 * form asks for it.
 *
 * An unknown document fails its request with a 404, which reaches the dashboard's error boundary.
 *
 * @throws The requests' errors while there is no document to show, for the dashboard's error boundary. Also
 * an error for a collection the route does not show as a list, or as a singleton with sections that share its
 * page.
 */
const DocumentPage = () => {
  const { slug, collection: name, id } = useParams()
  const isSingleton = id === SINGLETON_ID
  // How many times the form asked to open anew, part of its key.
  const [reopenCount, setReopenCount] = useState(0)
  const routeQuery = useRoute(slug!)
  const collection = routeQuery.data?.collections.find(
    (candidate) =>
      candidate.slug === name &&
      (isSingleton
        ? candidate.singleton &&
          candidate.admin.sections.some(({ sharesPage }) => sharesPage)
        : !candidate.singleton)
  )
  // The same array across renders, as the form builds its schema and defaults from it.
  const sharedSectionKeys = useMemo(
    () =>
      (collection?.admin.sections ?? [])
        .filter(({ sharesPage }) => sharesPage)
        .map(({ key }) => key),
    [collection]
  )
  const documentQuery = useDocument(name!, id!, {
    enabled: Boolean(collection) && !isSingleton,
  })
  const read = useFreshRead(
    id,
    documentQuery.data,
    documentQuery.isFetchedAfterMount
  )

  if (routeQuery.isError) {
    throw routeQuery.error
  }

  if (routeQuery.isSuccess && !collection) {
    throw new Error(
      isSingleton
        ? `Page "${slug}" holds no singleton "${name}" edited on its page`
        : `Page "${slug}" holds no list "${name}"`
    )
  }

  if (documentQuery.isError && !read) {
    throw documentQuery.error
  }

  if (collection && isSingleton) {
    return (
      <SingletonEditForm
        collection={collection}
        sectionKeys={sharedSectionKeys}
      />
    )
  }

  if (!collection || !read) {
    return <PageLoader />
  }

  const { document, latest_version } = read

  return (
    <DocumentEditForm
      // Without the version's number, as a save and a publish keep the form open.
      key={`${document.id}-${reopenCount}`}
      collection={collection}
      document={document}
      latestVersion={latest_version}
      onReopen={() => setReopenCount((count) => count + 1)}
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
