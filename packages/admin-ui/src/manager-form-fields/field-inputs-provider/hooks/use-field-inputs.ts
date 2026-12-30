import { useContext } from "react"
import { getOrCreateContext } from "../../../store/get-or-create-context"
import type { FieldInputs } from "../../types/input-props"

/** The inputs that the form adds to the toolkit's, by field type. */
export const FieldInputsContext = getOrCreateContext<FieldInputs>(
  "fieldInputs",
  {}
)

/**
 * Gives the inputs the form around a field adds.
 *
 * @returns The inputs by field type, none outside a `FieldInputsProvider`.
 */
export const useFieldInputs = (): FieldInputs => useContext(FieldInputsContext)
