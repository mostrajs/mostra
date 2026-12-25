import { AutoLinkNode, LinkExtension } from "@lexical/link"
import { LINK } from "@lexical/markdown"
import { configExtension } from "lexical"
import { validateUrl } from "../../../../../../../../shared/sanitize/validate-url"
import type { EditorFeature } from "../types/editor-feature"
import { LinkPopover } from "./link-popover"

/**
 * Links. `LinkExtension` is in the editor's core with no URL allowed, so a stored link loads and can
 * be removed in any field, and `AutoLinkNode`, which no extension brings, is registered here. In a
 * field with links the feature lets a URL within its link policy through. Its Markdown, `[text](url)`,
 * is no shortcut (`MARKDOWN_SHORTCUTS_EDITOR_FEATURE`): only the Markdown view reads it.
 */
export const LINK_EDITOR_FEATURE: EditorFeature<"link"> = {
  key: "link",
  nodes: [AutoLinkNode],
  theme: { link: "text-ui-fg-interactive hover:text-ui-fg-interactive-hover" },
  items: [
    {
      key: "link",
      placement: "toolbar",
      isInSelection: (selection) => selection.link !== null,
      Component: LinkPopover,
    },
  ],
  extensions: ({ props }) => [
    configExtension(LinkExtension, {
      validateUrl: (url: string) => validateUrl(url, props.linkPolicy) === true,
    }),
  ],
  markdownTransformers: () => [LINK],
}
