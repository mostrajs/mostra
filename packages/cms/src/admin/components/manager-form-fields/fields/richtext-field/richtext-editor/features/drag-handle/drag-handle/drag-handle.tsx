import { DraggableBlockPlugin_EXPERIMENTAL } from "@lexical/react/LexicalDraggableBlockPlugin"
import { DotsSix } from "@medusajs/icons"
import { clx } from "@medusajs/ui"
import { useRef } from "react"
import { useManagerFormFieldsTranslation } from "../../../../../../hooks/use-manager-form-fields-translation"

/** The class the plugin finds the handle by, to tell a drag of it from a selection in the text. */
const HANDLE_CLASS = "cms-rich-text-drag-handle"

type DragHandleProps = {
  /** The element around the editable area, which positions the handle and the drop line. */
  anchorElem: HTMLElement
}

/**
 * Tells whether an element is the handle or inside it.
 *
 * @param element - The element under the pointer.
 * @returns Whether it belongs to the handle.
 */
const isOnHandle = (element: HTMLElement): boolean =>
  element.closest(`.${HANDLE_CLASS}`) !== null

/**
 * A handle beside the paragraph, heading, list or quote under the pointer, which drags it above or
 * below another, and the line that shows where it lands. Lexical's draggable block plugin places both inside the
 * anchor and shows the handle only while the editor is editable. It moves the root's children, so a
 * list moves whole.
 *
 * @param props - The anchor element.
 */
export const DragHandle = ({ anchorElem }: DragHandleProps) => {
  const { t } = useManagerFormFieldsTranslation()
  const handleRef = useRef<HTMLDivElement>(null)
  const dropLineRef = useRef<HTMLDivElement>(null)

  return (
    <DraggableBlockPlugin_EXPERIMENTAL
      anchorElem={anchorElem}
      menuRef={handleRef}
      targetLineRef={dropLineRef}
      isOnMenu={isOnHandle}
      menuComponent={
        <div
          ref={handleRef}
          title={t("richText.dragHandle")}
          // A handle for the pointer only, which takes no focus.
          aria-hidden
          className={clx(
            HANDLE_CLASS,
            "text-ui-fg-muted hover:text-ui-fg-subtle absolute left-0 top-0 flex size-5 cursor-grab items-center justify-center rounded opacity-0 active:cursor-grabbing"
          )}
          // Inline, as the dashboard's styles hold no transition of these properties.
          style={{
            transition:
              "transform 140ms ease-in-out, opacity 160ms ease-in-out",
          }}
        >
          <DotsSix />
        </div>
      }
      targetLineComponent={
        <div
          ref={dropLineRef}
          className="bg-ui-fg-interactive pointer-events-none absolute left-0 top-0 h-0.5 opacity-0"
        />
      }
    />
  )
}
