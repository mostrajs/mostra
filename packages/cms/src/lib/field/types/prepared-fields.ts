import type { FieldTransform } from "../../config/types/field"
import type { ClientText } from "../../config/types/text"
import type { ModelSchemas } from "./field-schemas"
import type { Field } from "./field"
/** A model's fields, with what the server keeps of their config and the Admin never sees. */
export type PreparedFields<TText = ClientText> = {
  fields: Field<TText>[]
  /** Per slug field, the function that builds its slug: the config's `serverTransform`, or `normalizeSlug`. */
  slugTransforms: Record<string, FieldTransform>
  schemas: ModelSchemas
}
