import { useContext } from "react"
import { getBlockPlaceContext } from "./registry"
import type { BlockPlaceLevel } from "./types/block-place"

/**
 * Reads the place of the block the component sits in, from the document down: one area and index per
 * level, as `[{ area: "sections", index: 2 }]`.
 *
 * @returns The place, or `undefined` for a component of the document's own fields.
 */
export const useBlockPlace = (): BlockPlaceLevel[] | undefined =>
  useContext(getBlockPlaceContext())
