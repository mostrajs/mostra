import type { Locator, Page } from "@playwright/test"

/**
 * Opens the library from a media field that can take a file and searches it.
 *
 * @param page - The page.
 * @param searchText - The text to search file names for.
 * @returns The library.
 */
export const openMediaLibrary = async (
  page: Page,
  searchText: string
): Promise<Locator> => {
  await page.getByRole("button", { name: "Choose from library" }).click()

  const library = page.getByRole("dialog", { name: "Choose a file" })

  await library.getByPlaceholder("Search by file name").fill(searchText)

  return library
}
