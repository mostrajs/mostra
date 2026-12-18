import type { ClientCollection } from "../../../lib/collection/types/collection"
import type { ClientText } from "../../../lib/config/types/text"
/**
 * A collection as the list answers it, with its number of documents. Its texts are `ClientText` as the
 * server answers them, and strings once the Admin translated them.
 */
export type CollectionWithCount<TText = ClientText> =
  ClientCollection<TText> & { count: number }

/** What a workflow's conditions read of a collection. */
export type CollectionOptions = {
  slug: string
  /** Whether its documents have drafts and versions. */
  drafts: boolean
  /** Whether it holds one document. */
  singleton: boolean
}
