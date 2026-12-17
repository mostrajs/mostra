import type { Page } from "@playwright/test"
import { getSectionCard } from "./get-section-card"

/**
 * Clicks **Edit** in the menu of a section's card.
 *
 * @param page - The page, on the singleton's route.
 * @param label - The section's label, which titles its card.
 */
export const clickSectionEdit = async (
  page: Page,
  label: string
): Promise<void> => {
  // The menu's button has no name, and is the first one of the card.
  await getSectionCard(page, label).getByRole("button").first().click()
  await page.getByRole("menuitem", { name: "Edit" }).click()
}
