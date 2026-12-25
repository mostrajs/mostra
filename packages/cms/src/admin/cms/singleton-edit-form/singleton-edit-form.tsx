import { useState } from "react"
import type { ClientCollection } from "../../../lib/collection/admin-shared"
import { useSingletonDocument } from "../common/hooks/use-singleton-document"
import { DocumentDetailsSection } from "../document-details-section"
import { DocumentEditForm } from "../document-edit-form"
import { PageLoader } from "../common/page-loader"

type SingletonEditFormProps = {
  /** The singleton. */
  collection: ClientCollection
  /** The keys of the sections the page edits, the same array across renders. */
  sectionKeys: string[]
  /** Whether every section is shown in the main column, whatever its `position`. */
  inMainColumn?: boolean
}

/**
 * Edits some sections of a singleton on a page: its document, or the defaults of its fields before its first
 * save. The side shows when and by whom the document was created and changed.
 *
 * The form opens once the document was read after the page opened. It stays open while the document is read
 * again, as after a save, and when that read fails. It opens anew for other sections or another singleton, and
 * when the form asks for it.
 *
 * @param props - The singleton, the sections' keys, and whether they all take the main column.
 * @throws The requests' error while there is no document to show, for the dashboard's error boundary.
 */
export const SingletonEditForm = ({
  collection,
  sectionKeys,
  inMainColumn,
}: SingletonEditFormProps) => {
  // How many times the form asked to open anew, part of its key.
  const [reopenCount, setReopenCount] = useState(0)
  const { document, isError, error } = useSingletonDocument(
    collection.slug,
    reopenCount
  )

  if (isError && document === undefined) {
    throw error
  }

  if (document === undefined) {
    return <PageLoader />
  }

  return (
    <DocumentEditForm
      // Without the document's id, as the first save, which gives it, keeps the form open.
      key={[collection.slug, ...sectionKeys, reopenCount].join("-")}
      collection={collection}
      sectionKeys={sectionKeys}
      inMainColumn={inMainColumn}
      document={document}
      latestVersion={null}
      onReopen={() => setReopenCount((count) => count + 1)}
      aside={
        document && (
          <DocumentDetailsSection document={document} latestVersion={null} />
        )
      }
    />
  )
}
