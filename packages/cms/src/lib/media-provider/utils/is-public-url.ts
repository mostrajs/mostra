import { validateUrl } from "../../../shared/sanitize/validate-url"
import type { PublicUrl } from "./format-public-url"

/**
 * Tells whether a value is a `publicUrl` a config may give: a function, or an `http` or `https`
 * address without a query or a fragment, as the key is appended after it.
 *
 * @param value - The value.
 * @returns Whether it is one.
 */
export const isPublicUrl = (value: unknown): value is PublicUrl =>
  typeof value === "function" ||
  (typeof value === "string" &&
    validateUrl(value, { protocols: ["http", "https"], relative: false }) ===
      true &&
    !/[?#]/.test(value))
