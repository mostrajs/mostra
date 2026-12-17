import type { ParsedProperty, ParsedRelation } from "../types/parsed-property"

/**
 * Tells a parsed relation from a parsed column.
 *
 * @param parsed - The result of a property's `parse`.
 * @returns Whether it is a relation.
 */
export const isParsedRelation = (
  parsed: ParsedProperty | ParsedRelation
): parsed is ParsedRelation => "entity" in parsed
