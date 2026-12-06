import { MIME_TYPE_PATTERN } from "./constants/mime-type"

/**
 * Tells whether a value is a MIME type a config may list: `image/png`, or `image/*` for every subtype.
 *
 * @param value - The value.
 * @returns Whether it is one.
 */
export const isMimeTypePattern = (value: unknown): value is string =>
  typeof value === "string" && MIME_TYPE_PATTERN.test(value)
