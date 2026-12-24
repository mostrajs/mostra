import { z } from "@medusajs/framework/zod"

/** A language's code, as the store lists it, in any case. */
const LOCALE = z.string().min(1)

/** The number of the version the editor's form showed, `null` for a stream without versions. */
const BASE_VERSION = z.number().int().nullable().optional()

/** The body of a publish, a restore or a discard: the version the editor's form showed. */
export const AdminCmsDocumentBaseVersion = z.object({
  mostra_base_version: BASE_VERSION,
})

export type AdminCmsDocumentBaseVersionType = z.infer<
  typeof AdminCmsDocumentBaseVersion
>

/**
 * The body of a publish or an unpublish: the version the editor's form showed and, for a language's
 * stream, the language.
 */
export const AdminCmsDocumentStreamAction = AdminCmsDocumentBaseVersion.extend({
  mostra_locale: LOCALE.optional(),
})

export type AdminCmsDocumentStreamActionType = z.infer<
  typeof AdminCmsDocumentStreamAction
>

/** The body of a language's save: the language, its translations by row id and field, and its version. */
export const AdminCmsDocumentTranslations = z.strictObject({
  mostra_locale: LOCALE,
  mostra_translations: z.record(z.string(), z.record(z.string(), z.unknown())),
  mostra_base_version: BASE_VERSION,
})

export type AdminCmsDocumentTranslationsType = z.infer<
  typeof AdminCmsDocumentTranslations
>

/** The query of a document's read: a language, which reads that language's state instead of the document. */
export const AdminGetCmsDocumentParams = z.object({
  locale: LOCALE.optional(),
})

export type AdminGetCmsDocumentParamsType = z.infer<
  typeof AdminGetCmsDocumentParams
>

export const AdminGetCmsDocumentVersionsParams = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
  locale: LOCALE.optional(),
})

export type AdminGetCmsDocumentVersionsParamsType = z.infer<
  typeof AdminGetCmsDocumentVersionsParams
>
