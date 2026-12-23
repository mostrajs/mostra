import { Button, Heading, Text } from "@medusajs/ui"
import { useAdminTranslation } from "../../hooks/use-admin-translation"
import { useIsDocumentBusy } from "../../hooks/use-is-document-busy"
import type { ClientCollection } from "../../../lib/collection/admin-shared"
import { isPublishedRow } from "../../../lib/document/admin-shared"
import { DocumentActionMenu } from "../document-action-menu"
import type { AdminDocument } from "../../../workflows/cms/types/admin-document"

type DocumentEditHeaderProps = {
  collection: ClientCollection
  /** The document's row, as the store reads it, or `null` before a singleton's first save. */
  document: AdminDocument | null
  /** What the form edits: the latest version's content, or the row for a document without versions. */
  content: Record<string, unknown>
  /** The number of the version the form edits; `null` for a document without versions. */
  baseVersion: number | null
  /** Whether a save, its uploads included, is running. */
  isSaving: boolean
  /** Whether the editor changed anything since the form opened or was saved. */
  isDirty: boolean
  /** Called once the draft is discarded, as the form then holds outdated values. */
  onDiscarded: () => void
  /** Called with the message of an action from an outdated form. */
  onStale: (message: string) => void
}

/**
 * The header of a document's form. It shows the document's title, or the collection's name while it has none,
 * and a note that a published document's save is a draft. **Save** or **Save draft** waits for a change and
 * for a running action. The action menu is beside it. Without drafts every save is live, so the note says so
 * and the button is **Save**. A singleton has no action menu: without drafts it would hold **Delete** alone,
 * which a singleton refuses.
 *
 * @param props - The collection, the document's row, the content the form edits and its version. Then whether
 * a save runs, whether anything changed, and the callbacks for a discard and for an outdated form.
 */
export const DocumentEditHeader = ({
  collection,
  document,
  content,
  baseVersion,
  isSaving,
  isDirty,
  onDiscarded,
  onStale,
}: DocumentEditHeaderProps) => {
  const { t } = useAdminTranslation()
  const isBusy = useIsDocumentBusy()
  const published = isPublishedRow(document)
  const savesDraft = collection.drafts && published
  const title = collection.admin.useAsTitle
    ? content[collection.admin.useAsTitle]
    : undefined

  return (
    <div className="flex items-center justify-between gap-x-4 px-6 py-4">
      <div className="flex flex-col gap-y-1">
        <Heading>
          {typeof title === "string" && title
            ? title
            : collection.labels.singular}
        </Heading>
        {(savesDraft || !collection.drafts) && (
          <Text size="small" className="text-ui-fg-subtle">
            {savesDraft
              ? t("documents.edit.liveNote")
              : t("documents.edit.liveOnSaveNote")}
          </Text>
        )}
      </div>
      <div className="flex items-center gap-x-2">
        <Button
          size="small"
          type="submit"
          isLoading={isSaving}
          disabled={!isDirty || isBusy}
        >
          {savesDraft ? t("documents.edit.saveDraft") : t("actions.save")}
        </Button>
        {!collection.singleton && document && (
          <DocumentActionMenu
            collection={collection}
            document={document}
            baseVersion={baseVersion}
            onDiscarded={onDiscarded}
            onStale={onStale}
          />
        )}
      </div>
    </div>
  )
}
