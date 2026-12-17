import { expect, type Locator, type Page } from "@playwright/test"
import { isSaveRequest } from "./is-save-request"

/**
 * Clicks a form's button that saves and waits for the save to pass.
 *
 * @param page - The page.
 * @param form - What holds the button, such as a drawer, or the page itself.
 * @param button - The button's text, `Create` in the form of a new document.
 * @returns The body the form sent.
 */
export const saveDocument = async (
  page: Page,
  form: Locator | Page = page,
  button = "Save"
): Promise<Record<string, unknown>> => {
  const [response] = await Promise.all([
    page.waitForResponse((answer) => isSaveRequest(answer.request())),
    form.getByRole("button", { name: button, exact: true }).click(),
  ])

  expect(response.status(), await response.text()).toBe(200)

  return response.request().postDataJSON()
}
