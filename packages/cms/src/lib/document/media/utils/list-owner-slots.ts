import type { RegistryField } from "../../../field/types/field"
import type { MediaSlot } from "../../types/media-slot"
import { listHeldValues } from "./list-held-values"

/**
 * Lists the media fields of a document or of one block, each with its path and its values.
 *
 * @param owner - The document or the block.
 * @param fields - Its media fields.
 * @param prefix - The owner's path with its trailing dot, empty for the document.
 * @returns The fields, in the order given.
 */
export const listOwnerSlots = (
  owner: Record<string, unknown>,
  fields: RegistryField[],
  prefix: string
): MediaSlot[] =>
  fields.map((field) => ({
    field,
    path: `${prefix}${field.name}`,
    values: listHeldValues(owner[field.name]),
  }))
