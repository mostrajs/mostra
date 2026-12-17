import { buildConfigError } from "../../config/build-config-error"
import type { CollectionConfig } from "../../config/types/collection"

/**
 * Checks that a singleton has no drafts, whose status, publish and history its page does not have. It also
 * checks for a label on every section. The label titles the section in either edit mode, so a switch of the
 * mode never breaks the config.
 *
 * @param config - The collection's config.
 * @param path - Where the config sits, for error messages.
 * @throws When a singleton has drafts, or a section without a label.
 */
export const validateSingleton = (
  config: CollectionConfig,
  path: string
): void => {
  if (!config.singleton) {
    return
  }

  if (config.drafts === true) {
    throw buildConfigError(
      `${path}: a singleton takes no "drafts: true", as its page shows no status, publish actions, or version history`
    )
  }

  // A JS config can leave `admin` or its sections out, which the sections' own check refuses.
  const index = (config.admin?.sections ?? []).findIndex(
    ({ label }) => label === undefined
  )

  if (index !== -1) {
    throw buildConfigError(
      `${path}: a singleton's admin section [${index}] needs a "label", which titles the section`
    )
  }
}
