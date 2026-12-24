import { COLLECTION_AREAS_RELATION } from "../../area"

/**
 * Formats the path `query.graph` reads a column of a block type by, through a document's area rows:
 * `mostra_areas.<relation>.<column>`.
 *
 * @param relation - The block type's relation on the area row.
 * @param column - The column, or `*` for all of them.
 * @returns The path.
 */
export const formatAreaBlockPath = (relation: string, column: string): string =>
  `${COLLECTION_AREAS_RELATION}.${relation}.${column}`
