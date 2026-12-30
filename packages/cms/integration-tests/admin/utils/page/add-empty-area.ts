import type { Page } from "@playwright/test"

/** A collection as the Admin reads it, with the part of its areas a test changes. */
type CollectionAnswer = {
  slug: string
  areas: { name: string; blocks: string[] }[]
}

/**
 * Answers the page's read of the collections as if an area allowed no block types. No area of the test app has
 * an empty list.
 *
 * @param page - The page.
 * @param collectionSlug - The collection's slug.
 * @param areaName - The area's name.
 */
export const addEmptyArea = async (
  page: Page,
  collectionSlug: string,
  areaName: string
): Promise<void> => {
  await page.route(
    ({ pathname }) => pathname === "/admin/cms/collections",
    async (route) => {
      const response = await route.fetch()
      const body: { collections: CollectionAnswer[] } = await response.json()
      const area = body.collections
        .find(({ slug }) => slug === collectionSlug)!
        .areas.find(({ name }) => name === areaName)!

      area.blocks = []

      await route.fulfill({ response, json: body })
    }
  )
}
