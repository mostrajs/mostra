/** How a document is checked: `SHAPE` checks every write, `PUBLISH` also requires the fields a publish needs. */
export enum DocumentSchemaMode {
  SHAPE = "shape",
  PUBLISH = "publish",
}
