import type { TestRichText } from "./build-test-editor"

/**
 * Builds a rich text document of the test editor, one line per line of the text.
 *
 * @param text - The document's text.
 * @returns The document.
 */
export const buildRichText = (text: string): TestRichText => ({
  type: "lines",
  lines: text.split("\n"),
})
