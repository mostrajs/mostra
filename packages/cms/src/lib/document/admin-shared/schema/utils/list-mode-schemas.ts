import type { FieldCheckOptions } from "../../types/document-schema"
import type { FieldSchemas } from "../../../../field/admin-shared"
import { DocumentSchemaMode } from "../../constants/document-schema-mode"

/**
 * Lists the schemas a mode checks: the one of every save, and at a publish the one of a publish after
 * it. A schema the config does not give is left out.
 *
 * @param mode - How the document is checked.
 * @param schemas - The save and publish schemas of a field or of a model.
 * @returns The schemas, in the order they run, empty when the config gives none.
 */
export const listModeSchemas = <TSchema>(
  mode: FieldCheckOptions["mode"],
  schemas: FieldSchemas<TSchema> | undefined
): TSchema[] => {
  const modeSchemas =
    mode === DocumentSchemaMode.PUBLISH
      ? [schemas?.save, schemas?.publish]
      : [schemas?.save]

  return modeSchemas.filter((schema): schema is TSchema => schema !== undefined)
}
