import { ActionMenu } from "@medusajs/dashboard/components"
import { ArrowUturnLeft, Trash } from "@medusajs/icons"
import { toast, usePrompt } from "@medusajs/ui"
import { useAdminTranslation } from "../../hooks/use-admin-translation"
import { useIsDocumentBusy } from "../../hooks/use-is-document-busy"
import { useNavigate } from "react-router-dom"
import {
  isPublishedRow,
  isStaleVersionMessage,
  DocumentUpdateAction,
} from "../../../lib/document/admin-shared"
import type { ClientCollection } from "../../../lib/collection/admin-shared"
import { buildPath } from "../common/route/utils/build-path"
import {
  useDocumentVersionAction,
  useDeleteDocument,
} from "../../hooks/api/documents/documents"
import type { AdminDocument } from "../../../workflows/cms/types/admin-document"

type DocumentActionMenuProps = {
  /** The collection, whose route's page a delete returns to. */
  collection: Pick<ClientCollection, "slug" | "admin">
  /** The document's row, with whether a draft waits to be published. */
  document: AdminDocument
  /** The number of the version the form edits, sent with a discard. */
  baseVersion: number | null
  /** Called once the draft is discarded, as the form then holds outdated values. */
  onDiscarded: () => void
  /** Called with the message of a discard from an outdated form. */
  onStale: (message: string) => void
}

/**
 * The action menu of a document's page, with **Discard changes** and **Delete**, each behind a confirmation.
 * **Discard changes** is there while a published document holds a draft. It returns the document to its
 * published content and keeps the draft in the history. The menu closes on a click, so a toast shows that the
 * action runs, and then its result. Both wait while another action runs. A deleted document's page goes back
 * to the table.
 *
 * @param props - The collection, the document, the form's version, and the callbacks for a discard and
 * for an outdated form.
 */
export const DocumentActionMenu = ({
  collection,
  document,
  baseVersion,
  onDiscarded,
  onStale,
}: DocumentActionMenuProps) => {
  const { t } = useAdminTranslation()
  const isBusy = useIsDocumentBusy()
  const prompt = usePrompt()
  const navigate = useNavigate()
  const { mutateAsync } = useDeleteDocument(collection.slug)
  const discardMutation = useDocumentVersionAction(
    collection.slug,
    document.id,
    DocumentUpdateAction.DISCARD
  )

  /**
   * Discards the draft once the editor confirms.
   */
  const onDiscard = async () => {
    const confirmed = await prompt({
      title: t("documents.discard.title"),
      description: t("documents.discard.description"),
      confirmText: t("documents.discard.action"),
      cancelText: t("actions.cancel"),
    })

    if (!confirmed) {
      return
    }

    const toastId = toast.loading(t("documents.discard.pending"), {
      duration: Infinity,
    })

    // The toast follows the promise, as the mutation's own callbacks do not run once the editor left the
    // page.
    try {
      await discardMutation.mutateAsync(
        { mostra_base_version: baseVersion },
        { onSuccess: onDiscarded }
      )
      toast.success(t("documents.discard.success"), { id: toastId })
    } catch (error) {
      const { message } = error as Error

      if (isStaleVersionMessage(message)) {
        toast.dismiss(toastId)
        onStale(message)
        return
      }

      toast.error(t("documents.discard.failed"), {
        id: toastId,
        description: message,
      })
    }
  }

  /**
   * Deletes the document once the editor confirms.
   */
  const onDelete = async () => {
    const confirmed = await prompt({
      title: t("documents.delete.title"),
      description: isPublishedRow(document)
        ? t("documents.delete.publishedDescription")
        : t("documents.delete.description"),
      confirmText: t("actions.delete"),
      cancelText: t("actions.cancel"),
      variant: "danger",
    })

    if (!confirmed) {
      return
    }

    const toastId = toast.loading(t("documents.delete.pending"), {
      duration: Infinity,
    })

    try {
      await mutateAsync(document.id, {
        onSuccess: () =>
          navigate(buildPath(collection.admin.route), { replace: true }),
      })
      toast.success(t("documents.delete.success"), { id: toastId })
    } catch (error) {
      toast.error(t("documents.delete.failed"), {
        id: toastId,
        description: (error as Error).message,
      })
    }
  }

  return (
    <ActionMenu
      groups={[
        ...(document.mostra_has_unpublished_changes
          ? [
              {
                actions: [
                  {
                    icon: <ArrowUturnLeft />,
                    label: t("documents.discard.action"),
                    disabled: isBusy,
                    onClick: onDiscard,
                  },
                ],
              },
            ]
          : []),
        {
          actions: [
            {
              icon: <Trash />,
              label: t("actions.delete"),
              disabled: isBusy,
              onClick: onDelete,
            },
          ],
        },
      ]}
    />
  )
}
