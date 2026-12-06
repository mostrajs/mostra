import type { RegistryField } from "../../field/types/field"
import type { ShapeBlock, DocumentShape } from "./document-shape"
/**
 * A block type as a read sees it: where its areas are, its media fields and its `richtext` fields.
 */
export type ReadShapeBlock = ShapeBlock & {
  /** Its media fields. */
  mediaFields: RegistryField[]
  /** Its `richtext` fields, whose stored JSON a read parses. */
  richTextFields: RegistryField[]
}

/**
 * Where a collection's documents hold what a read turns: the collection's media and `richtext` fields,
 * and the shape of its documents with each block type's. Plain data, as it travels between steps.
 */
export type ReadPlacement = DocumentShape<ReadShapeBlock> & {
  /** The collection's media fields. */
  mediaFields: RegistryField[]
  /** The collection's `richtext` fields. */
  richTextFields: RegistryField[]
}
