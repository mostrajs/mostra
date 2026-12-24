import { createContext } from "react"
import type { PageColumns } from "./types/page-columns"

/**
 * Hands what a page draws in its columns to the CMS's layout. `LayoutComposer` renders the layout inside
 * the page, so the page provides its columns around it and gives `LayoutComposer` empty sections.
 */
export const PageColumnsContext = createContext<PageColumns>({})
