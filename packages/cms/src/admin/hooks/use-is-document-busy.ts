import { useIsMutating } from "@tanstack/react-query"
import { DOCUMENT_ACTION_KEY } from "./api/documents/constants/document-action"

/**
 * Tells whether an action on a document runs, such as a save, a publish or a delete. The upload of a file
 * before a save counts too. It covers every document, whichever component started the action.
 *
 * @returns Whether at least one runs.
 */
export const useIsDocumentBusy = (): boolean =>
  useIsMutating({ mutationKey: DOCUMENT_ACTION_KEY }) > 0
