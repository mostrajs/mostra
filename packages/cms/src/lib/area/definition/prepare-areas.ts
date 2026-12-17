import { buildConfigError } from "../../config/build-config-error"
import { RESERVED_PREFIX } from "../../config/constants/reserved-prefix"
import { prepareConfigText } from "../../config/prepare-config-text"
import type { ModelDescription } from "../../model/types/model-description"
import type { RegistryArea } from "../types/area"
import type { AreaConfig } from "../../config/types/area"
import type { BlockConfig } from "../../config/types/block"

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
const validateArea = (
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

/**
 * Resolves the areas of whatever holds them - a collection or a block - with their
 * labels prepared, and checks them: every block type they name is configured, no area shares its name
 * with a column of the holder, which a read returns beside the areas, and none takes the prefix of the
 * plugin's own keys.
 *
 * @param areas - The holder's `areas` config.
 * @param holder - The model of what holds the areas.
 * @param blocks - The config's block types.
 * @param translationNs - The config's `admin.translationNs`.
 * @param path - Where the config sits, for error messages.
 * @returns The areas, with their names.
 * @throws At the first area that does not fit.
 */
export const prepareAreas = (
  areas: Record<string, AreaConfig> | undefined,
  holder: ModelDescription,
  blocks: BlockConfig[],
  translationNs: string | undefined,
  path: string
): RegistryArea[] =>
  Object.entries(areas ?? {}).map(([name, area]) => {
    validateArea(name, area, holder, blocks, path)

    return {
      ...area,
      name,
      label: prepareConfigText(
        area.label,
        translationNs,
        `${path}: area "${name}" label`
      ),
    }
  })
