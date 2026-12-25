import type { DocumentUpdateAction } from "../../../lib/document"

/** What made a version: a save, a publish, an unpublish or a restore. */
export type CmsVersionChangeType = Exclude<
  DocumentUpdateAction,
  DocumentUpdateAction.DISCARD
>
