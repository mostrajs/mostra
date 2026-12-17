import type { Locator, Page } from "@playwright/test"

/**
 * Gets the box of a combobox of one value, which shows the label of the picked option as a text beside the
 * input. Its last button opens the list. The one before it clears the value, while there is one.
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
