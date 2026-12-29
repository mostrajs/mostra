import type { ReactNode } from "react"

type LayoutRowProps = {
  /** The row's items, rendered by the form. */
  children: ReactNode
}

/**
 * The columns of a row, as an inline style. A project's Admin generates only the classes that the dashboard or
 * `@medusajs/ui` use, and neither has one for such columns.
 */
const ROW_STYLE = {
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
}

/**
 * Shows a form's items side by side, each at least 200px wide, so a narrow column stacks them.
 *
 * @param props - The row's items.
 */
export const LayoutRow = ({ children }: LayoutRowProps) => (
  <div className="grid gap-4" style={ROW_STYLE}>
    {children}
  </div>
)
