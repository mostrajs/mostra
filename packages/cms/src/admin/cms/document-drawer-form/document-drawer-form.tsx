import { Button, Drawer, Heading, Text, toast } from "@medusajs/ui"
import { useQueryClient } from "@tanstack/react-query"
import { useMemo } from "react"
import { useForm } from "react-hook-form"
import { useAdminTranslation } from "../../hooks/use-admin-translation"
import type { ClientCollection } from "../../../lib/collection/types/collection"
import { MediaFieldsProvider } from "../../components/media"
import {
  documentsQueryKeys,
  useCreateDocument,
  useUpdateDocument,
} from "../../hooks/api/documents/documents"
import { DocumentFormLayout } from "../common/document-form-layout"
import { DocumentFormProvider } from "../common/document-form-provider"
import { DocumentValidation } from "../common/document-validation"
import { useDocumentFormChecks } from "../common/hooks/use-document-form-checks"
import { useDocumentFormMedia } from "../common/hooks/use-document-form-media"
import type {
  DocumentFormFrame,
  DocumentFormValues,
} from "../common/types/document-form"
import { pickFormSections } from "../common/utils/pick-form-sections"
import { sectionDocumentFields } from "../common/utils/section-document-fields"
import { setServerErrors } from "../common/utils/set-server-errors"
import { collectFormMedia } from "../document-edit-form/collect-form-media"
import {
  buildEditDefaults,
  buildUpdatePayload,
} from "../document-edit-form/config"
import { useChangedScopes } from "../document-edit-form/hooks/use-changed-scopes"
import type { AdminDocument } from "../../../workflows/cms/types/admin-document"

type DocumentDrawerFormProps = {
  collection: ClientCollection
  /**
   * The keys of the sections the form edits, the same array across renders. Left out, the form edits
   * every section.
   */
  sections?: string[]
  /** The document, `null` before a singleton's first save. */
  document: AdminDocument | null
  /** Called once the document is saved; the shell closes the drawer. */
  onSaved: () => void
  /** What wraps the form in its drawer: the route's form on the plugin's pages. */
  Frame: DocumentFormFrame
}

/**
 * Edits sections of a document without drafts in a drawer and saves them live at once: the first save of
 * a singleton creates the document with them, a later one updates it. Several sections show under their
 * headings, the side ones last, and a single one under the drawer's own.
 *
 * Before the document exists, the fields start with their defaults. It checks and sends the validation
 * scopes the editor changed, or every field it shows when nothing changed.
 *
 * The fields, the live validation and the media work as in the document form. A save the server refuses
 * shows each error on its field, and the rest in a toast that names their places. A first save refused
 * because the document exists - another editor saved first - reads the page again, so the next save
 * updates it. It reads no route: the shell around it opens and closes the drawer.
 *
 * @param props - The collection, the sections' keys, the document, what to do after a save, and the
 * form's frame.
 */
export const DocumentDrawerForm = ({
  collection,
  sections,
  document,
  onSaved,
  Frame,
}: DocumentDrawerFormProps) => {
  const { t } = useAdminTranslation()
  const queryClient = useQueryClient()
  const create = useCreateDocument(collection.slug)
  const update = useUpdateDocument(collection.slug, document?.id ?? "")
  // The sections the form edits, with the fields and areas they hold.
  const formCollection = useMemo(
    () => pickFormSections(collection, sections),
    [collection, sections]
  )
  const { fields } = formCollection
  const shownSections = useMemo(() => {
    const { main, side } = sectionDocumentFields(formCollection, fields)

    return [...main, ...side]
  }, [formCollection, fields])

  const initialMedia = useMemo(
    () => (document ? collectFormMedia(formCollection, document) : []),
    [formCollection, document]
  )
  const defaultValues = useMemo(
    () => buildEditDefaults(formCollection, document),
    [formCollection, document]
  )
  // The whole document as last saved, which a host's component reads beside the form's own values.
  const storedValues = useMemo(
    () => buildEditDefaults(collection, document).document,
    [collection, document]
  )
  const { resolver, autoFilled, pickCheckedFields } = useChangedScopes(
    formCollection,
    defaultValues.document
  )
  const form = useForm<DocumentFormValues>({ resolver, defaultValues })
  const { mediaRecords, mediaSource, uploadPending, isUploading } =
    useDocumentFormMedia(form, initialMedia)
  const isSaving = create.isPending || update.isPending || isUploading
  const { onServerErrorsChange, onTakenChange, blockSave } =
    useDocumentFormChecks(form)

  /**
   * Shows a refused save's lines on the fields, and the rest in a toast.
   *
   * @param error - The request's error.
   */
  const onError = (error: Error) => {
    const general = setServerErrors(
      form,
      error.message,
      fields.map(({ name }) => name),
      collection
    )

    if (general.length) {
      toast.error(t("documents.edit.failed"), {
        description: general.join("\n"),
      })
    }
  }

  const onSubmit = form.handleSubmit(async ({ document: formValues }) => {
    // The live checks' errors stop the save; the resolver cleared them, so they are shown again.
    if (blockSave()) {
      return
    }

    // The chosen files are uploaded first, and the changes sent with their stored values.
    const values = await uploadPending(formValues)

    if (!values) {
      return
    }

    /**
     * Confirms the save and hands over to the shell, which closes the drawer over the page.
     */
    const onSuccess = () => {
      toast.success(t("documents.edit.success"))
      onSaved()
    }

    if (document) {
      await update.mutateAsync(buildUpdatePayload(values, null), {
        onSuccess,
        onError,
      })
      return
    }

    await create.mutateAsync(values, {
      onSuccess,
      onError: (error) => {
        // Another editor may have saved first: the page reads the document, which the next save updates.
        queryClient.invalidateQueries({
          queryKey: documentsQueryKeys.lists(),
        })
        onError(error)
      },
    })
  })

  return (
    <MediaFieldsProvider
      source={mediaSource}
      records={mediaRecords}
      stackedModals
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
        <Frame form={form}>
          <form
            onSubmit={onSubmit}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <Drawer.Body className="flex flex-1 flex-col gap-y-4 overflow-y-auto">
              <DocumentValidation />
              <Text size="small" className="text-ui-fg-subtle">
                {t("documents.edit.liveOnSaveNote")}
              </Text>
              {shownSections.map((section) => (
                <div key={section.key} className="flex flex-col gap-y-4">
                  {shownSections.length > 1 &&
                    (section.label || section.description) && (
                      <div className="flex flex-col gap-y-1">
                        {section.label && (
                          <Heading level="h3">{section.label}</Heading>
                        )}
                        {section.description && (
                          <Text size="small" className="text-ui-fg-subtle">
                            {section.description}
                          </Text>
                        )}
                      </div>
                    )}
                  <DocumentFormLayout fields={fields} layout={section.layout} />
                </div>
              ))}
            </Drawer.Body>
            <Drawer.Footer>
              <div className="flex items-center justify-end gap-x-2">
                <Drawer.Close asChild>
                  <Button size="small" variant="secondary" disabled={isSaving}>
                    {t("actions.cancel")}
                  </Button>
                </Drawer.Close>
                <Button size="small" type="submit" isLoading={isSaving}>
                  {t("actions.save")}
                </Button>
              </div>
            </Drawer.Footer>
          </form>
        </Frame>
      </DocumentFormProvider>
    </MediaFieldsProvider>
  )
}
