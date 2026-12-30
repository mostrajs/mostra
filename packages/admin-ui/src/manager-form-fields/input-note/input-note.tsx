import { Text } from "@medusajs/ui"
import type { ReactNode } from "react"

type InputNoteProps = {
  children: ReactNode
}

/**
 * A note under an input, such as why it cannot be used.
 *
 * @param props - The note.
 */
export const InputNote = ({ children }: InputNoteProps) => (
  <Text size="small" leading="compact" className="text-ui-fg-subtle">
    {children}
  </Text>
)
