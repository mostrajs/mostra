import type { RegistryField } from "../../../field/types/field"

/**
 * Tells whether a field holds rich text.
 *
 * @param field - The field.
 * @returns Whether its kind is `richtext`.
 */
export const isRichTextField = ({ kind }: RegistryField): boolean =>
  kind === "richtext"
