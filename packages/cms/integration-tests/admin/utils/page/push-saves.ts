import type { Page, Request } from "@playwright/test"
import { isSaveRequest } from "./is-save-request"

/**
 * Adds every save the page sends from now on to a list, for a test that expects none.
 *
 * @param page - The page.
 * @param saves - The list that gets the requests.
 */
export const pushSaves = (page: Page, saves: Request[]): void => {
  page.on("request", (request) => {
    if (isSaveRequest(request)) {
      saves.push(request)
    }
  })
}
