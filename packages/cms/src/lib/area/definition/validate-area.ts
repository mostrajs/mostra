import type { AreaConfig } from "../../config/types/area"
import type { ModelDescription } from "../../model/types/model-description"
import type { BlockConfig } from "../../config/types/block"
import { buildConfigError } from "../../config/build-config-error"
import { RESERVED_PREFIX } from "../../config/constants/reserved-prefix"
import { isPositiveWholeNumber } from "../../config/utils/is-positive-whole-number"

/**
 * Checks how many blocks an area takes: `minRows` and `maxRows`, each a whole number from 1 when given, and
 * `minRows` no larger than `maxRows`, so a document can fit both.
 *
 * @param name - The area's name.
 * @param area - Its config.
 * @param path - Where the config sits, for error messages.
 * @throws At the first problem.
 */
const validateAreaRows = (
  name: string,
  { minRows, maxRows }: AreaConfig,
  path: string
): void => {
  for (const [key, value] of [
    ["minRows", minRows],
    ["maxRows", maxRows],
  ] as const) {
    if (value !== undefined && !isPositiveWholeNumber(value)) {
      throw buildConfigError(
        `${path}: area "${name}" takes ${key} as a positive whole number`
      )
    }
  }

  if (minRows !== undefined && maxRows !== undefined && minRows > maxRows) {
    throw buildConfigError(
      `${path}: area "${name}" takes a minRows no larger than its maxRows`
    )
  }
}

/**
 * Checks one area: no column of the holder has its name, which a read returns beside the areas, its name
 * does not start with the prefix of the plugin's own keys, every block type it names is configured, and its
 * `minRows` and `maxRows` are whole numbers from 1, the first no larger than the second.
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

  validateAreaRows(name, area, path)
}
