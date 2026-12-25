import type { RegistryBlock } from "../../block"
import type { SubmittedBlock } from "../admin-shared/types/document-write"
import { omitKeys } from "../utils/omit-keys"
import { prepareStoredValues } from "./prepare-stored-values"

/**
 * Turns a submitted block into the values of its columns. Its id, its type and its areas are left out, as
 * none of them is a value.
 *
 * @param type - The block's type.
 * @param block - The submitted block.
 * @returns The columns' values.
 */
export const prepareBlockValues = (
  type: RegistryBlock,
  block: SubmittedBlock
): Record<string, unknown> => {
  const areaNames = type.areas.map(({ name }) => name)
  const columnValues = omitKeys(block, [
    "id",
    "mostra_block_type",
    ...areaNames,
  ])

  return prepareStoredValues(type.fields, columnValues)
}
