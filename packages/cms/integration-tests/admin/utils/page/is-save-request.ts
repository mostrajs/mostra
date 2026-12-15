import type { Request } from "@playwright/test"

/** The path of a document's create and of its edit, and of no other route under it. */
const SAVE_PATH = /^\/admin\/cms\/collections\/[^/]+\/documents(\/[^/]+)?$/

/**
 * Tells whether a request saves a document.
 *
 * @param request - The request.
 * @returns Whether it is a create or an edit.
 */
export const isSaveRequest = (request: Request): boolean =>
  request.method() === "POST" && SAVE_PATH.test(new URL(request.url()).pathname)
