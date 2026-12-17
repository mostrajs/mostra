/**
 * Builds the document an editor edits: the latest version's content over the document's row. A document
 * without versions is its row.
 *
 * @param document - The document's row, or nothing before it exists.
 * @param snapshot - The content of its latest version, or nothing without versions.
 * @returns The document.
 */
export const buildEditedDocument = (
  document: Record<string, unknown> | null | undefined,
  snapshot: Record<string, unknown> | null | undefined
): Record<string, unknown> => ({ ...document, ...snapshot })
