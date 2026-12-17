import type { RegistryField } from "../types/field"

/**
 * Tells whether a field holds media.
 *
 * @param field - The field.
 * @returns Whether its kind is `media`.
 */
export const isMediaField = ({ kind }: RegistryField): boolean =>
  kind === "media"
