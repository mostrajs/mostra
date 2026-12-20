import type { Media } from "../../../../../lib/media-provider/admin-shared"

/**
 * Tells whether a value is a media record, as a read puts it in place of a field's value.
 *
 * @param value - The value.
 * @returns Whether it is an object with an `id` and a `url`.
 */
export const isMediaRecord = (value: unknown): value is Media =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as Media).id === "string" &&
  typeof (value as Media).url === "string"
