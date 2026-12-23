import type { DocumentStatus } from "../../collection"
import type { DocumentUpdateAction } from "../admin-shared/constants/document-update-action"

/** The data of `cms.document.created`: the new document and its status. */
export type DocumentCreatedEventData = {
  collection: string
  id: string
  status: DocumentStatus
}

/** The data of `cms.document.updated`: what the write did, and the document's status after it. */
export type DocumentUpdatedEventData = {
  collection: string
  id: string
  action: DocumentUpdateAction
  status: DocumentStatus
}

/** The data of `cms.document.deleted`. */
export type DocumentDeletedEventData = {
  collection: string
  id: string
}
