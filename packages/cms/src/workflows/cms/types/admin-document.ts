import type { DocumentRow } from "./document"
import type { DocumentTranslations } from "../../../lib/document/admin-shared"
import type { CmsVersionRecord } from "./version-record"
/** A document's row as the Admin reads it, with whether a draft waits to be published. */
export type AdminDocument = DocumentRow & {
  /** A published document whose latest version is a draft not yet published. */
  mostra_has_unpublished_changes: boolean
}

/** A document as the Admin's table lists it: its row, its flag, and its newest published version. */
export type AdminListedDocument = AdminDocument & {
  /**
   * The number of the published version the store serves; `null` for a draft, an unpublished document
   * included, and for one published before versions.
   */
  mostra_published_version: number | null
}

/** The version the Admin edits, which a save or publish sends back as `mostra_base_version`. */
export type AdminLatestVersion = Pick<
  CmsVersionRecord,
  | "id"
  | "version"
  | "status"
  | "change_type"
  | "created_by"
  | "created_at"
  | "snapshot"
>

/** What the Admin reads of one document: its row and its latest version, kept apart. */
export type AdminDocumentRead = {
  document: AdminDocument
  latest_version: AdminLatestVersion | null
}

/** What the Admin reads of one language of a document. */
export type AdminDocumentLocale = {
  /** The language, as Medusa spells it. */
  locale: string
  /** The language's latest draft, or its live translations when it has none, keyed by row id. */
  translations: DocumentTranslations
  /** The language's latest version, `null` for a language with no version. */
  latest_version: AdminLatestVersion | null
  /** Whether the store answers a translation of the document in the language. */
  published: boolean
}
