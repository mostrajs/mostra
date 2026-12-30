import type { StackedFocusModal } from "@medusajs/dashboard/components"
import type { FocusModal } from "@medusajs/ui"

/** The parts of the modal around the library: a plain one, or one stacked on a route modal. */
export type ModalParts = typeof FocusModal | typeof StackedFocusModal
