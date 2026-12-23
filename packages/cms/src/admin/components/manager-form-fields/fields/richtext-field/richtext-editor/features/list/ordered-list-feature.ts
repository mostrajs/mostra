import { INSERT_ORDERED_LIST_COMMAND } from "@lexical/list"
import { ORDERED_LIST } from "@lexical/markdown"
import type { EditorFeature } from "../types/editor-feature"
import { buildListItem } from "./build-list-item"
import { RichTextListType } from "../../../../../../../../shared/rich-text/constants/list-type"

/**
 * Numbered lists, which `ListExtension` registers in any field. The dashboard's base styles take every
 * list's marker away and hold no `list-decimal`, so its class is the plugin's own. `1.` makes one.
 */
export const ORDERED_LIST_EDITOR_FEATURE: EditorFeature<"orderedList"> = {
  key: "orderedList",
  theme: {
    list: {
      ol: "cms-rich-text-numbered-list mb-2 pl-5",
      nested: { listitem: "list-none" },
    },
  },
  styles: [".cms-rich-text-numbered-list { list-style-type: decimal; }"],
  items: [buildListItem("orderedList", RichTextListType.NUMBER)],
  refusedCommands: [INSERT_ORDERED_LIST_COMMAND],
  markdownTransformers: () => [ORDERED_LIST],
}
