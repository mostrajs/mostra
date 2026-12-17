/**
 * Builds a rich text document of one paragraph, as the editor stores it.
 *
 * @param text - The paragraph's text.
 * @returns The document.
 */
export const buildRichText = (text: string) => ({
  root: {
    type: "root",
    version: 1,
    children: [
      {
        type: "paragraph",
        version: 1,
        children: [{ type: "text", version: 1, text, format: 0 }],
      },
    ],
  },
})
