/** One problem of a document, at its dot path (`sections.2.title`); an empty path is a general error. */
export type DocumentError = { path: string; message: string }
