import type { ComponentType } from "react"
import type {
  FieldInputs,
  ManagerFormInputProps,
} from "../../fields/types/input-props"

/**
 * Finds the input of a field type. A built-in one comes first, so a form cannot replace it.
 *
 * @param type - The field's type.
 * @param builtInInputs - The toolkit's inputs.
 * @param addedInputs - The inputs the form adds.
 * @returns The input, or `undefined` when the type has none.
 */
export const findFieldInput = (
  type: string,
  builtInInputs: FieldInputs,
  addedInputs: FieldInputs
): ComponentType<ManagerFormInputProps> | undefined =>
  builtInInputs[type] ?? addedInputs[type]
