import type { Locator, Page } from "@playwright/test"

/**
 * Gets the box of a combobox, which shows the labels of the picked options beside the input. Its last button
 * opens the list. The ones before it remove the values: one clears the only value, and with several each
 * value has its own.
 *
 * @param page - The page.
 * @param label - The field's label.
 * @returns The box, without the list of options.
 */
export const getComboboxBox = (page: Page, label: string): Locator =>
  // The box has no role, so it is found as what holds the input and its buttons.
  page
    .getByRole("combobox", { name: label })
    .locator("xpath=ancestor::div[.//button][1]")
