import type { FieldRules } from "../../types/document-schema"
import type { FieldSchemas } from "../../../field/types/field-schemas"

/**
 * Lists the schemas a mode checks: the one of every save, and at a publish the one of a publish after
 * it.
 *
 * @param mode - How the document is checked.
 * @param schemas - The save and publish schemas of a field or of a model.
 * @returns The schemas, in the order they run, each `undefined` when the config gives none.
 */
export const listModeSchemas = <TSchema>(
  mode: FieldRules["mode"],
  schemas: FieldSchemas<TSchema> | undefined
): (TSchema | undefined)[] =>
  mode === "publish" ? [schemas?.save, schemas?.publish] : [schemas?.save]
