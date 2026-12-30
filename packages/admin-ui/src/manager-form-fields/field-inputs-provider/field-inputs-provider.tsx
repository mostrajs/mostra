import type { ReactNode } from "react"
import type { FieldInputs } from "../types/input-props"
import { FieldInputsContext } from "./hooks/use-field-inputs"

type FieldInputsProviderProps = {
  /**
   * The inputs by field type, the same object on every render. A type the toolkit has an input for keeps
   * the toolkit's.
   */
  inputs: FieldInputs
  children: ReactNode
}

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
