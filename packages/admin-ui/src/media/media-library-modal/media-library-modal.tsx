import { StackedFocusModal } from "@medusajs/dashboard/components"
import { FocusModal } from "@medusajs/ui"
import { StackedModalShell } from "../../stacked-modal-shell"
import type { MediaRecord } from "../types/media-record"
import { MediaLibraryModalContent } from "./media-library-modal-content"
import type { ModalParts } from "./types/modal-parts"

type MediaLibraryModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Opens the modal stacked on a route modal. Leave it out anywhere else. */
  stackedModalId?: string
  /** The MIME types the library lists, the field's `accept`. Any type when empty. */
  accept: string[]
  /** Called with the chosen record when the editor confirms. The modal then closes. */
  onSelect: (media: MediaRecord) => void
}

/**
 * Lets an editor pick one record from the media source's library, with local state so the page URL
 * is never touched.
 *
 * Inside a `RouteFocusModal` or `RouteDrawer`, pass a `stackedModalId` and it opens stacked on top. Anywhere
 * else, such as on a page, it opens as a plain focus modal. Its content unmounts when it closes, so every
 * opening starts with nothing ticked.
 *
 * @param props - The open state, the stacking id, the MIME types and the confirm handler.
 */
export const MediaLibraryModal = ({
  open,
  onOpenChange,
  stackedModalId,
  accept,
  onSelect,
}: MediaLibraryModalProps) => {
  /**
   * Hands the chosen record back and closes the modal.
   *
   * @param media - The confirmed record.
   */
  const handleSelect = (media: MediaRecord) => {
    onSelect(media)
    onOpenChange(false)
  }

  /**
   * Renders the content with the parts of the modal that holds it.
   *
   * @param parts - The modal's parts.
   * @returns The content.
   */
  const renderContent = (parts: ModalParts) => (
    <MediaLibraryModalContent
      accept={accept}
      onSelect={handleSelect}
      parts={parts}
    />
  )

  if (stackedModalId) {
    return (
      <StackedModalShell
        id={stackedModalId}
        open={open}
        onOpenChange={onOpenChange}
      >
        {renderContent(StackedFocusModal)}
      </StackedModalShell>
    )
  }

  return (
    <FocusModal open={open} onOpenChange={onOpenChange}>
      <FocusModal.Content>
        {open && renderContent(FocusModal)}
      </FocusModal.Content>
    </FocusModal>
  )
}
