/** The path of a collection's documents and of one document, and of no other route under it. */
export const DOCUMENT_PATH =
  /^\/admin\/cms\/collections\/[^/]+\/documents(\/[^/]+)?$/

/** The path of an action on a document that its page offers beside the save and the delete. */
export const ACTION_PATH =
  /^\/admin\/cms\/collections\/[^/]+\/documents\/[^/]+\/(publish|unpublish|discard)$/

/** The path of the check of a document as the editor types. */
export const VALIDATE_PATH = /^\/admin\/cms\/collections\/[^/]+\/validate$/
