import { toast, usePrompt } from "@medusajs/ui"
import { useDeleteDocument } from "../../../hooks/api/documents/documents"
import { useAdminTranslation } from "../../../hooks/use-admin-translation"

/**
 * Deletes a row of a drawer-edited collection's table once the editor confirms. Such a collection has
 * no drafts, so every row is live and the prompt says it leaves the storefront. A toast shows that
 * the delete runs, and then its result.
 *
 * @param collectionSlug - The collection's slug.
 * @returns A function that asks, then deletes the document with the given id.
 */
export const useDeleteTableDocument = (collectionSlug: string) => {
  const { t } = useAdminTranslation()
  const prompt = usePrompt()
  const { mutateAsync } = useDeleteDocument(collectionSlug)

  return async (id: string) => {
    const confirmed = await prompt({
      title: t("documents.delete.title"),
      description: t("documents.delete.publishedDescription"),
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

    // Awaited, as the mutation's own callbacks do not run once the editor left the page.
    try {
      await mutateAsync(id)
      toast.success(t("documents.delete.success"), { id: toastId })
    } catch (error) {
      toast.error(t("documents.delete.failed"), {
        id: toastId,
        description: (error as Error).message,
      })
    }
  }
}
