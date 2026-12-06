import { INSERT_UNORDERED_LIST_COMMAND } from "@lexical/list"
import { UNORDERED_LIST } from "@lexical/markdown"
import type { EditorFeature } from "../types/editor-feature"
import { buildListItem } from "./build-list-item"

/**
 * Bulleted lists, which `ListExtension` registers in any field. The dashboard's base styles take every
 * list's marker away and hold no `list-disc`, so its class is the plugin's own. `-`, `*` and `+` make
 * one.
 */
export const UNORDERED_LIST_EDITOR_FEATURE: EditorFeature<"unorderedList"> = {
  key: "unorderedList",
  theme: {
    list: {
      ul: "cms-rich-text-bullet-list mb-2 pl-5",
      nested: { listitem: "list-none" },
    },
  },
  styles: [".cms-rich-text-bullet-list { list-style-type: disc; }"],
  items: [buildListItem("unorderedList", "bullet")],
  refusedCommands: [INSERT_UNORDERED_LIST_COMMAND],
  markdownTransformers: () => [UNORDERED_LIST],
}
