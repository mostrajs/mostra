import type { Locator, Page } from "@playwright/test"
import { clickSectionEdit } from "./click-section-edit"

/**
 * Opens the drawer of a singleton's section from the menu of its card.
 *
 * @param page - The page, on the singleton's route.
 * @param label - The section's label, which titles its card.
 * @returns The drawer.
 */
export const openSectionDrawer = async (
  page: Page,
  label: string
): Promise<Locator> => {
  await clickSectionEdit(page, label)

  return page.getByRole("dialog")
}
