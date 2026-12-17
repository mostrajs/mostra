import type { UseFormReturn } from "react-hook-form"
import type { DocumentFormValues } from "../common/types/document-form"
import type { NewBlockId } from "./list-new-block-ids"

/**
 * Writes into a form the ids the server gave its new blocks, so the next save updates these blocks
 * instead of creating them again.
 *
 * A block is found by its path and type alone, so it has to be where it was when it was saved. The form is
 * locked while a save or a publish runs, so the editor cannot move, remove or add one. A path that has no
 * block, one of another type or one with an id is left as it is.
 *
 * @param form - The document's form.
 * @param newIds - The ids, as `listNewBlockIds` lists them.
 */
export const applyNewBlockIds = (
  form: UseFormReturn<DocumentFormValues>,
  newIds: NewBlockId[]
): void => {
  for (const { path, type, id } of newIds) {
    const block = form.getValues(`document.${path}`) as
      Record<string, unknown> | undefined

    if (block && !block.id && block.mostra_block_type === type) {
      // Typed as any path of the document, as a path with a fixed last key gets no value type.
      form.setValue(`document.${path}.id` as `document.${string}`, id)
    }
  }
}
