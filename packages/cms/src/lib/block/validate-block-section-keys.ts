import type { LayoutBlockSectionConfig } from "../config/types/layout"
import type { ClientText } from "../config/types/text"
import { buildConfigError } from "../config/build-config-error"
import { describeText } from "../config/describe-text"

/**
 * Checks that no section of a block card takes a `position` or `areas`, which a JS config can give: a
 * card has no columns and lays no areas out.
 *
 * @param sections - The sections, their texts prepared.
 * @param path - Where the config sits, for error messages.
 * @throws At the first section with either.
 */
export const validateBlockSectionKeys = (
  sections: LayoutBlockSectionConfig<ClientText>[],
  path: string
): void => {
  for (const section of sections) {
    if ("position" in section || "areas" in section) {
      throw buildConfigError(
        `${path}: admin section "${describeText(section.label)}" of a block takes no position or areas`
      )
    }
  }
}
