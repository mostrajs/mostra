import { Form, LayoutComposer } from "@medusajs/dashboard/components"
import { Container, toast } from "@medusajs/ui"
import { type ReactNode, useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { useAdminTranslation } from "../../hooks/use-admin-translation"
import type { ClientCollection } from "../../../lib/collection/types/collection"
import { SINGLETON_EXISTS_MESSAGE } from "../../../lib/collection/constants/singleton"
import { buildEditedDocument } from "../../../lib/document/version/build-edited-document"
import { isStaleVersionMessage } from "../../../lib/document/version/stale-version"
import { MediaFieldsProvider } from "../../components/media"
import {
  type AdminDocumentResponse,
  useRefreshDocument,
} from "../../hooks/api/documents/documents"
import { DocumentHistorySection } from "../document-history-section"
import { DocumentStatusSection } from "../document-status-section"
import { DocumentVersionView } from "../document-version-view"
import { AreaBlocks } from "../common/area-blocks"
import { DocumentValidation } from "../common/document-validation"
import { DocumentFormLayout } from "../common/document-form-layout"
import { DocumentFormProvider } from "../common/document-form-provider"
import { PageBlocksContext } from "../page-layout/page-blocks-context"
import { listFormMedia } from "../common/document-form/utils/list-form-media"
import {
  type DocumentFieldSection,
  buildDocumentFieldSections,
} from "../common/layout/utils/build-document-field-sections"
import { pickFormSections } from "../common/document-form/utils/pick-form-sections"
import { reportServerErrors } from "../common/document-form/utils/report-server-errors"
import type { DocumentFormValues } from "../common/types/document-form"
import { useDocumentFormMedia } from "../common/hooks/use-document-form-media"
import { useDocumentFormChecks } from "../common/hooks/use-document-form-checks"
import { buildEditDefaults } from "../common/document-form/utils/build-edit-defaults"
import { DocumentEditHeader } from "./document-edit-header"
import { useChangedScopes } from "../common/document-form/hooks/use-changed-scopes"
import { useDocumentSave } from "../common/document-form/hooks/use-document-save"
import { DocumentSectionCard } from "./document-section-card"
import { StaleVersionAlert } from "./stale-version-alert"
import type { DocumentWidgetData } from "../../../admin-extensions/types/widget-data"
import type {
  AdminDocument,
  AdminLatestVersion,
} from "../../../workflows/cms/types/admin-document"

type DocumentEditFormProps = {
  collection: ClientCollection
  /**
   * The keys of the sections the form edits, the same array across renders. Left out, the form edits
   * every section.
   */
  sections?: string[]
  /** Whether every section is shown in the main column, whatever its `position`. */
  inMainColumn?: boolean
  /** The document's row, as the store reads it, or `null` before a singleton's first save. */
  document: AdminDocument | null
  /** Its latest version, which the form edits; `null` for a document without versions. */
  latestVersion: AdminLatestVersion | null
  /** The sections the page adds to the side column, after the side sections of the config. */
  aside: ReactNode
  /** Called when the form has to open anew from the document as read last. The page gives it a new key. */
  onReopen: () => void
}

/**
 * Edits a document's own fields on its page and saves them, laid out in the page's two columns.
 *
 * A header of its own holds the title and **Save**. Under it each section the form edits is a card of its
 * own, in the main column or on the side. A card has the section's areas after its fields. With
 * `inMainColumn`, all of them are in the main column. One form spans these sections, and checks and sends
 * nothing of the others. The header and a host's widgets get the whole collection.
 *
 * Checks and sends the validation scopes the editor changed, each with every field, an emptied one as `null`.
 * An area is sent when the editor changed its blocks. An area left as it was is not sent, so the server keeps
 * it as stored. While a save or another action on the document runs, the fields and the blocks are locked.
 * After a save the form stays open, and the next save sends only what changed since.
 *
 * The slug, the taken-value check and the live validation work as in the create modal. The document's id is
 * sent along, so its own values are not taken. A stored slug counts as the editor's, so it follows its source
 * only once emptied. A save the server refuses shows each error on its field, and a toast that names the
 * places of the rest. **Save** waits for a change. A slug is locked until the editor unlocks it, unless its
 * field turns the lock off.
 *
 * The form edits the latest version: its fields come from the version's snapshot, or from the row for a
 * document without versions, and a save sends the version's number back as `mostra_base_version`. A published
 * document's save is a draft until **Publish changes** in the status section. The version's number follows the
 * form's own saves and publishes alone. Reading the document again does not move it, so a colleague's newer
 * version is never written over. A save or publish from an outdated form shows the server's message with
 * **Reload**, keeping what the editor typed until then.
 *
 * The form opens anew, through `onReopen`, after a restore, a discard, an unpublish and **Reload**.
 *
 * The page is drawn in the CMS's layout: these sections stand where the config puts them, and a host's
 * widgets in `cms.document.details` and `.side` follow them in each column, outside the `<form>`, which
 * Customize Layout arranges alone.
 *
 * The history in the side column lists the versions; picking one shows it read-only in place of the
 * form, which stays mounted with what the editor typed, until **Back to latest** or a restore.
 *
 * Before a singleton's first save the form starts from the defaults of its fields, its **Save** creates
 * the document, and the page draws no widgets. A create refused as another editor saved first shows the
 * server's message with **Reload**, keeping what the editor typed until then.
 *
 * @param props - The collection, the sections' keys, whether they all take the main column, and the
 * document's row and latest version. Then the page's other side sections, and the callback that opens the
 * form anew.
 */
export const DocumentEditForm = ({
  collection,
  sections,
  inMainColumn = false,
  document,
  latestVersion,
  aside,
  onReopen,
}: DocumentEditFormProps) => {
  const { t } = useAdminTranslation()
  // The sections the form edits, with the fields and areas they hold.
  const formCollection = useMemo(
    () => pickFormSections(collection, sections),
    [collection, sections]
  )
  const { fields, areas } = formCollection
  const { save, isPending } = useDocumentSave(collection, document)
  const { main: mainSections, side: sideSections } = useMemo(() => {
    const { main, side } = buildDocumentFieldSections(
      formCollection,
      fields,
      areas
    )

    return inMainColumn
      ? { main: [...main, ...side], side: [] }
      : { main, side }
  }, [formCollection, fields, areas, inMainColumn])
  // What a server error's path can land on: the fields the form shows and the areas.
  const formNames = useMemo(
    () => [...fields, ...areas].map(({ name }) => name),
    [fields, areas]
  )

  // The version the form's values come from, which may be older than the one the page read last.
  const [baseVersion, setBaseVersion] = useState(latestVersion?.version ?? null)
  const refresh = useRefreshDocument(document?.id)
  // The server's message for a save or publish from an outdated form, until the editor reloads.
  const [staleMessage, setStaleMessage] = useState<string>()
  // The version picked in the history, shown read-only in place of the form until the editor goes back.
  const [viewedVersionId, setViewedVersionId] = useState<string>()
  // The form stays mounted while a version is shown, so what the editor typed is kept.
  const formSections = viewedVersionId ? "hidden" : "contents"
  const content = useMemo(
    () => buildEditedDocument(document, latestVersion?.snapshot),
    [document, latestVersion]
  )
  // The records the read holds in place of media values, which the pickers show.
  const initialMedia = useMemo(
    () => listFormMedia(formCollection, content),
    [formCollection, content]
  )
  const defaultValues = useMemo(
    () => buildEditDefaults(formCollection, document && content),
    [formCollection, document, content]
  )
  // The whole document as last saved, which a host's component reads beside the form's own values.
  const storedValues = useMemo(
    () => buildEditDefaults(collection, document && content).document,
    [collection, document, content]
  )
  const { resolver, autoFilled, pickCheckedFields, applyAnswer } =
    useChangedScopes(formCollection, defaultValues.document)
  const form = useForm<DocumentFormValues>({ resolver, defaultValues })
  const { mediaRecords, mediaSource, uploadPending, isUploading } =
    useDocumentFormMedia(form, initialMedia)
  const isSaving = isPending || isUploading
  const { onServerErrorsChange, onTakenChange, blockSave } =
    useDocumentFormChecks(form)

  /**
   * Reads the document again, then opens the form anew from it.
   */
  const reload = async () => {
    await refresh()
    onReopen()
  }

  /**
   * Keeps the form open after a publish, on the version the publish made.
   *
   * @param response - The publish's answer.
   */
  const onPublished = (response: AdminDocumentResponse) => {
    applyAnswer(form, response)
    setBaseVersion(response.latest_version?.version ?? null)
    setViewedVersionId(undefined)
  }

  const onSubmit = form.handleSubmit(async ({ document: formValues }) => {
    // The live checks' errors stop the save; the resolver cleared them, so they are shown again.
    if (blockSave()) {
      return
    }

    // Copied now, as the upload writes the stored values into the form.
    const submitted = structuredClone(form.getValues("document"))
    // The chosen files are uploaded first, and the document sent with their stored values.
    const values = await uploadPending(formValues)

    if (!values) {
      toast.error(t("documents.edit.failed"))
      return
    }

    await save(values, baseVersion, {
      onSuccess: (response) => {
        toast.success(t("documents.edit.success"))
        applyAnswer(form, response, submitted, values)
        setBaseVersion(response.latest_version?.version ?? null)
      },
      onError: (error) => {
        if (
          isStaleVersionMessage(error.message) ||
          error.message === SINGLETON_EXISTS_MESSAGE
        ) {
          setStaleMessage(error.message)
          return
        }

        reportServerErrors({
          form,
          message: error.message,
          fields: formNames,
          collection,
          title: t("documents.edit.failed"),
        })
      },
    })
  })

  /**
   * Shows why the server refused a publish, on the fields and in a toast, or the alert of an outdated form.
   *
   * @param message - The error's message, one `<path>: <message>` per line.
   */
  const onPublishRefused = (message: string) => {
    if (isStaleVersionMessage(message)) {
      setStaleMessage(message)
      return
    }

    reportServerErrors({
      form,
      message,
      fields: formNames,
      collection,
      title: t("documents.publishing.publishFailed"),
    })
  }

  /**
   * Renders one section of the config as a card of its own: its fields in its layout, then its areas.
   *
   * @param section - The section, its layout and its areas.
   * @returns The card.
   */
  const renderSection = (section: DocumentFieldSection) => (
    <DocumentSectionCard
      key={section.key}
      label={section.label}
      description={section.description}
    >
      <DocumentFormLayout fields={fields} layout={section.layout} />
      {section.areas.map((area) => (
        <AreaBlocks
          key={area.name}
          area={area}
          name={`document.${area.name}`}
          showLabel
        />
      ))}
    </DocumentSectionCard>
  )

  return (
    <MediaFieldsProvider
      source={mediaSource}
      records={mediaRecords}
      stackedModals={false}
    >
      <DocumentFormProvider
        form={form}
        collection={formCollection}
        wholeCollection={collection}
        storedValues={storedValues}
        documentId={document?.id}
        autoFilled={autoFilled}
        pickCheckedFields={pickCheckedFields}
        onTakenChange={onTakenChange}
        onServerErrorsChange={onServerErrorsChange}
      >
        <Form {...form}>
          <DocumentValidation />
          <PageBlocksContext.Provider
            value={{
              main: (
                <>
                  {staleMessage && (
                    <StaleVersionAlert
                      message={staleMessage}
                      onReload={reload}
                    />
                  )}
                  {viewedVersionId && document && (
                    <DocumentVersionView
                      collection={collection}
                      documentId={document.id}
                      versionId={viewedVersionId}
                      baseVersion={baseVersion}
                      hasUnsavedChanges={form.formState.isDirty}
                      onBack={() => setViewedVersionId(undefined)}
                      onRestored={onReopen}
                      onStale={setStaleMessage}
                    />
                  )}
                  <div className={formSections}>
                    <Container className="p-0">
                      <form onSubmit={onSubmit}>
                        <DocumentEditHeader
                          collection={collection}
                          document={document}
                          content={content}
                          baseVersion={baseVersion}
                          isSaving={isSaving}
                          isDirty={form.formState.isDirty}
                          onDiscarded={onReopen}
                          onStale={setStaleMessage}
                        />
                      </form>
                    </Container>
                    {mainSections.map(renderSection)}
                  </div>
                </>
              ),
              side: (
                <>
                  {/* Without drafts every save is live: no status to publish, no history to show. */}
                  {collection.drafts && document && (
                    <DocumentStatusSection
                      collection={collection.slug}
                      document={document}
                      baseVersion={baseVersion}
                      hasUnsavedChanges={form.formState.isDirty}
                      onPublished={onPublished}
                      onPublishRefused={onPublishRefused}
                      onUnpublished={reload}
                    />
                  )}
                  <div className={formSections}>
                    {sideSections.map(renderSection)}
                  </div>
                  {collection.drafts && document && (
                    <DocumentHistorySection
                      collection={collection}
                      documentId={document.id}
                      selectedVersionId={viewedVersionId}
                      onSelect={(version) => setViewedVersionId(version.id)}
                    />
                  )}
                  {aside}
                </>
              ),
            }}
          >
            <LayoutComposer
              widgetsZonePrefix="cms.document.details"
              preferredLayoutId="cms:two-column"
              hasOutlet={false}
              // A host's widgets read the document, so they wait for its first save.
              disableWidgets={!document}
              data={
                document &&
                ({ collection, document } satisfies DocumentWidgetData)
              }
              sections={{ main: null, side: null }}
            />
          </PageBlocksContext.Provider>
        </Form>
      </DocumentFormProvider>
    </MediaFieldsProvider>
  )
}
