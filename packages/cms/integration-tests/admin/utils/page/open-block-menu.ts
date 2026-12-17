import type { Page } from "@playwright/test"

/**
 * Opens the menu of a block whose fields are shown, which moves and removes the block.
 *
 * @param page - The page.
 * @param index - The block's place among the blocks whose fields are shown, from 0.
 */
export const openBlockMenu = async (
  page: Page,
  index: number
): Promise<void> => {
  // The menu's button has no name, so it is found as the last one beside the button that hides the fields.
  await page
    .getByRole("button", { name: "Hide fields" })
    .nth(index)
    .locator("xpath=..")
    .getByRole("button")
    .last()
    .click()
}
