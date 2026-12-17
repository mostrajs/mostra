import { Text } from "@medusajs/ui"
import type { ReactNode } from "react"

type LayoutHeadingProps = {
  label: string
  description?: string
  /** A note under the description, such as a part's hint. */
  hint?: ReactNode
}

/**
 * Shows a label with an optional description and hint under it: the heading of a group, of a block
 * card's section and of a collapsible.
 *
 * @param props - The label, the description and the hint.
 */
export const LayoutHeading = ({
  label,
  description,
  hint,
}: LayoutHeadingProps) => (
  <div className="flex flex-col gap-y-1">
    <Text size="small" leading="compact" weight="plus">
      {label}
    </Text>
    {description && (
      <Text size="small" leading="compact" className="text-ui-fg-subtle">
        {description}
      </Text>
    )}
    {hint}
  </div>
)
