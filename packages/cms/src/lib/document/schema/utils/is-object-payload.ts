/**
 * Tells whether a refinement runs: next to the field errors, and not when the value is no object at
 * all.
 *
 * @param payload - The parse's payload.
 * @returns Whether the value is an object.
 */
export const isObjectPayload = (payload: { value: unknown }): boolean =>
  typeof payload.value === "object" && payload.value !== null
