import { Hint, Label } from "@medusajs/ui"
import { InputNote } from "../../../input-note"
import { StoredValueInput } from "../../../stored-value-input"
import type { ComponentFieldBinding } from "../../../utils/build-component-props"
import { LayoutItems } from "../../layout-items"

type UnavailableEntriesProps = {
  boundEntries: ComponentFieldBinding[]
  /** Why the component cannot draw its items. */
  message: string
}

/**
 * The items of a component that cannot draw them: each one's stored value disabled under its label, with
 * its error, and the reason once. The form keeps the values, so a save sends them unchanged.
 *
 * @param props - The bound entries and the reason.
 */
export const UnavailableEntries = ({
  boundEntries,
  message,
}: UnavailableEntriesProps) => (
  <LayoutItems>
    {boundEntries.map(({ key, config, field, error, controlAttributes }) => (
      <div key={key} className="flex flex-col gap-y-2">
        <Label size="small" weight="plus" htmlFor={controlAttributes.id}>
          {config.label}
        </Label>
        <StoredValueInput {...controlAttributes} field={field} />
        {error && <Hint variant="error">{error}</Hint>}
      </div>
    ))}
    <InputNote>{message}</InputNote>
  </LayoutItems>
)
