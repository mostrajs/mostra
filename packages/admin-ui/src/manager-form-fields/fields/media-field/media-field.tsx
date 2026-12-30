import { MediaInput } from "../../../media/media-input"
import type { ManagerFormInputProps } from "../../types/input-props"

type MediaFieldProps = ManagerFormInputProps

/**
 * The input of a `media` field, bound to the form's value: one file or, with `multiple`, a list. It
 * takes where its files come from from the form's `MediaFieldsProvider`.
 *
 * The input has several controls, so they are in a group that the label, the hint and the error name, and that
 * a failed save focuses.
 *
 * @param props - The field, its binding to the form, and what `Form.Control` hands it.
 */
export const MediaField = ({
  config,
  field,
  id,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
}: MediaFieldProps) => (
  <div
    ref={field.ref}
    id={id}
    role="group"
    aria-labelledby={ariaLabelledBy}
    aria-describedby={ariaDescribedBy}
    tabIndex={-1}
    className="focus-visible:shadow-borders-focus rounded-lg outline-none"
  >
    <MediaInput
      name={field.name}
      value={field.value}
      onChange={field.onChange}
      reference={config.media?.reference ?? "id"}
      accept={config.media?.accept ?? []}
      multiple={config.media?.multiple}
      max={config.media?.max}
      disabled={config.disabled}
    />
  </div>
)
