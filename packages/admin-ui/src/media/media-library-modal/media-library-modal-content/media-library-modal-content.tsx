import { Button, Heading, Text } from "@medusajs/ui"
import { useState } from "react"
import { useManagerFormFieldsTranslation } from "../../../i18n/hooks/use-manager-form-fields-translation"
import { MediaSelectTable } from "../../media-select-table"
import type { MediaRecord } from "../../types/media-record"
import type { ModalParts } from "../types/modal-parts"

type MediaLibraryModalContentProps = {
  /** The MIME types the library lists. Any type when empty. */
  accept: string[]
  /** Called with the ticked record when the editor confirms it. */
  onSelect: (media: MediaRecord) => void
  /** The parts of whichever modal holds the content. */
  parts: ModalParts
}

/**
 * The modal's layout: heading, the selectable table, and Cancel / "Use file". Holds only the ticked
 * record, which it confirms.
 *
 * @param props - The MIME types, the confirm handler, and the modal parts to lay out with.
 */
export const MediaLibraryModalContent = ({
  accept,
  onSelect,
  parts: Parts,
}: MediaLibraryModalContentProps) => {
  const { t } = useManagerFormFieldsTranslation()
  const [selectedMedia, setSelectedMedia] = useState<MediaRecord | null>(null)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <Parts.Header />
      <Parts.Body className="flex flex-1 flex-col overflow-hidden">
        <div className="flex flex-col gap-y-1 px-6 py-4">
          <Parts.Title asChild>
            <Heading>{t("media.modal.title")}</Heading>
          </Parts.Title>
          <Parts.Description asChild>
            <Text size="small" className="text-ui-fg-subtle">
              {t("media.modal.description")}
            </Text>
          </Parts.Description>
        </div>
        <MediaSelectTable
          accept={accept}
          onSelectionChange={setSelectedMedia}
        />
      </Parts.Body>
      <Parts.Footer>
        <div className="flex items-center justify-end gap-x-2">
          <Parts.Close asChild>
            <Button size="small" variant="secondary">
              {t("actions.cancel")}
            </Button>
          </Parts.Close>
          <Button
            size="small"
            disabled={!selectedMedia}
            onClick={() => selectedMedia && onSelect(selectedMedia)}
          >
            {t("media.modal.confirm")}
          </Button>
        </div>
      </Parts.Footer>
    </div>
  )
}
