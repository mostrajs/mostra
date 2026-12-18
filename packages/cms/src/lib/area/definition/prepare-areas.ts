import { prepareConfigText } from "../../config/prepare-config-text"
import type { ModelDescription } from "../../model/types/model-description"
import type { RegistryArea } from "../types/area"
import type { AreaConfig } from "../../config/types/area"
import type { BlockConfig } from "../../config/types/block"
import { validateArea } from "./validate-area"

/**
 * Resolves the areas of whatever holds them - a collection or a block - with their
 * labels prepared, and checks them: every block type they name is configured, no area shares its name
 * with a column of the holder, which a read returns beside the areas, none takes the prefix of the
 * plugin's own keys, and each takes a `minRows` and a `maxRows` a document can fit.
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
