import type { RegistryBlock } from "../../block"
import type { RegistryCollection } from "../../collection"

/** The model of a document's row: its collection's, or its block type's. */
export type RowModel = RegistryCollection | RegistryBlock
