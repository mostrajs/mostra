import { WILDCARD_LABEL_KEYS } from "../constants/mime-type-labels"
import { formatMimeTypeLabel } from "./format-mime-type-label"

/**
 * Formats the MIME types a media field accepts, as its hint and its messages list them.
 *
 * @param mimeTypes - The MIME types, exact or `type/*`.
 * @param t - The toolkit's translations.
 * @returns The labels joined with commas, such as `any image, PDF`. A `type/*` without a text shows as written.
 */
export const formatAcceptedTypes = (
  mimeTypes: string[],
  t: (key: string) => string
): string =>
  mimeTypes
    .map((mimeType) => {
      if (!mimeType.endsWith("/*")) {
        return formatMimeTypeLabel(mimeType)
      }

      const wildcardKey = WILDCARD_LABEL_KEYS[mimeType]

      return wildcardKey ? t(wildcardKey) : mimeType
    })
    .join(", ")
