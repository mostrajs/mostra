import type { LayoutComponentProps } from "@medusajs/dashboard/components"
import { clx } from "@medusajs/ui"
import { usePageColumns } from "../page-layout/use-page-columns"

/**
 * Lays a CMS page out in two columns, as the dashboard's `core:two-column` does. Each column draws the
 * page's own content first, where the config places it, then the column's widgets, which the dashboard
 * hands over as `sections`: plain in view mode, as drop zones in Customize Layout. So an editor moves
 * and hides widgets alone. A page with no side column of its own, a list's, takes the full width until
 * a widget stands on the side or Customize Layout opens its drop zone.
 *
 * @param props - The column's widgets, and a class for the layout's root.
 */
export const TwoColumnLayout = ({
  sections,
  className,
}: LayoutComponentProps) => {
  const pageColumns = usePageColumns()
  // In view mode a column's widgets are a list, empty without any; in edit mode its drop zone.
  const hasSideWidgets = Array.isArray(sections.side)
    ? sections.side.length > 0
    : Boolean(sections.side)

  if (pageColumns.side === undefined && !hasSideWidgets) {
    return (
      <div className={clx("flex w-full flex-col gap-y-3", className)}>
        {pageColumns.main}
        {sections.main}
      </div>
    )
  }

  return (
    <div
      className={clx(
        "flex w-full flex-col items-start gap-x-4 gap-y-3 xl:grid xl:grid-cols-[minmax(0,_1fr)_440px]",
        className
      )}
    >
      <div className="flex w-full min-w-0 flex-col gap-y-3">
        {pageColumns.main}
        {sections.main}
      </div>
      <div className="flex w-full flex-col gap-y-3 xl:mt-0">
        {pageColumns.side}
        {sections.side}
      </div>
    </div>
  )
}
