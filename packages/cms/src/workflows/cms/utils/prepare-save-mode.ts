import { DocumentSchemaMode } from "../../../lib/document"

/**
 * Prepares the mode `validate-cms-document` checks a save in. A save of a collection without drafts goes
 * live, so it is checked as a publish. With drafts, a save writes a draft, checked for its shape, as a
 * save that would go live over a published document writes a draft version instead.
 *
 * @param drafts - Whether the collection has drafts.
 * @returns `SHAPE` with drafts, `PUBLISH` without.
 */
export const prepareSaveMode = (drafts: boolean): DocumentSchemaMode =>
  drafts ? DocumentSchemaMode.SHAPE : DocumentSchemaMode.PUBLISH
