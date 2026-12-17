/**
 * Tells whether a `metadata` value is empty.
 *
 * @param metadata - The value.
 * @returns Whether it is missing or an object without keys.
 */
export const isEmptyMetadata = (metadata: unknown): boolean =>
  metadata === null ||
  metadata === undefined ||
  (typeof metadata === "object" && Object.keys(metadata).length === 0)
