import type { LayoutPartStateHook } from "../../../shared/layout/types/layout-part"

/**
 * Describes no part, for a form that gives no hook of its own.
 *
 * @returns `undefined`, so a part shows neither a hint nor a mark.
 */
export const useNoPartState: LayoutPartStateHook = () => undefined
