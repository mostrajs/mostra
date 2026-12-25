/**
 * How deep a node may sit under a document's root, the root's own children at 1. A save refuses a
 * deeper node and a renderer drops it, so stored JSON can never overflow the stack.
 */
export const MAX_DEPTH = 64
