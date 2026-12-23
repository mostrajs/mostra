/**
 * What a write that updated a document did: `PUBLISH` and `UNPUBLISH` change what the store serves,
 * `SAVE`, `RESTORE` and `DISCARD` do not. A version records every action but `DISCARD`.
 */
export enum DocumentUpdateAction {
  SAVE = "save",
  PUBLISH = "publish",
  UNPUBLISH = "unpublish",
  RESTORE = "restore",
  DISCARD = "discard",
}
