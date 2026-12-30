import { type ReactNode, useMemo } from "react"
import {
  MediaFieldsContext,
  type MediaFieldsContextValue,
} from "./hooks/use-media-fields"

type MediaFieldsProviderProps = MediaFieldsContextValue & {
  children: ReactNode
}

/**
 * Gives a form's media fields the source of their files, the form's record store, and whether the library
 * stacks on a route modal.
 *
 * @param props - The source, the store, whether the library stacks, and the form.
 */
export const MediaFieldsProvider = ({
  source,
  records,
  stacksOnRouteModal,
  children,
}: MediaFieldsProviderProps) => {
  const contextValue = useMemo(
    () => ({ source, records, stacksOnRouteModal }),
    [source, records, stacksOnRouteModal]
  )

  return (
    <MediaFieldsContext.Provider value={contextValue}>
      {children}
    </MediaFieldsContext.Provider>
  )
}
