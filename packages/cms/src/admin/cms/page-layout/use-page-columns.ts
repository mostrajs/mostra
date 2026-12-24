import { useContext } from "react"
import { PageColumnsContext } from "./page-columns-context"
import type { PageColumns } from "./types/page-columns"

/**
 * Returns what the page draws in each column of the CMS's layout.
 *
 * @returns The page's content per column; none outside a CMS page.
 */
export const usePageColumns = (): PageColumns => useContext(PageColumnsContext)
