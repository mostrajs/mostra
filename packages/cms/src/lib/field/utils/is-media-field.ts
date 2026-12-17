import type { AnyField } from "../types/field"

/**
 * Tells whether a field holds media.
 *
 * @param field - The field.
 * @returns Whether its kind is `media`.
 */
export const isMediaField = ({ kind }: AnyField): boolean => kind === "media"
