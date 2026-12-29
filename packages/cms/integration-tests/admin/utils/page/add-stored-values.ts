import type { Page } from "@playwright/test"
import { DOCUMENT_PATH } from "./constants/document-path"

/**
 * Adds values to every document the page reads, for values that no route of the test app stores, such as an
 * option the config no longer lists.
 *
 * @param page - The page.
 * @param values - The values, by the name of their field.
 */
export const addStoredValues = async (
  page: Page,
  values: Record<string, unknown>
): Promise<void> => {
  await page.route(
    ({ pathname }) => DOCUMENT_PATH.test(pathname),
    async (route) => {
      if (route.request().method() !== "GET") {
        return route.fallback()
      }

      const response = await route.fetch()
      const answer = await response.json()

      Object.assign(answer.document, values)

      if (answer.latest_version?.snapshot) {
        Object.assign(answer.latest_version.snapshot, values)
      }

      return route.fulfill({ response, json: answer })
    }
  )
}
