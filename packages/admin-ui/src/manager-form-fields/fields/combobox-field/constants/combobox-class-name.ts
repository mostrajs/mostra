/**
 * The class every combobox takes. `isolate` gives it a stacking context of its own, so its clear button,
 * which the dashboard lifts with `z-[1]`, stays under a prompt's overlay, which takes no z-index.
 */
export const COMBOBOX_CLASS_NAME = "isolate"
