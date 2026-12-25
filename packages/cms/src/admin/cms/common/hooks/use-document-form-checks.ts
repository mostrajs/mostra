import { useCallback, useRef } from "react"
import type { UseFormReturn } from "react-hook-form"
import { useAdminTranslation } from "../../../hooks/use-admin-translation"
import type { DocumentFormValues } from "../types/document-form"
import type { DocumentError } from "../../../../lib/document/admin-shared"

/**
 * Keeps what a document form's live checks last reported: the server's errors on the fields and the
 * unique columns whose value another live document holds. A save asks it first whether to stop.
 *
 * @param form - The document's form.
 * @returns The callbacks the checks report to, and `validateSave`.
 */
export const useDocumentFormChecks = (
  form: UseFormReturn<DocumentFormValues>
) => {
  const { t } = useAdminTranslation()
  // The unique columns whose current value another live document holds, as the checks last reported.
  const takenColumnsRef = useRef(new Set<string>())
  // The server errors on the fields, as the last check reported.
  const serverErrorsRef = useRef<DocumentError[]>([])

  const onServerErrorsChange = useCallback((errors: DocumentError[]) => {
    serverErrorsRef.current = errors
  }, [])

  const onTakenChange = useCallback((column: string, taken: boolean) => {
    if (taken) {
      takenColumnsRef.current.add(column)
    } else {
      takenColumnsRef.current.delete(column)
    }
  }, [])

  /**
   * Tells a save whether to stop, and if so shows why on the fields: the server's errors first, then the
   * taken values. The resolver clears errors set by hand, so they are set again here.
   *
   * @returns Whether the save stops.
   */
  const validateSave = (): boolean => {
    if (serverErrorsRef.current.length) {
      for (const { path, message } of serverErrorsRef.current) {
        form.setError(`document.${path}`, { type: "server", message })
      }
      return true
    }

    if (takenColumnsRef.current.size) {
      for (const column of takenColumnsRef.current) {
        form.setError(`document.${column}`, {
          type: "taken",
          message: t("documents.form.taken"),
        })
      }
      return true
    }

    return false
  }

  return { onServerErrorsChange, onTakenChange, validateSave }
}
