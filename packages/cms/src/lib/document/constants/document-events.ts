/** The events the CMS emits, one per write, after its last write step. */
export const DocumentEvents = {
  DOCUMENT_CREATED: "cms.document.created",
  DOCUMENT_UPDATED: "cms.document.updated",
  DOCUMENT_DELETED: "cms.document.deleted",
} as const
