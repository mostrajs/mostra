import type { RichTextSettings } from "../../../../../../../../shared/rich-text/types/settings"
import { listFieldFeatureParts } from "../../features/utils/list-field-feature-parts"
import type {
  CurrentBlockType,
  RichTextBlockType,
} from "../../types/block-type"

/** What the block type control offers, and whether it shows at all. */
export type BlockTypeOptions = {
  /** The block types the field allows: a paragraph always, then those of its features. */
  options: RichTextBlockType[]
  visible: boolean
}

/**
 * Builds the options of the block type control: a paragraph, then the block types of the
 * field's features, such as its heading levels and a quote. It shows when a feature adds one, and also
 * while the selection sits in a block the field does not allow, so a stored heading or quote can be
 * turned into a paragraph.
 *
 * @param settings - The field's features.
 * @param currentBlockType - The block the selection sits in, or nothing without a selection.
 * @returns The options, and whether the control shows.
 */
export const buildBlockTypeOptions = (
  settings: RichTextSettings,
  currentBlockType: CurrentBlockType | null
): BlockTypeOptions => {
  const options: RichTextBlockType[] = [
    "paragraph",
    ...listFieldFeatureParts(settings, (feature, { props }) =>
      feature.blockTypes?.(props)
    ),
  ]
  const isOutsideOptions =
    currentBlockType !== null &&
    currentBlockType !== "list" &&
    !options.includes(currentBlockType as RichTextBlockType)

  return { options, visible: options.length > 1 || isOutsideOptions }
}
