import type { Page } from "@playwright/test"
import { DOCUMENT_PATH } from "./constants/document-path"

/**
 * Holds back the page's requests to documents, for a test of what the editor does before the answer comes.
 *
 * @param page - The page.
 * @param method - `GET` holds back the reads of documents, and `POST` their saves.
 * @returns A function that lets through the requests held back and every later one.
 */
export const addRequestGate = async (
  page: Page,
  method: "GET" | "POST"
): Promise<() => void> => {
  let openGate = () => {}
  const opened = new Promise<void>((resolve) => {
    openGate = resolve
  })

  await page.route(
    ({ pathname }) => DOCUMENT_PATH.test(pathname),
    async (route) => {
      if (route.request().method() === method) {
        await opened
      }

      await route.continue()
    }
  )

  return openGate
}
