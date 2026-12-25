/**
 * How a slug is built from its source: `DEFAULT` is `normalizeSlug`, which the Admin can run too, and
 * `CUSTOM` is the config's own `serverTransform`, which runs on the server only.
 */
export enum TransformSource {
  DEFAULT = "default",
  CUSTOM = "custom",
}
