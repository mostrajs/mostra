/** The verbs of the methods Medusa generates on a module service for each of its models. */
export enum GeneratedMethodVerb {
  LIST = "list",
  LIST_AND_COUNT = "listAndCount",
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  SOFT_DELETE = "softDelete",
  RESTORE = "restore",
}
