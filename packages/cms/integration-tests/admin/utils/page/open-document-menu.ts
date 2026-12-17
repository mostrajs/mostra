import type { Page } from "@playwright/test"

/**
 * Opens the menu beside the heading of a document's page, which discards its changes and deletes it.
 *
 * @param page - The page.
 */
export const openDocumentMenu = async (page: Page): Promise<void> => {
  // The menu's button has no name, so it is found as the last one beside the page's heading.
  await page
    .getByRole("heading", { level: 1 })
    .locator("xpath=ancestor::div[.//button][1]")
    .getByRole("button")
    .last()
    .click()
}
