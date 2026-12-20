import type { RegistryArea } from "../../../area/admin-shared"

/** A block type as a walk over a document needs it: its slug and its areas. */
export type ShapeBlock = {
  slug: string
  areas: RegistryArea[]
}

/**
 * Where a document has its blocks: in its own areas, and in the areas of each block type. A collection with
 * the registry's blocks fits it on the server, and the Admin's projection as it is.
 */
export type DocumentShape<Type extends ShapeBlock = ShapeBlock> = {
  areas: RegistryArea[]
  blocks: Type[]
}

/** The place of a block in a document. */
export type BlockPlace<Type extends ShapeBlock = ShapeBlock> = {
  /** The block's dot path: `sections.4.items.0`. */
  path: string
  /** The area it is in. */
  area: RegistryArea
  /** Its type, when the shape has it. */
  type: Type | undefined
  /** The block whose area it is in, or `null` in a document's own area. */
  parent: Record<string, unknown> | null
}

/** A block of a document, with its place. */
export type PlacedBlock<Type extends ShapeBlock = ShapeBlock> =
  BlockPlace<Type> & {
    block: Record<string, unknown>
  }

/** Turns one block into what the copy has in its place, or `null` to leave it out. */
export type MapBlock<Type extends ShapeBlock> = (
  block: Record<string, unknown>,
  place: BlockPlace<Type>
) => Record<string, unknown> | null
