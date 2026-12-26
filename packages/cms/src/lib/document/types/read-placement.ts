import type { RegistryField } from "../../field"
import type {
  ShapeBlock,
  DocumentShape,
} from "../admin-shared/types/document-shape"

/**
 * A block type as a read sees it: where its areas are, its media fields and its `richtext` fields.
 */
type ReadShapeBlock = ShapeBlock & {
  /** Its media fields. */
  mediaFields: RegistryField[]
  /** Its `richtext` fields, whose stored JSON a read parses. */
  richTextFields: RegistryField[]
}

/**
 * Where a collection's documents have what a read turns: the collection's media and `richtext` fields, and
 * the shape of its documents with the fields of each block type. A `richtext` field has the functions of its editor, so the
 * placement stays in the step that builds it.
 */
export type ReadPlacement = DocumentShape<ReadShapeBlock> & {
  /** The collection's media fields. */
  mediaFields: RegistryField[]
  /** The collection's `richtext` fields. */
  richTextFields: RegistryField[]
}
