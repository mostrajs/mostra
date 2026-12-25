import type { Klass, LexicalNode } from "lexical"
import { EDITOR_FEATURES } from "../editor-features"

/**
 * Lists the nodes every registered feature brings, whatever the field allows, so a stored document
 * always loads.
 *
 * @returns The nodes, for the editor's `nodes`.
 */
export const listFeatureNodes = (): Klass<LexicalNode>[] =>
  Object.values(EDITOR_FEATURES).flatMap(({ nodes }) => nodes ?? [])
