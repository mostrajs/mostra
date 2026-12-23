import type { MedusaRequest } from "@medusajs/framework/http"

/**
 * Tells whether a save on a document's route is a language's: its body names `mostra_locale` (T12).
 *
 * @param req - The request.
 * @returns Whether the route has `:id` and the body a `mostra_locale`.
 */
export const isTranslationBody = (req: MedusaRequest): boolean =>
  Boolean(req.params.id) &&
  typeof req.body === "object" &&
  req.body !== null &&
  "mostra_locale" in req.body
