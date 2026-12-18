import type { ClientCollection } from "../../../../../lib/collection/types/collection"
// The layout helper's own file, not the toolkit's index, which pulls its components in.
import { collectLayoutNames } from "../../../../components/manager-form-fields/layout/utils/collect-layout-names"

/**
 * Lists what a section of a collection's form holds: its fields, at any depth of its layout, then its
 * areas.
 *
 * @param section - The section.
 * @returns The names, in the order shown.
 */
export const listNamesInSection = ({
  fields,
  areas = [],
}: ClientCollection["admin"]["sections"][number]): string[] => [
  ...collectLayoutNames(fields),
  ...areas,
]
