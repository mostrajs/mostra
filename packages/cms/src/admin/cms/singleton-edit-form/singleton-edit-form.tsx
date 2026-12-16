import { Spinner } from "@medusajs/icons"
import { useState } from "react"
import type { ClientCollection } from "../../../lib/collection/types/collection"
import { useSingletonDocument } from "../common/hooks/use-singleton-document"
import { DocumentDetailsSection } from "../document-details-section"
import { DocumentEditForm } from "../document-edit-form"

type SingletonEditFormProps = {
  /** The singleton. */
  collection: ClientCollection
  /** The keys of the sections the page edits, the same array across renders. */
  sections: string[]
  /** Whether every section is shown in the main column, whatever its `position`. */
  inMainColumn?: boolean
}

/**
 * Edits some sections of a singleton on a page: its document, or the defaults of its fields before its
 * first save, and when and by whom the document was created and changed on the side.
 *
 * The form opens once the document was read after the page opened. It stays open while the document is read
 * again, as after a save. It opens anew for other sections or another singleton, and when the form asks for
 * it.
 *
 * @param props - The singleton, the sections' keys, and whether they all take the main column.
 * @throws The requests' error, for the dashboard's error boundary.
 */
export const SingletonEditForm = ({
  collection,
  sections,
  inMainColumn,
}: SingletonEditFormProps) => {
  // How many times the form asked to open anew, part of its key.
  const [reopened, setReopened] = useState(0)
  const { document, isError, error } = useSingletonDocument(
    collection.slug,
    reopened
  )

  if (isError) {
    throw error
  }

  if (document === undefined) {
    return (
      <div className="flex justify-center py-16">
        <Spinner className="text-ui-fg-interactive animate-spin" />
      </div>
    )
  }

  return (
    <DocumentEditForm
      // Without the document's id, as the first save, which gives it, keeps the form open.
      key={[collection.slug, ...sections, reopened].join("-")}
      collection={collection}
      sections={sections}
      inMainColumn={inMainColumn}
      document={document}
      latestVersion={null}
      onReopen={() => setReopened((count) => count + 1)}
      aside={
        document && (
          <DocumentDetailsSection document={document} latestVersion={null} />
        )
      }
    />
  )
}
