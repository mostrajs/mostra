/**
 * The key of every mutation that writes a document or uploads a file for one. `useIsDocumentBusy` counts
 * the running ones, so a new action on a document needs this key to lock the forms.
 */
export const DOCUMENT_ACTION_KEY = ["cms_document_action"]
