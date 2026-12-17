import type {
  DocumentShape,
  ShapeBlock,
  MapBlock,
} from "../types/document-shape"
import { mapAreas } from "./utils/map-areas"

/**
 * Copies a document with every block at any depth turned into what `mapBlock` makes of it, a stored
 * tree or a body alike. A block's areas are mapped first, so `mapBlock` gets them done and decides
 * whether the block keeps them. The document's own keys are copied as they are, and so is an area or
 * area it leaves out.
 *
 * @param shape - Where the document holds its blocks.
 * @param document - The document, with its areas under their names.
 * @param mapBlock - What each block becomes, given where it sits; `null` leaves it out.
 * @returns The copy.
 */
export const mapDocumentBlocks = <Type extends ShapeBlock>(
  shape: DocumentShape<Type>,
  document: Record<string, unknown>,
  mapBlock: MapBlock<Type>
): Record<string, unknown> => ({
  ...document,
  ...mapAreas(shape, document, shape.areas, null, "", mapBlock),
})
