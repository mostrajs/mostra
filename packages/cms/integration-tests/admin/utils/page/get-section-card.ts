import type { Locator, Page } from "@playwright/test"

/**
 * Gets the card of a singleton's section on its route's page.
 *
 * @param page - The page, on the singleton's route.
 * @param label - The section's label, which titles its card.
 * @returns The card, with its header and its rows.
 */
export const getSectionCard = (page: Page, label: string): Locator =>
  // The card has no role, so it is found as what holds the header, where the heading and the menu are.
  page
    .getByRole("heading", { name: label, exact: true, level: 2 })
    .locator("xpath=ancestor::div[.//button][1]/..")
