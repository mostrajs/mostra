import type { Page } from "@playwright/test"

/** A collection as the Admin reads it, with the part of its sections a test changes. */
type CollectionAnswer = {
  slug: string
  admin: { sections: { sharesPage: boolean }[] }
}

/**
 * Answers the page's read of the collections as if each section that shares the page of a singleton had a
 * page of its own. The test models have no singleton whose sections all have one.
 *
 * @param page - The page.
 * @param singleton - The singleton's slug.
 */
export const addOwnSectionPages = async (
  page: Page,
  singleton: string
): Promise<void> => {
  await page.route(
    ({ pathname }) => pathname === "/admin/cms/collections",
    async (route) => {
      const response = await route.fetch()
      const body: { collections: CollectionAnswer[] } = await response.json()

      await route.fulfill({
        response,
        json: {
          ...body,
          collections: body.collections.map((collection) =>
            collection.slug === singleton
              ? {
                  ...collection,
                  admin: {
                    ...collection.admin,
                    sections: collection.admin.sections.map((section) => ({
                      ...section,
                      sharesPage: false,
                    })),
                  },
                }
              : collection
          ),
        },
      })
    }
  )
}
