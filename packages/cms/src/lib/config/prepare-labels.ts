import { prepareConfigText } from "./prepare-config-text"
import type { ClientText } from "./admin-shared/types/text"
import type { Labels } from "./admin-shared/types/content-type"
import { validateLabels } from "./validate-labels"

/**
 * Prepares a collection's or a block type's labels.
 *
 * @param labels - The labels, as the config gives them.
 * @param translationNs - The config's `admin.translationNs`.
 * @param path - Where the config sits, for error messages.
 * @returns The labels, each prepared.
 * @throws When the config gives no labels object.
 */
export const prepareLabels = (
  labels: Labels,
  translationNs: string | undefined,
  path: string
): Labels<ClientText> => {
  validateLabels(labels, path)

  return {
    singular: prepareConfigText(
      labels.singular,
      translationNs,
      `${path}: labels.singular`
    ),
    plural: prepareConfigText(
      labels.plural,
      translationNs,
      `${path}: labels.plural`
    ),
  }
}
