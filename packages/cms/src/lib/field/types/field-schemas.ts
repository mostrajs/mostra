import type { ModelValidation } from "../../config/types/content-type"
import type { FieldValidation } from "../../config/types/field"
/** The keys of a field's or a model's config that hold a schema. */
export type ValidationKey = "serverValidation" | "serverPublishValidation"

/**
 * A field's schemas, or a model's with `TSchema`, run on the server only: `save` at every save, `publish`
 * besides it at a publish.
 */
export type FieldSchemas<TSchema = FieldValidation> = {
  /** The config's `serverValidation`. */
  save?: TSchema
  /** The config's `serverPublishValidation`. */
  publish?: TSchema
}

/** A model's schemas, run on the server only: each field's own, and the model's over its fields together. */
export type ModelSchemas = {
  /** Per field with any, its schemas. */
  fields: Record<string, FieldSchemas>
  /** The model's `serverValidation` and `serverPublishValidation`, which get all its fields at once. */
  model: FieldSchemas<ModelValidation>
}
