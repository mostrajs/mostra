import type { ReactNode } from "react"

/**
 * What a CMS page draws in each column of the CMS's layout, before the column's widgets. That content is
 * no entry of `LayoutComposer`, so no editor moves or hides it in Customize Layout.
 */
export type PageColumns = {
  main?: ReactNode
  /**
   * What the side column draws. Left out, the page has no side column of its own: the layout draws one
   * only for a widget placed there, or while Customize Layout is open.
   */
  side?: ReactNode
}
