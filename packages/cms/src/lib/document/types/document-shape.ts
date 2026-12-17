import type { RegistryArea } from "../../area/types/area"

/** A block type as a walk over a document needs it: its slug and its areas. */
export type ShapeBlock = {
  slug: string
  areas: RegistryArea[]
}

/**
 * Where a document holds its blocks: its own areas, and each block type with its areas. A
 * collection with the registry's blocks fits it on the server, and the Admin's projection as it is.
 */
export type DocumentShape<Type extends ShapeBlock = ShapeBlock> = {
  areas: RegistryArea[]
  blocks: Type[]
}

/** Where a block sits in a document. */
export type BlockPlace<Type extends ShapeBlock = ShapeBlock> = {
  /** The block's dot path: `sections.4.items.0`. */
  path: string
  /** The area that holds it. */
  area: RegistryArea
  /** Its type, when the shape knows it. */
  type: Type | undefined
  /** The block whose area holds it; `null` in a document's own area. */
  parent: Record<string, unknown> | null
}

/** A block of a document, with where it sits. */
export type PlacedBlock<Type extends ShapeBlock = ShapeBlock> =
  BlockPlace<Type> & {
    block: Record<string, unknown>
  }

/** Turns one block into what the copy holds in its place, or `null` to leave it out. */
export type MapBlock<Type extends ShapeBlock> = (
  block: Record<string, unknown>,
  place: BlockPlace<Type>
) => Record<string, unknown> | null
