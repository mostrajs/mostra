import type { PreparedDocument } from "../types/prepared-document"

/**
 * Builds the content a prepared document holds: its values, with each area the body holds under its name.
 *
 * @param prepared - The document readied for validation.
 * @returns The content, without the authorship.
 */
export const buildPreparedContent = ({
  field_values,
  areas,
}: Pick<PreparedDocument, "field_values" | "areas">): Record<
  string,
  unknown
> => ({
  ...field_values,
  ...areas,
})
