import type { Page } from "@playwright/test"

/**
 * Answers the page's reads of a collection's documents as if it had none. It is for a test of an editor whose
 * page was open before a colleague saved the first document of a singleton.
 *
 * @param page - The page.
 * @param collection - The collection's slug.
 * @returns A function that lets every later read through to the server.
 */
export const addEmptyList = async (
  page: Page,
  collection: string
): Promise<() => void> => {
  let isEmpty = true

  await page.route(
    ({ pathname }) =>
      pathname === `/admin/cms/collections/${collection}/documents`,
    async (route) => {
      if (isEmpty && route.request().method() === "GET") {
        await route.fulfill({
          json: { documents: [], count: 0, limit: 1, offset: 0 },
        })
        return
      }

      await route.continue()
    }
  )

  return () => {
    isEmpty = false
  }
}
