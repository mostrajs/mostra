import type { AreaConfig } from "../../config/types/area"
import type { ModelDescription } from "../../model/types/model-description"
import type { BlockConfig } from "../../config/types/block"
import { buildConfigError } from "../../config/build-config-error"
import { RESERVED_PREFIX } from "../../config/constants/reserved-prefix"

/**
 * Checks one area: no column of the holder has its name, which a read returns beside the areas, its name
 * does not start with the prefix of the plugin's own keys, and every block type it names is configured.
 *
 * @param name - The area's name.
 * @param area - Its config.
 * @param holder - The model of what holds the area.
 * @param blocks - The config's block types.
 * @param path - Where the config sits, for error messages.
 * @throws At the first problem.
 */
export const validateArea = (
  name: string,
  area: AreaConfig,
  holder: ModelDescription,
  blocks: BlockConfig[],
  path: string
): void => {
  if (holder.columns.some((column) => column.name === name)) {
    throw buildConfigError(`${path}: area "${name}" has the name of a column`)
  }

  if (name.startsWith(RESERVED_PREFIX)) {
    throw buildConfigError(
      `${path}: area "${name}" starts with "${RESERVED_PREFIX}", a prefix that belongs to Mostra. Give it a name of your own`
    )
  }

  for (const slug of area.blocks) {
    if (!blocks.some((block) => block.slug === slug)) {
      throw buildConfigError(
        `${path}: area "${name}" allows "${slug}", which is not a configured block`
      )
    }
  }
}
