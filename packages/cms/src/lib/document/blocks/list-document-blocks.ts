import type {
  DocumentShape,
  PlacedBlock,
  ShapeBlock,
} from "../types/document-shape"
import { listAreaBlocks } from "./utils/list-area-blocks"

/**
 * Lists every block of a document at any depth - a stored tree or a body alike - with where it sits:
 * its path, the area that holds it, its type and the block holding that area. A block
 * comes before the blocks of its areas. An area the document leaves out lists nothing,
 * and so does a block whose type the shape does not know.
 *
 * @param shape - Where the document holds its blocks.
 * @param document - The document, with its areas under their names.
 * @returns The blocks, in the document's order.
 */
export const listDocumentBlocks = <Type extends ShapeBlock>(
  shape: DocumentShape<Type>,
  document: Record<string, unknown>
): PlacedBlock<Type>[] => listAreaBlocks(shape, document, shape.areas, null, "")
