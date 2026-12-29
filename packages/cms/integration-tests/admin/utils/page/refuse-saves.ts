import type { Page } from "@playwright/test"
import { DOCUMENT_PATH } from "./constants/document-path"

/**
 * Answers every save of the page with the server's error, for an error the test app's own models cannot
 * give.
 *
 * @param page - The page.
 * @param message - The error's message, one `<path>: <message>` per line.
 */
export const refuseSaves = async (
  page: Page,
  message: string
): Promise<void> => {
  await page.route(
    ({ pathname }) => DOCUMENT_PATH.test(pathname),
    (route) =>
      route.request().method() === "POST"
        ? route.fulfill({
            status: 400,
            json: { type: "invalid_data", message },
          })
        : route.fallback()
  )
}
