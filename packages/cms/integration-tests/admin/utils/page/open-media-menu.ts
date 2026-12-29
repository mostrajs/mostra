import type { Page } from "@playwright/test"

/**
 * Opens the menu of a file in a media field, which moves and removes the file.
 *
 * @param page - The page.
 * @param filename - The file's name, or the end of its id once the page is loaded again.
 */
export const openMediaMenu = async (
  page: Page,
  filename: string
): Promise<void> => {
  // An error under the field has the name inside its text, so only a text that ends with the name counts.
  const name = new RegExp(`${filename.replaceAll(".", "\\.")}$`)

  // The menu's button has no name, so it is found as the only one beside the file's name.
  await page
    .getByText(name)
    .locator("xpath=ancestor::div[.//button][1]")
    .getByRole("button")
    .click()
}
