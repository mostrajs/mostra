import type { Page } from "@playwright/test"

/**
 * Chooses a file in the browser's file dialog, which a button of a media field opens. The form uploads the
 * file at its save.
 *
 * @param page - The page.
 * @param button - The button's label, such as `Add a file` in a field of several files.
 * @param filename - The name of the file, a PNG.
 */
export const chooseMediaFile = async (
  page: Page,
  button: string,
  filename: string
): Promise<void> => {
  const [fileChooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.getByRole("button", { name: button }).click(),
  ])

  await fileChooser.setFiles({
    name: filename,
    mimeType: "image/png",
    buffer: Buffer.from(`The content of ${filename}`),
  })
}
