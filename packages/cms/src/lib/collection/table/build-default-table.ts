import type { CollectionConfig } from "../../config/types/collection"
import type { TableConfig } from "../../config/types/table"
import type { ClientText } from "../../config/types/text"

/**
 * Builds the table of a collection that names none: its `useAsTitle` field, or the `id` without one,
 * the status for a collection with drafts, and the last update.
 *
 * @param config - The collection's config.
 * @returns The table.
 */
export const buildDefaultTable = (
  config: CollectionConfig
): TableConfig<ClientText> => ({
  columns: [
    config.admin?.useAsTitle
      ? { field: config.admin.useAsTitle }
      : { system: "id" },
    ...(config.drafts === true ? [{ system: "mostra_status" as const }] : []),
    { system: "updated_at" },
  ],
})
