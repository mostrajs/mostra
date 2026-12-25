import { buildConfigError, type BlockConfig, FieldType } from "../config"

/**
 * Checks that a block holds no relationship field: the references of a document are read from the
 * collections' rows only, so a block's relation would point at a document nothing reports.
 *
 * @param config - The block's config.
 * @param path - Where the config sits, for error messages.
 * @throws At the first relationship field.
 */
export const validateBlockRelationships = (
  config: BlockConfig,
  path: string
): void => {
  const [relationshipName] =
    Object.entries(config.fields ?? {}).find(
      ([, field]) => field.type === FieldType.RELATIONSHIP
    ) ?? []

  if (relationshipName !== undefined) {
    throw buildConfigError(
      `${path}: field "${relationshipName}" is a relationship, which a block cannot hold`
    )
  }
}
