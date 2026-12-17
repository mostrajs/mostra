import type { DocumentAreaRow } from "../types/document-areas"

/**
 * Lists the area rows a document read holds under `mostra_areas`, those of its blocks included.
 *
 * @param document - The document as read, or nothing for a new one.
 * @returns The rows, empty for a document read without areas.
 */
export const listAreaRows = (
  document: Record<string, unknown> | undefined
): DocumentAreaRow[] => (document?.mostra_areas ?? []) as DocumentAreaRow[]
