import { MediaInput } from "../../../media/media-input"
import type { ManagerFormInputProps } from "../types/input-props"
import { MediaReference } from "../../../../../shared/media/constants/media-reference"

type MediaFieldProps = ManagerFormInputProps

/**
 * The input of a `media` field, bound to the form's value: one file or, with `multiple`, a list. It
 * takes where its files come from from the form's `MediaFieldsProvider`.
 *
 * @param props - The field and its binding to the form.
 */
export const MediaField = ({ config, field }: MediaFieldProps) => (
  <MediaInput
    name={field.name}
    value={field.value}
    onChange={field.onChange}
    reference={config.media?.reference ?? MediaReference.ID}
    accept={config.media?.accept ?? []}
    multiple={config.media?.multiple}
    max={config.media?.max}
    disabled={config.disabled}
  />
)
