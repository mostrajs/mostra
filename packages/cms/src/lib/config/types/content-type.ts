import type { DmlEntity } from "@medusajs/framework/utils"
import type { z } from "@medusajs/framework/zod"
import type { ConfigText } from "./text"
import type { FieldConfig } from "./field"
/** A DML model of the host project, as `model.define()` returns it. */
export type DmlModel = DmlEntity<any, any>

/**
 * A Zod object schema over a model's own fields together, e.g. a `z.object({ cta_label, cta_href })` with
 * a `.superRefine()` that needs both. It gets every field of the model by name - an empty value as
 * `null`, a date as its ISO text - once each field passed its own schemas, and never another model's
 * fields. An issue's path names the field its error is shown at; any other path is the model's own
 * error. It runs on the server only, synchronously: it reads no data. It checks the values and never
 * changes them, so the object takes no transform or preprocess around it.
 *
 * Let the rule take `null` for each field that may be empty. That includes a required field of a tab, a
 * collapsible or a group with `validationScope`, as a save may leave all of that part empty. A rule that
 * takes no `null` there refuses the save with Zod's own message, such as "expected string, received null".
 *
 * In a singleton, a rule over fields of several validation scopes takes `null` for each of them. It gets
 * `null` for a field nobody has filled in yet. It also gets `null` for a stored value its schema can no
 * longer read, when the save does not check that field. An example is an option the config has dropped.
 *
 * @example
 * serverValidation: z
 *   .object({ seo_title: z.string().nullable(), seo_description: z.string().nullable() })
 *   .refine(({ seo_title, seo_description }) => !seo_title || seo_title !== seo_description, {
 *     path: ["seo_description"],
 *     message: "Use a text other than the title",
 *   })
 */
export type ModelValidation = z.ZodObject

export type Labels<TText = ConfigText> = { singular: TText; plural: TText }

/** The keys every content type shares. */
export type ContentTypeConfig = {
  /** snake_case; the name in the API and the Admin. */
  slug: string
  /** The DML model; the config's module must hold it under its name, e.g. `ContentPage`. */
  model: DmlModel
  labels: Labels
  fields?: Record<string, FieldConfig>
  /** The rule every save checks the model's fields with together, a draft's or a publish's. */
  serverValidation?: ModelValidation
  /** The rule a publish checks the model's fields with, beside `serverValidation`; a draft saves without it. */
  serverPublishValidation?: ModelValidation
}
