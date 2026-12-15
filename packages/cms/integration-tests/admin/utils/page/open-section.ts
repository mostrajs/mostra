import type { Locator, Page } from "@playwright/test"

/**
 * Opens the drawer of a singleton's section from the menu of its card.
 *
 * @param page - The page, on the singleton's route.
 * @param label - The section's label, which titles its card.
 * @returns The drawer.
 */
export const openSection = async (
  page: Page,
  label: string
): Promise<Locator> => {
  // The menu's button has no name, so it is found by the card's heading beside it.
  await page
    .getByRole("heading", { name: label, exact: true, level: 2 })
    .locator("xpath=ancestor::div[.//button][1]")
    .getByRole("button")
    .click()
  await page.getByRole("menuitem", { name: "Edit" }).click()

  return page.getByRole("dialog")
}
