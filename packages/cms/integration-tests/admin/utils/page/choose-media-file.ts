import type { Page } from "@playwright/test"
import { buildMediaFile, type MediaFileOptions } from "./build-media-file"

/**
 * Chooses a file in the browser's file dialog, which a button of a media field opens. The form uploads the
 * file at its save.
 *
 * @param page - The page.
 * @param button - The button's label, such as `Add a file` in a field of several files.
 * @param filename - The name of the file.
 * @param options - Its type and size, a small PNG when left out.
 */
export const chooseMediaFile = async (
  page: Page,
  button: string,
  filename: string,
  options?: MediaFileOptions
): Promise<void> => {
  const [fileChooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.getByRole("button", { name: button }).click(),
  ])

  await fileChooser.setFiles(buildMediaFile(filename, options))
}
