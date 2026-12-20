/** One problem of a document, at its dot path (`sections.2.title`). An empty path is a general error. */
export type DocumentError = { path: string; message: string }
