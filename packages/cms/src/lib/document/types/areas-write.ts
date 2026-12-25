import type { Registry } from "../../registry"
import type { DocumentAreaRow } from "./document-areas"
import type { PlacedBlock } from "../admin-shared/types/document-shape"
import type { RegistryBlock } from "../../block"
import type {
  DocumentWrite,
  RowCalls,
} from "../admin-shared/types/document-write"

/** What writing a document's areas needs at every depth, and what it collects on the way. */
export type AreasWrite = {
  registry: Registry
  documentId: string
  /** The area model's column with the document's id. */
  ownerColumn: string
  storedAreaRows: DocumentAreaRow[]
  /** Every stored block of the document at any depth, by id. */
  storedBlocks: Map<string, PlacedBlock<RegistryBlock>>
  write: DocumentWrite
  /** The blocks to create, which come after every area row. */
  blockCreates: RowCalls
  /** The ids of the stored blocks the body has, wherever it moved them. */
  keptBlockIds: Set<string>
  /**
   * Each area the body replaces, as `<id of the block with it>:<name>`, with an empty id for the document.
   */
  replacedAreaKeys: Set<string>
}
