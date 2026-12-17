import type { Request } from "@playwright/test"
import { DOCUMENT_PATH } from "./constants/document-path"

/**
 * Tells whether a request saves a document.
 *
 * @param request - The request.
 * @returns Whether it is a create or an edit.
 */
export const isSaveRequest = (request: Request): boolean =>
  request.method() === "POST" &&
  DOCUMENT_PATH.test(new URL(request.url()).pathname)
