/**
 * Tells whether every option of a translation is a text, a number or a boolean, which the Admin hands
 * to i18next as they are.
 *
 * @param options - The options, if any.
 * @returns Whether they fit.
 */
export const hasPlainOptions = (options: unknown): boolean =>
  options === undefined ||
  (typeof options === "object" &&
    options !== null &&
    !Array.isArray(options) &&
    Object.values(options).every((value) =>
      ["string", "number", "boolean"].includes(typeof value)
    ))
