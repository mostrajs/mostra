import { type ReactNode, useContext } from "react"
import { getOrCreateContext } from "../../store/get-or-create-context"
import type { FieldInputs } from "../fields/types/input-props"

type FieldInputsProviderProps = {
  /**
   * The inputs by field type, the same object on every render. A type the toolkit has an input for keeps
   * the toolkit's.
   */
  inputs: FieldInputs
  children: ReactNode
}

const FieldInputsContext = getOrCreateContext<FieldInputs>("fieldInputs", {})

/**
 * Adds inputs of the form's own to the ones `ManagerFormField` has, such as a rich text editor. Of nested
 * providers, the nearest one applies.
 *
 * @param props - The inputs and the form.
 */
export const FieldInputsProvider = ({
  inputs,
  children,
}: FieldInputsProviderProps) => (
  <FieldInputsContext.Provider value={inputs}>
    {children}
  </FieldInputsContext.Provider>
)

/**
 * Gives the inputs the form around a field adds.
 *
 * @returns The inputs by field type, none outside a `FieldInputsProvider`.
 */
export const useFieldInputs = (): FieldInputs => useContext(FieldInputsContext)
